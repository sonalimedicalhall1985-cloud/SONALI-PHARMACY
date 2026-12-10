import type { ActiveRouteId } from '../../types';
import type { FullInvoiceRecord } from '../billing/types';

export type BillingEntryIntent =
  | 'pos'
  | 'pos-diagnostic'
  | 'invoices'
  | 'invoices-due'
  | 'catalog';

export type AlertFilterKind =
  | 'low_stock'
  | 'expiring'
  | 'kit_low'
  | 'kit_expiring'
  | 'today_due'
  | 'order_day';

export interface SupplierScheduleTask {
  id: string;
  supplierName: string;
  itemSummary: string;
  dueDateIso: string;
  done: boolean;
  createdAtIso: string;
}

export interface LowStockAlertItem {
  itemId: string;
  name: string;
  category: string;
  qtyRemaining: number;
  threshold: number;
}

export interface ExpiringBatchAlertItem {
  batchId: string;
  itemName: string;
  batchNumber: string;
  expiryDate: string;
  qtyRemaining: number;
  isExpired: boolean;
}

export interface DailySalesChartPoint {
  isoDate: string;
  label: string;
  amount: number;
}

export interface ClinicalStaffSummaryData {
  totalPatients: number;
  serialTotalToday: number;
  serialArrived: number;
  serialSeen: number;
  serialWaiting: number;
  reportsDone: number;
  reportsPending: number;
  diagnosticTestCountToday: number;
  diagnosticTestBdtToday: number;
  activeStaffTotal: number;
  staffActionsToday: number;
  staffWorkflowSteps: Array<{
    key: 'reception' | 'doctor' | 'lab' | 'accounts';
    count: number;
  }>;
}

export interface HomeNavigateOptions {
  route: ActiveRouteId;
  billingIntent?: BillingEntryIntent;
}

export interface HomeDashboardData {
  todaySales: number;
  yesterdaySales: number;
  percentChange: number | null;
  billsTodayCount: number;
  cashInHandToday: number;
  totalDue: number;
  hasAnyInvoices: boolean;
  chart7d: DailySalesChartPoint[];
  recentBills: FullInvoiceRecord[];
  lowStockItems: LowStockAlertItem[];
  expiringBatches: ExpiringBatchAlertItem[];
  todayDueInvoices: FullInvoiceRecord[];
  clinical: ClinicalStaffSummaryData;
  isHydrating: boolean;
  hasError: boolean;
  retry: () => void;
}
