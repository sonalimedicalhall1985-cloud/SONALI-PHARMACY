import assert from 'node:assert/strict';
import test from 'node:test';
import {
  bdtToPaisa,
  calculateInvoiceTotals,
  deriveInvoiceStatus,
  paisaToBdt,
  sumSplitPaymentsPaisa,
} from './billingMath.ts';
import {
  computeInvoiceReturnAdjustment,
  getBatchExpiryFlag,
  pickFefoBatchForItem,
} from './fefoAndReturns.ts';
import type { InvoiceLineItem, StockBatchRecord } from '../types.ts';

test('zero quantity line items produce zero totals and zero discount', () => {
  const res = calculateInvoiceTotals({
    items: [
      { id: '1', qty: 0, unitPricePaisa: 55000, discountType: 'percent', discountValue: 10 },
      { id: '2', qty: 0, unitPricePaisa: 25000, discountType: 'flat', discountValue: 5000 },
    ],
    invoiceDiscountType: 'flat',
    invoiceDiscountValue: 1000,
    vatPercent: 5,
    paidPaisa: 0,
  });

  assert.equal(res.subtotalPaisa, 0);
  assert.equal(res.totalDiscountPaisa, 0);
  assert.equal(res.vatPaisa, 0);
  assert.equal(res.grandTotalPaisa, 0);
  assert.equal(res.duePaisa, 0);
  assert.equal(res.changePaisa, 0);
});

test('100% line and invoice discounts yield zero grand total and zero VAT', () => {
  const res = calculateInvoiceTotals({
    items: [{ id: '1', qty: 2, unitPricePaisa: 75000, discountType: 'percent', discountValue: 100 }],
    invoiceDiscountType: 'percent',
    invoiceDiscountValue: 100,
    vatPercent: 15,
    paidPaisa: 0,
  });

  assert.equal(res.subtotalPaisa, 150000);
  assert.equal(res.lineDiscountTotalPaisa, 150000);
  assert.equal(res.invoiceDiscountPaisa, 0);
  assert.equal(res.taxableAmountPaisa, 0);
  assert.equal(res.vatPaisa, 0);
  assert.equal(res.grandTotalPaisa, 0);
});

test('discount exceeding line or invoice total is clamped cleanly (no negative total)', () => {
  const res = calculateInvoiceTotals({
    items: [{ id: '1', qty: 1, unitPricePaisa: 40000, discountType: 'flat', discountValue: 95000 }],
    invoiceDiscountType: 'flat',
    invoiceDiscountValue: 20000,
    vatPercent: 10,
    paidPaisa: 0,
  });

  assert.equal(res.subtotalPaisa, 40000);
  assert.equal(res.lineDiscountTotalPaisa, 40000);
  assert.equal(res.invoiceDiscountPaisa, 0);
  assert.equal(res.totalDiscountPaisa, 40000);
  assert.equal(res.grandTotalPaisa, 0);
});

test('overpayment returns exact change and zero due', () => {
  const res = calculateInvoiceTotals({
    items: [{ id: '1', qty: 2, unitPricePaisa: 35000, discountType: 'flat', discountValue: 0 }],
    invoiceDiscountType: 'flat',
    invoiceDiscountValue: 0,
    vatPercent: 0,
    paidPaisa: 100000,
  });

  assert.equal(res.grandTotalPaisa, 70000);
  assert.equal(res.duePaisa, 0);
  assert.equal(res.changePaisa, 30000);
  assert.equal(deriveInvoiceStatus(res.grandTotalPaisa, res.paidPaisa, res.duePaisa), 'paid');
});

test('partial payment returns exact due and zero change', () => {
  const res = calculateInvoiceTotals({
    items: [{ id: '1', qty: 3, unitPricePaisa: 50000, discountType: 'flat', discountValue: 10000 }],
    invoiceDiscountType: 'flat',
    invoiceDiscountValue: 0,
    vatPercent: 0,
    paidPaisa: 50000,
  });

  assert.equal(res.subtotalPaisa, 150000);
  assert.equal(res.totalDiscountPaisa, 10000);
  assert.equal(res.grandTotalPaisa, 140000);
  assert.equal(res.duePaisa, 90000);
  assert.equal(res.changePaisa, 0);
  assert.equal(deriveInvoiceStatus(res.grandTotalPaisa, res.paidPaisa, res.duePaisa), 'partial');
});

test('VAT is calculated strictly on the post-discount taxable amount in integer paisa', () => {
  const res = calculateInvoiceTotals({
    items: [
      { id: '1', qty: 2, unitPricePaisa: 100050, discountType: 'percent', discountValue: 10 },
      { id: '2', qty: 1, unitPricePaisa: 50000, discountType: 'flat', discountValue: 5000 },
    ],
    invoiceDiscountType: 'flat',
    invoiceDiscountValue: 10000,
    vatPercent: 7.5,
    paidPaisa: 200000,
  });

  // Line 1 gross = 200100, 10% disc = 20010, net = 180090
  // Line 2 gross = 50000, flat disc = 5000, net = 45000
  // Subtotal = 250100, lineDisc = 25010, afterLine = 225090
  // Inv disc = 10000 -> taxable = 215090
  // VAT 7.5% = Math.round(215090 * 7.5 / 100) = Math.round(16131.75) = 16132
  assert.equal(res.subtotalPaisa, 250100);
  assert.equal(res.lineDiscountTotalPaisa, 25010);
  assert.equal(res.invoiceDiscountPaisa, 10000);
  assert.equal(res.totalDiscountPaisa, 35010);
  assert.equal(res.taxableAmountPaisa, 215090);
  assert.equal(res.vatPaisa, 16132);
  assert.equal(res.grandTotalPaisa, 231222);
  assert.equal(res.duePaisa, 31222);
});

test('large numbers and split payment summation stay exact without float drift', () => {
  const unitPaisa = bdtToPaisa(19999.99);
  const res = calculateInvoiceTotals({
    items: [{ id: 'big', qty: 5000, unitPricePaisa: unitPaisa, discountType: 'percent', discountValue: 5 }],
    invoiceDiscountType: 'flat',
    invoiceDiscountValue: bdtToPaisa(50000),
    vatPercent: 5,
    paidPaisa: sumSplitPaymentsPaisa(['50000000', 49699974.75]),
  });

  assert.equal(unitPaisa, 1999999);
  assert.equal(res.subtotalPaisa, 9999995000);
  assert.equal(paisaToBdt(bdtToPaisa(1400.35)), 1400.35);
  assert.equal(res.grandTotalPaisa, res.subtotalPaisa - res.totalDiscountPaisa + res.vatPaisa);
});

test('FEFO picks earliest non-expired batch and flags expired / near-expiry correctly', () => {
  const batches: StockBatchRecord[] = [
    {
      id: 'b_expired',
      itemId: 'item1',
      batchNumber: 'OLD-01',
      expiryDate: '2026-12-01',
      qtyReceived: 10,
      qtyRemaining: 5,
      isDeleted: false,
      createdAtIso: '2026-01-01',
    },
    {
      id: 'b_later',
      itemId: 'item1',
      batchNumber: 'NEW-02',
      expiryDate: '2027-06-01',
      qtyReceived: 20,
      qtyRemaining: 20,
      isDeleted: false,
      createdAtIso: '2026-06-01',
    },
    {
      id: 'b_soon',
      itemId: 'item1',
      batchNumber: 'SOON-01',
      expiryDate: '2026-12-20',
      qtyReceived: 10,
      qtyRemaining: 4,
      isDeleted: false,
      createdAtIso: '2026-05-01',
    },
  ];

  const picked = pickFefoBatchForItem(batches, 'item1', 6, '2026-12-09');
  assert.equal(picked.batch?.id, 'b_soon');
  assert.equal(picked.expiryFlag, 'near_expiry');
  assert.equal(picked.exceedsBatchStock, true);
  assert.equal(picked.exceedsTotalStock, false);
  assert.equal(getBatchExpiryFlag('2026-12-01', '2026-12-09'), 'expired');
});

test('partial return restocks exact original batch and adjusts totals and refund', () => {
  const originalItems: InvoiceLineItem[] = [
    {
      lineId: 'l1',
      itemId: 'item1',
      name: 'Napa Extra',
      category: 'retail_product',
      qty: 4,
      returnedQty: 0,
      unitPricePaisa: 500,
      discountType: 'flat',
      discountValue: 0,
      lineDiscountPaisa: 0,
      lineNetPaisa: 2000,
      trackStock: true,
      batchId: 'b_soon',
      batchNumber: 'SOON-01',
      batchExpiryDate: '2026-12-20',
    },
  ];

  const adj = computeInvoiceReturnAdjustment({
    originalItems,
    returnQtyByLineId: { l1: 3 },
    invoiceDiscountType: 'flat',
    invoiceDiscountPaisa: 0,
    vatPercent: 0,
    previousPaidPaisa: 2000,
  });

  assert.equal(adj.restockByBatchId['b_soon'], 3);
  assert.equal(adj.newTotals.grandTotalPaisa, 500);
  assert.equal(adj.refundDueToCustomerPaisa, 1500);
  assert.equal(adj.newStatus, 'paid');
  assert.equal(adj.allReturned, false);
});
