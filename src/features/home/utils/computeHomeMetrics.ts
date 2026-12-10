import type {
  AppLanguage,
  AppointmentRecord,
  AuditLogEntry,
  CenterSettings,
  LabReportRecord,
  PatientRecord,
  StaffAccessRecord,
} from '../../../types';
import {
  formatShortDateDDMM,
  getLastNDaysIsoDates,
  getTodayIsoDate,
} from '../../../utils/formatters';
import type {
  CatalogItemRecord,
  FullInvoiceRecord,
  StockBatchRecord,
} from '../../billing/types';
import { paisaToBdt } from '../../billing/utils/billingMath';
import { getBatchExpiryFlag } from '../../billing/utils/fefoAndReturns';
import type {
  ClinicalStaffSummaryData,
  DailySalesChartPoint,
  ExpiringBatchAlertItem,
  LowStockAlertItem,
} from '../types';

export interface HomeDerivedInput {
  language: AppLanguage;
  invoices: ReadonlyArray<FullInvoiceRecord>;
  catalogItems: ReadonlyArray<CatalogItemRecord>;
  batches: ReadonlyArray<StockBatchRecord>;
  patients: ReadonlyArray<PatientRecord>;
  appointments: ReadonlyArray<AppointmentRecord>;
  labReports: ReadonlyArray<LabReportRecord>;
  staffList: ReadonlyArray<StaffAccessRecord>;
  auditLogs: ReadonlyArray<AuditLogEntry>;
  settings: CenterSettings;
}

export function computeHomeDerivedMetrics(input: HomeDerivedInput) {
  const todayIso = getTodayIsoDate();
  const last7Dates = getLastNDaysIsoDates(7);
  const yesterdayIso = last7Dates[last7Dates.length - 2] ?? todayIso;

  const activeInvoices = input.invoices.filter(
    (inv) => !inv.isDeleted && inv.status !== 'cancelled'
  );
  const cashBookDay = (inv: FullInvoiceRecord) => inv.cashBookDate || inv.createdDate;
  const todayInvoices = activeInvoices.filter((inv) => cashBookDay(inv) === todayIso);
  const yesterdayInvoices = activeInvoices.filter(
    (inv) => cashBookDay(inv) === yesterdayIso
  );

  const todaySales = todayInvoices.reduce(
    (sum, inv) => sum + (Number(inv.totalAmount) || 0),
    0
  );
  const yesterdaySales = yesterdayInvoices.reduce(
    (sum, inv) => sum + (Number(inv.totalAmount) || 0),
    0
  );
  const percentChange =
    yesterdaySales > 0
      ? Math.round(((todaySales - yesterdaySales) / yesterdaySales) * 100)
      : null;

  let cashInHandPaisa = 0;
  let diagnosticTestCountToday = 0;
  let diagnosticTestPaisaToday = 0;

  todayInvoices.forEach((inv) => {
    const splitCash = (inv.splitPayments ?? [])
      .filter((s) => s.method === 'cash')
      .reduce((s, row) => s + (Number(row.amountPaisa) || 0), 0);
    if ((inv.splitPayments?.length ?? 0) > 0) {
      cashInHandPaisa += Math.max(0, splitCash - (Number(inv.changePaisa) || 0));
    } else if (
      !inv.paymentMethods ||
      inv.paymentMethods.length === 0 ||
      inv.paymentMethods.includes('cash')
    ) {
      cashInHandPaisa += Math.round((Number(inv.paidAmount) || 0) * 100);
    }

    (inv.items ?? []).forEach((line) => {
      if (line.category === 'diagnostic_test') {
        const netQty = Math.max(0, (line.qty || 0) - (line.returnedQty || 0));
        diagnosticTestCountToday += netQty;
        diagnosticTestPaisaToday += Number(line.lineNetPaisa) || 0;
      }
    });
  });

  const totalDue = activeInvoices.reduce(
    (sum, inv) => sum + (Number(inv.dueAmount) || 0),
    0
  );

  const salesByDate: Record<string, number> = {};
  activeInvoices.forEach((inv) => {
    const dayKey = cashBookDay(inv);
    salesByDate[dayKey] = (salesByDate[dayKey] || 0) + (Number(inv.totalAmount) || 0);
  });

  const chart7d: DailySalesChartPoint[] = last7Dates.map((isoDate) => ({
    isoDate,
    label: formatShortDateDDMM(isoDate, input.language),
    amount: salesByDate[isoDate] || 0,
  }));

  const threshold = Math.max(0, Number(input.settings.lowStockThreshold) || 10);
  const batchQtyByItem = new Map<string, number>();
  input.batches.forEach((b) => {
    if (!b.isDeleted) {
      batchQtyByItem.set(
        b.itemId,
        (batchQtyByItem.get(b.itemId) ?? 0) + Math.max(0, Number(b.qtyRemaining) || 0)
      );
    }
  });

  const lowStockItems: LowStockAlertItem[] = input.catalogItems
    .filter((item) => !item.isDeleted && item.trackStock)
    .map((item) => ({
      itemId: item.id,
      name: item.name,
      category: item.category,
      qtyRemaining: batchQtyByItem.get(item.id) ?? 0,
      threshold,
    }))
    .filter((row) => row.qtyRemaining <= threshold)
    .sort((a, b) => a.qtyRemaining - b.qtyRemaining);

  const itemNamesById = new Map(input.catalogItems.map((i) => [i.id, i.name]));
  const expiringBatches: ExpiringBatchAlertItem[] = input.batches
    .filter((b) => !b.isDeleted && b.qtyRemaining > 0)
    .map((b) => {
      const flag = getBatchExpiryFlag(b.expiryDate, todayIso);
      return {
        batchId: b.id,
        itemName: itemNamesById.get(b.itemId) ?? b.itemId,
        batchNumber: b.batchNumber,
        expiryDate: b.expiryDate,
        qtyRemaining: b.qtyRemaining,
        flag,
      };
    })
    .filter((b) => b.flag !== 'ok')
    .map((b) => ({
      batchId: b.batchId,
      itemName: b.itemName,
      batchNumber: b.batchNumber,
      expiryDate: b.expiryDate,
      qtyRemaining: b.qtyRemaining,
      isExpired: b.flag === 'expired',
    }));

  const todayDueInvoices = todayInvoices.filter((inv) => inv.duePaisa > 0);
  const todayAppts = input.appointments.filter(
    (a) => !a.isDeleted && a.appointmentDate === todayIso
  );
  const serialArrived = todayAppts.filter(
    (a) => a.checkedIn || a.status === 'checked_in'
  ).length;
  const serialSeen = todayAppts.filter(
    (a) => a.status === 'called' || a.status === 'done'
  ).length;
  const serialWaiting = todayAppts.filter(
    (a) => a.status === 'booked' || a.status === 'checked_in'
  ).length;

  const activeReports = input.labReports.filter((r) => !r.isDeleted);
  const reportsDone = activeReports.filter(
    (r) => r.status === 'approved' || r.status === 'completed'
  ).length;
  const reportsPending = activeReports.filter(
    (r) => r.status === 'pending' || r.status === 'sample_collected'
  ).length;

  const staffActionsToday = input.auditLogs.filter(
    (log) => log.clientTimestampIso?.slice(0, 10) === todayIso
  ).length;

  const clinical: ClinicalStaffSummaryData = {
    totalPatients: input.patients.filter((p) => !p.isDeleted).length,
    serialTotalToday: todayAppts.length,
    serialArrived,
    serialSeen,
    serialWaiting,
    reportsDone,
    reportsPending,
    diagnosticTestCountToday,
    diagnosticTestBdtToday: paisaToBdt(diagnosticTestPaisaToday),
    activeStaffTotal: input.staffList.filter((s) => s.active).length,
    staffActionsToday,
    staffWorkflowSteps: [
      { key: 'reception', count: todayAppts.length },
      { key: 'doctor', count: serialSeen },
      {
        key: 'lab',
        count: activeReports.filter((r) => r.createdDate === todayIso).length,
      },
      { key: 'accounts', count: todayInvoices.length },
    ],
  };

  return {
    todaySales,
    yesterdaySales,
    percentChange,
    billsTodayCount: todayInvoices.length,
    cashInHandToday: paisaToBdt(cashInHandPaisa),
    totalDue,
    hasAnyInvoices: activeInvoices.length > 0,
    chart7d,
    recentBills: activeInvoices.slice(0, 8),
    lowStockItems,
    expiringBatches,
    todayDueInvoices,
    clinical,
  };
}
