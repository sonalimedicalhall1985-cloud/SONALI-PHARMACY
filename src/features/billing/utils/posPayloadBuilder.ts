import type {
  AppLanguage,
  BillingHandoffContext,
  DoctorRecord,
  PatientVisitType,
} from '../../../types';
import { getDoctorFees } from '../../../utils/doctorSchedule';
import { getTodayIsoDate } from '../../../utils/formatters';
import type { InvoiceSequencePrefs } from '../services/localHoldAndQueue';
import type {
  BillingCalculationResult,
  BillingMode,
  CartItem,
  CatalogItemRecord,
  DiscountMode,
  FullInvoiceRecord,
  InvoiceCustomerSnapshot,
  OfflineInvoicePayload,
  SplitPaymentRow,
  StockBatchRecord,
} from '../types';
import { bdtToPaisa, deriveInvoiceStatus, paisaToBdt } from './billingMath';

export function makeLineId(): string {
  return `ln_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function defaultWalkInCustomer(language: AppLanguage): InvoiceCustomerSnapshot {
  return {
    patientId: 'walk_in',
    patientCode: 'WALK-IN',
    name: language === 'bn' ? 'ওয়াক-ইন ক্রেতা' : 'Walk-in Customer',
    phone: '',
  };
}

export function resolveCartVisitDate(cart: ReadonlyArray<CartItem>): string | undefined {
  let latest: string | undefined;
  for (const item of cart) {
    if (item.appointmentDate && (!latest || item.appointmentDate > latest)) {
      latest = item.appointmentDate;
    }
  }
  return latest;
}

export function buildCartItemFromHandoff(handoff: BillingHandoffContext): CartItem {
  const feePaisa = bdtToPaisa(handoff.appointment.consultationFee);
  return {
    lineId: makeLineId(),
    itemId: `appt_${handoff.appointment.id}`,
    name: `${handoff.appointment.doctorName} (${handoff.appointment.chamberRoom})`,
    genericName: handoff.appointment.doctorSpeciality ?? '',
    barcode: handoff.patient.patientCode,
    category: 'diagnostic_test',
    retailPricePaisa: feePaisa,
    wholesalePricePaisa: feePaisa,
    unitPricePaisa: feePaisa,
    priceOverridden: false,
    qty: 1,
    discountType: 'flat',
    discountValue: 0,
    trackStock: false,
    batchId: null,
    batchNumber: null,
    batchExpiryDate: null,
    appointmentId: handoff.appointment.id,
    appointmentDate: handoff.appointment.appointmentDate,
    patientVisitType: handoff.appointment.patientVisitType,
  };
}

export function buildCartItemFromCatalog(
  item: CatalogItemRecord,
  mode: BillingMode,
  batch: StockBatchRecord | null
): CartItem {
  const unitPrice = mode === 'wholesale' ? item.wholesalePricePaisa : item.retailPricePaisa;
  return {
    lineId: makeLineId(),
    itemId: item.id,
    name: item.name,
    genericName: item.genericName,
    barcode: item.barcode,
    category: item.category,
    retailPricePaisa: item.retailPricePaisa,
    wholesalePricePaisa: item.wholesalePricePaisa,
    unitPricePaisa: unitPrice,
    priceOverridden: false,
    qty: 1,
    discountType: 'flat',
    discountValue: 0,
    trackStock: item.trackStock,
    batchId: batch?.id ?? null,
    batchNumber: batch?.batchNumber ?? null,
    batchExpiryDate: batch?.expiryDate ?? null,
  };
}

export function buildDoctorCartItem(
  docRecord: DoctorRecord,
  visitType: PatientVisitType = 'new'
): CartItem {
  const { newFee, oldFee } = getDoctorFees(docRecord);
  const feePaisa = bdtToPaisa(visitType === 'old' ? oldFee : newFee);
  return {
    lineId: makeLineId(),
    itemId: `doc_${docRecord.id}`,
    name: `${docRecord.name} (${docRecord.chamberRoom})`,
    genericName: docRecord.speciality,
    barcode: docRecord.bmdcNumber,
    category: 'diagnostic_test',
    retailPricePaisa: feePaisa,
    wholesalePricePaisa: feePaisa,
    unitPricePaisa: feePaisa,
    priceOverridden: false,
    qty: 1,
    discountType: 'flat',
    discountValue: 0,
    trackStock: false,
    batchId: null,
    batchNumber: null,
    batchExpiryDate: null,
    patientVisitType: visitType,
  };
}

export function buildOfflineInvoicePayload(params: {
  idempotencyInvoiceId: string;
  mode: BillingMode;
  customer: InvoiceCustomerSnapshot;
  cart: CartItem[];
  invDiscType: DiscountMode;
  invoiceDiscountValue: number;
  vatPercent: number;
  totals: BillingCalculationResult;
  payments: SplitPaymentRow[];
  notes: string;
  seqPrefs: InvoiceSequencePrefs;
}): OfflineInvoicePayload {
  const todayIso = getTodayIsoDate();
  const visitDate = resolveCartVisitDate(params.cart);
  return {
    idempotencyInvoiceId: params.idempotencyInvoiceId,
    queuedAtIso: new Date().toISOString(),
    mode: params.mode,
    customer: params.customer,
    cart: params.cart,
    invoiceDiscountType: params.invDiscType,
    invoiceDiscountValue: params.invoiceDiscountValue,
    vatPercent: params.vatPercent,
    paidPaisa: params.totals.paidPaisa,
    splitPayments: params.payments.map((p) => ({
      method: p.method,
      amountPaisa: bdtToPaisa(Number(p.amountBdtInput) || 0),
      reference: p.reference.trim().slice(0, 64),
    })),
    notes: params.notes,
    prefix: params.seqPrefs.prefix,
    sequenceMode: params.seqPrefs.mode,
    ...(visitDate ? { visitDate, cashBookDate: visitDate } : { cashBookDate: todayIso }),
    previewTotals: params.totals,
  };
}

export function buildPreviewInvoiceRecord(params: {
  prefix: string;
  mode: BillingMode;
  customer: InvoiceCustomerSnapshot;
  cart: CartItem[];
  totals: BillingCalculationResult;
  vatPercent: number;
  payments: SplitPaymentRow[];
  notes: string;
}): FullInvoiceRecord {
  const { totals } = params;
  const createdDate = getTodayIsoDate();
  const visitDate = resolveCartVisitDate(params.cart);
  const isAdvancePayment = Boolean(visitDate && visitDate > createdDate && totals.paidPaisa > 0);
  return {
    id: 'preview',
    invoiceNumber: `${params.prefix}-PREVIEW`,
    mode: params.mode,
    patientId: params.customer.patientId,
    patientCode: params.customer.patientCode,
    customerName: params.customer.name,
    customerPhone: params.customer.phone,
    items: params.cart.map((c, idx) => ({
      lineId: c.lineId,
      itemId: c.itemId,
      name: c.name,
      category: c.category,
      qty: c.qty,
      returnedQty: 0,
      unitPricePaisa: c.unitPricePaisa,
      discountType: c.discountType,
      discountValue: c.discountValue,
      lineDiscountPaisa: totals.lines[idx]?.lineDiscountPaisa ?? 0,
      lineNetPaisa: totals.lines[idx]?.lineNetPaisa ?? 0,
      trackStock: c.trackStock,
      batchId: c.batchId,
      batchNumber: c.batchNumber,
      batchExpiryDate: c.batchExpiryDate,
    })),
    subtotalPaisa: totals.subtotalPaisa,
    lineDiscountTotalPaisa: totals.lineDiscountTotalPaisa,
    invoiceDiscountPaisa: totals.invoiceDiscountPaisa,
    totalDiscountPaisa: totals.totalDiscountPaisa,
    vatPercent: params.vatPercent,
    vatPaisa: totals.vatPaisa,
    grandTotalPaisa: totals.grandTotalPaisa,
    paidPaisa: totals.paidPaisa,
    duePaisa: totals.duePaisa,
    changePaisa: totals.changePaisa,
    totalAmount: paisaToBdt(totals.grandTotalPaisa),
    paidAmount: paisaToBdt(Math.min(totals.paidPaisa, totals.grandTotalPaisa)),
    dueAmount: paisaToBdt(totals.duePaisa),
    paymentMethods: params.payments.map((p) => p.method),
    splitPayments: [],
    createdDate,
    visitDate,
    cashBookDate: visitDate || createdDate,
    isAdvancePayment,
    createdAtIso: new Date().toISOString(),
    createdByEmail: '',
    createdByRole: 'owner',
    status: deriveInvoiceStatus(totals.grandTotalPaisa, totals.paidPaisa, totals.duePaisa),
    notes: params.notes,
    isDeleted: false,
  };
}
