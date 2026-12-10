import type {
  BatchExpiryFlag,
  BillingLineInput,
  FefoSelectionResult,
  InvoiceLineItem,
  StockBatchRecord,
} from '../types';
import { calculateInvoiceTotals, deriveInvoiceStatus } from './billingMath';

export function getBatchExpiryFlag(
  expiryDate: string,
  referenceDateIso: string,
  nearExpiryDays = 30
): BatchExpiryFlag {
  if (!expiryDate || !/^\d{4}-\d{2}-\d{2}$/.test(expiryDate)) return 'ok';
  if (expiryDate < referenceDateIso) return 'expired';

  const expTime = new Date(`${expiryDate}T00:00:00Z`).getTime();
  const refTime = new Date(`${referenceDateIso}T00:00:00Z`).getTime();
  if (Number.isNaN(expTime) || Number.isNaN(refTime)) return 'ok';

  const diffDays = Math.floor((expTime - refTime) / (1000 * 60 * 60 * 24));
  if (diffDays <= nearExpiryDays) return 'near_expiry';
  return 'ok';
}

export function sortBatchesFefo(batches: ReadonlyArray<StockBatchRecord>): StockBatchRecord[] {
  return [...batches]
    .filter((b) => !b.isDeleted && b.qtyRemaining > 0)
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
}

export function pickFefoBatchForItem(
  batches: ReadonlyArray<StockBatchRecord>,
  itemId: string,
  requestedQty: number,
  referenceDateIso: string,
  preferredBatchId?: string | null
): FefoSelectionResult {
  const activeForItem = sortBatchesFefo(batches.filter((b) => b.itemId === itemId));
  const totalAvailableStock = activeForItem.reduce((sum, b) => sum + b.qtyRemaining, 0);

  if (activeForItem.length === 0) {
    return {
      batch: null,
      expiryFlag: 'ok',
      totalAvailableStock: 0,
      exceedsBatchStock: requestedQty > 0,
      exceedsTotalStock: requestedQty > 0,
    };
  }

  const preferred = preferredBatchId
    ? activeForItem.find((b) => b.id === preferredBatchId) ?? null
    : null;
  const nonExpired = activeForItem.find((b) => b.expiryDate >= referenceDateIso) ?? null;
  const chosen = preferred ?? nonExpired ?? activeForItem[0];

  return {
    batch: chosen,
    expiryFlag: getBatchExpiryFlag(chosen.expiryDate, referenceDateIso),
    totalAvailableStock,
    exceedsBatchStock: requestedQty > chosen.qtyRemaining,
    exceedsTotalStock: requestedQty > totalAvailableStock,
  };
}

export interface ReturnAdjustmentInput {
  originalItems: ReadonlyArray<InvoiceLineItem>;
  returnQtyByLineId: Readonly<Record<string, number>>;
  invoiceDiscountType: 'flat';
  invoiceDiscountPaisa: number;
  vatPercent: number;
  previousPaidPaisa: number;
}

export interface ReturnAdjustmentResult {
  updatedItems: InvoiceLineItem[];
  restockByBatchId: Record<string, number>;
  newTotals: ReturnType<typeof calculateInvoiceTotals>;
  newStatus: ReturnType<typeof deriveInvoiceStatus>;
  refundDueToCustomerPaisa: number;
  allReturned: boolean;
}

export function computeInvoiceReturnAdjustment(
  input: ReturnAdjustmentInput
): ReturnAdjustmentResult {
  const restockByBatchId: Record<string, number> = {};
  const updatedItems: InvoiceLineItem[] = [];
  const activeLinesForMath: BillingLineInput[] = [];

  for (const item of input.originalItems) {
    const maxReturnable = Math.max(0, item.qty - item.returnedQty);
    const reqReturn = Math.max(
      0,
      Math.min(maxReturnable, Math.round(input.returnQtyByLineId[item.lineId] ?? 0))
    );
    const nextReturnedQty = item.returnedQty + reqReturn;
    const remainingQty = Math.max(0, item.qty - nextReturnedQty);

    if (reqReturn > 0 && item.trackStock && item.batchId) {
      restockByBatchId[item.batchId] = (restockByBatchId[item.batchId] ?? 0) + reqReturn;
    }

    const lineMath = calculateInvoiceTotals({
      items: [
        {
          id: item.lineId,
          qty: remainingQty,
          unitPricePaisa: item.unitPricePaisa,
          discountType: item.discountType,
          discountValue: item.discountValue,
        },
      ],
      invoiceDiscountType: 'flat',
      invoiceDiscountValue: 0,
      vatPercent: 0,
      paidPaisa: 0,
    }).lines[0];

    updatedItems.push({
      ...item,
      returnedQty: nextReturnedQty,
      lineDiscountPaisa: lineMath.lineDiscountPaisa,
      lineNetPaisa: lineMath.lineNetPaisa,
    });

    activeLinesForMath.push({
      id: item.lineId,
      qty: remainingQty,
      unitPricePaisa: item.unitPricePaisa,
      discountType: item.discountType,
      discountValue: item.discountValue,
    });
  }

  const allReturned = updatedItems.every((i) => i.qty - i.returnedQty <= 0);

  const previewBeforePaid = calculateInvoiceTotals({
    items: activeLinesForMath,
    invoiceDiscountType: input.invoiceDiscountType,
    invoiceDiscountValue: input.invoiceDiscountPaisa,
    vatPercent: input.vatPercent,
    paidPaisa: 0,
  });

  const retainedPaidPaisa = Math.min(
    input.previousPaidPaisa,
    previewBeforePaid.grandTotalPaisa
  );
  const refundDueToCustomerPaisa = Math.max(
    0,
    input.previousPaidPaisa - previewBeforePaid.grandTotalPaisa
  );

  const newTotals = calculateInvoiceTotals({
    items: activeLinesForMath,
    invoiceDiscountType: input.invoiceDiscountType,
    invoiceDiscountValue: input.invoiceDiscountPaisa,
    vatPercent: input.vatPercent,
    paidPaisa: retainedPaidPaisa,
  });

  const newStatus = deriveInvoiceStatus(
    newTotals.grandTotalPaisa,
    newTotals.paidPaisa,
    newTotals.duePaisa,
    allReturned
  );

  return {
    updatedItems,
    restockByBatchId,
    newTotals,
    newStatus,
    refundDueToCustomerPaisa,
    allReturned,
  };
}
