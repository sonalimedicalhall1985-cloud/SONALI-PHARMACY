import type {
  BillingCalculationInput,
  BillingCalculationResult,
  BillingLineInput,
  ComputedBillingLine,
  DiscountMode,
  InvoiceStatus,
} from '../types';

export function bdtToPaisa(bdtAmount: number): number {
  if (!Number.isFinite(bdtAmount) || bdtAmount <= 0) return 0;
  return Math.round(bdtAmount * 100);
}

export function paisaToBdt(paisa: number): number {
  if (!Number.isFinite(paisa)) return 0;
  return Math.round(paisa) / 100;
}

export function clampNonNegativeInt(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(value);
}

export function computeDiscountPaisa(
  basePaisa: number,
  discountType: DiscountMode,
  discountValue: number
): number {
  const safeBase = clampNonNegativeInt(basePaisa);
  if (safeBase === 0 || !Number.isFinite(discountValue) || discountValue <= 0) {
    return 0;
  }

  if (discountType === 'percent') {
    const clampedPct = Math.max(0, Math.min(100, discountValue));
    const computed = Math.round((safeBase * clampedPct) / 100);
    return Math.min(safeBase, Math.max(0, computed));
  }

  const flatPaisa = clampNonNegativeInt(discountValue);
  return Math.min(safeBase, flatPaisa);
}

export function computeLineItem(input: BillingLineInput): ComputedBillingLine {
  const qty = clampNonNegativeInt(input.qty);
  const unitPricePaisa = clampNonNegativeInt(input.unitPricePaisa);
  const lineGrossPaisa = qty * unitPricePaisa;

  const lineDiscountPaisa =
    qty === 0
      ? 0
      : computeDiscountPaisa(lineGrossPaisa, input.discountType, input.discountValue);

  const lineNetPaisa = lineGrossPaisa - lineDiscountPaisa;

  return {
    id: input.id,
    qty,
    unitPricePaisa,
    lineGrossPaisa,
    lineDiscountPaisa,
    lineNetPaisa,
  };
}

export function calculateInvoiceTotals(
  input: BillingCalculationInput
): BillingCalculationResult {
  const lines = input.items.map(computeLineItem);

  let subtotalPaisa = 0;
  let lineDiscountTotalPaisa = 0;

  for (const line of lines) {
    subtotalPaisa += line.lineGrossPaisa;
    lineDiscountTotalPaisa += line.lineDiscountPaisa;
  }

  const afterLineDiscountPaisa = Math.max(0, subtotalPaisa - lineDiscountTotalPaisa);
  const invoiceDiscountPaisa = computeDiscountPaisa(
    afterLineDiscountPaisa,
    input.invoiceDiscountType,
    input.invoiceDiscountValue
  );

  const totalDiscountPaisa = lineDiscountTotalPaisa + invoiceDiscountPaisa;
  const taxableAmountPaisa = Math.max(0, subtotalPaisa - totalDiscountPaisa);

  const safeVatPercent = Number.isFinite(input.vatPercent)
    ? Math.max(0, Math.min(100, input.vatPercent))
    : 0;
  const vatPaisa = Math.max(0, Math.round((taxableAmountPaisa * safeVatPercent) / 100));

  const grandTotalPaisa = taxableAmountPaisa + vatPaisa;
  const paidPaisa = clampNonNegativeInt(input.paidPaisa);

  const duePaisa = Math.max(0, grandTotalPaisa - paidPaisa);
  const changePaisa = Math.max(0, paidPaisa - grandTotalPaisa);

  return {
    lines,
    subtotalPaisa,
    lineDiscountTotalPaisa,
    invoiceDiscountPaisa,
    totalDiscountPaisa,
    taxableAmountPaisa,
    vatPaisa,
    grandTotalPaisa,
    paidPaisa,
    duePaisa,
    changePaisa,
  };
}

export function deriveInvoiceStatus(
  grandTotalPaisa: number,
  paidPaisa: number,
  duePaisa: number,
  allReturned = false
): InvoiceStatus {
  if (allReturned) return 'returned';
  if (duePaisa <= 0) return 'paid';
  if (paidPaisa > 0 && paidPaisa < grandTotalPaisa) return 'partial';
  return 'due';
}

export function sumSplitPaymentsPaisa(
  amountsBdt: ReadonlyArray<string | number>
): number {
  let total = 0;
  for (const val of amountsBdt) {
    const numeric = typeof val === 'number' ? val : Number(val);
    if (Number.isFinite(numeric) && numeric > 0) {
      total += bdtToPaisa(numeric);
    }
  }
  return total;
}
