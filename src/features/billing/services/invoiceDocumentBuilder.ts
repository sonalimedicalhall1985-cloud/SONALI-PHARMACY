import type { UserRole } from '../../../types';
import type {
  BillingCalculationResult,
  FullInvoiceRecord,
  InvoiceLineItem,
  OfflineInvoicePayload,
  PaymentMethod,
} from '../types';
import { deriveInvoiceStatus, paisaToBdt } from '../utils/billingMath';

export function makeBillingDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function buildCommittedInvoiceData(params: {
  payload: OfflineInvoicePayload;
  calc: BillingCalculationResult;
  invoiceNumber: string;
  createdDate: string;
  createdAtIso: string;
  actorEmail: string;
  actorRole: UserRole;
}): {
  docData: Omit<FullInvoiceRecord, 'id'>;
  methods: PaymentMethod[];
} {
  const { payload, calc } = params;

  const itemsSnapshot: InvoiceLineItem[] = payload.cart.map((c, idx) => ({
    lineId: c.lineId,
    itemId: c.itemId,
    name: c.name.slice(0, 120),
    category: c.category,
    qty: calc.lines[idx].qty,
    returnedQty: 0,
    unitPricePaisa: calc.lines[idx].unitPricePaisa,
    discountType: c.discountType,
    discountValue: c.discountValue,
    lineDiscountPaisa: calc.lines[idx].lineDiscountPaisa,
    lineNetPaisa: calc.lines[idx].lineNetPaisa,
    trackStock: c.trackStock,
    batchId: c.batchId,
    batchNumber: c.batchNumber,
    batchExpiryDate: c.batchExpiryDate,
  }));

  const methods: PaymentMethod[] = Array.from(
    new Set(
      payload.splitPayments
        .filter((p) => p.amountPaisa > 0)
        .map((p) => p.method)
    )
  );
  if (methods.length === 0) methods.push('cash');

  const status = deriveInvoiceStatus(
    calc.grandTotalPaisa,
    calc.paidPaisa,
    calc.duePaisa,
    false
  );

  const visitDate = payload.visitDate;
  const cashBookDate = payload.cashBookDate || visitDate || params.createdDate;
  const isAdvancePayment = Boolean(
    visitDate && visitDate > params.createdDate && calc.paidPaisa > 0
  );

  const docData: Omit<FullInvoiceRecord, 'id'> = {
    invoiceNumber: params.invoiceNumber,
    mode: payload.mode,
    patientId: payload.customer.patientId,
    patientCode: payload.customer.patientCode,
    customerName: payload.customer.name.slice(0, 120),
    customerPhone: payload.customer.phone.slice(0, 16),
    items: itemsSnapshot,
    subtotalPaisa: calc.subtotalPaisa,
    lineDiscountTotalPaisa: calc.lineDiscountTotalPaisa,
    invoiceDiscountPaisa: calc.invoiceDiscountPaisa,
    totalDiscountPaisa: calc.totalDiscountPaisa,
    vatPercent: payload.vatPercent,
    vatPaisa: calc.vatPaisa,
    grandTotalPaisa: calc.grandTotalPaisa,
    paidPaisa: calc.paidPaisa,
    duePaisa: calc.duePaisa,
    changePaisa: calc.changePaisa,
    totalAmount: paisaToBdt(calc.grandTotalPaisa),
    paidAmount: paisaToBdt(Math.min(calc.paidPaisa, calc.grandTotalPaisa)),
    dueAmount: paisaToBdt(calc.duePaisa),
    paymentMethods: methods,
    splitPayments: payload.splitPayments.slice(0, 8),
    createdDate: params.createdDate,
    ...(visitDate ? { visitDate } : {}),
    cashBookDate,
    ...(isAdvancePayment
      ? { isAdvancePayment: true, advanceCollectedByEmail: params.actorEmail }
      : {}),
    createdAtIso: params.createdAtIso,
    createdByEmail: params.actorEmail,
    createdByRole: params.actorRole,
    status,
    notes: payload.notes.trim().slice(0, 300),
    isDeleted: false,
  };

  return { docData, methods };
}
