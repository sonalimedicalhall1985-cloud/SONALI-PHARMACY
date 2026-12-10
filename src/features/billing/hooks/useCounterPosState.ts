import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AppLanguage,
  AppointmentRecord,
  BillingHandoffContext,
  DoctorRecord,
} from '../../../types';
import { detectPatientVisitType } from '../../../utils/doctorSchedule';
import { getTodayIsoDate } from '../../../utils/formatters';
import {
  loadSequencePrefs,
  saveSequencePrefs,
  type InvoiceSequencePrefs,
} from '../services/localHoldAndQueue';
import type {
  BillingMode, CartItem, CatalogItemRecord, DiscountMode, FullInvoiceRecord,
  HeldBillRecord, InvoiceCustomerSnapshot, OfflineInvoicePayload, SplitPaymentRow,
  StockBatchRecord,
} from '../types';
import { bdtToPaisa, calculateInvoiceTotals, sumSplitPaymentsPaisa } from '../utils/billingMath';
import { pickFefoBatchForItem } from '../utils/fefoAndReturns';
import {
  buildCartItemFromCatalog, buildCartItemFromHandoff, buildDoctorCartItem,
  buildOfflineInvoicePayload, buildPreviewInvoiceRecord, defaultWalkInCustomer,
} from '../utils/posPayloadBuilder';
import { useHeldBillsState } from './useHeldBillsState';

export function useCounterPosState(params: {
  language: AppLanguage;
  isAdmin: boolean;
  appointments?: ReadonlyArray<AppointmentRecord>;
  batches: ReadonlyArray<StockBatchRecord>;
  billingHandoff: BillingHandoffContext | null;
  onClearHandoff: () => void;
}) {
  const { language, isAdmin, appointments = [], batches, billingHandoff, onClearHandoff } = params;
  const [mode, setMode] = useState<BillingMode>('diagnostic');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [lastRemoved, setLastRemoved] = useState<CartItem | null>(null);
  const [customer, setCustomer] = useState<InvoiceCustomerSnapshot>(() => defaultWalkInCustomer(language));
  const [invDiscType, setInvDiscType] = useState<DiscountMode>('flat');
  const [invDiscInput, setInvDiscInput] = useState('');
  const [vatInput, setVatInput] = useState('');
  const [payments, setPayments] = useState<SplitPaymentRow[]>([
    { id: 'pay_1', method: 'cash', amountBdtInput: '', reference: '' },
  ]);
  const [notes, setNotes] = useState('');
  const [seqPrefs, setSeqPrefsState] = useState<InvoiceSequencePrefs>(loadSequencePrefs);

  const setSeqPrefs = useCallback((next: InvoiceSequencePrefs) => {
    setSeqPrefsState(next);
    saveSequencePrefs(next);
  }, []);

  useEffect(() => {
    if (!billingHandoff) return;
    setMode('diagnostic');
    setCustomer({
      patientId: billingHandoff.patient.id,
      patientCode: billingHandoff.patient.patientCode,
      name: billingHandoff.patient.name,
      phone: billingHandoff.patient.phone,
    });
    const newItem = buildCartItemFromHandoff(billingHandoff);
    setCart((prev) => (prev.some((c) => c.itemId === newItem.itemId) ? prev : [...prev, newItem]));
    onClearHandoff();
  }, [billingHandoff, onClearHandoff]);

  const futureVisitDate = useMemo(() => {
    const todayIso = getTodayIsoDate();
    return cart.reduce<string | null>((max, item) => {
      if (item.appointmentDate && item.appointmentDate > todayIso) {
        return !max || item.appointmentDate > max ? item.appointmentDate : max;
      }
      return max;
    }, null);
  }, [cart]);

  const isPaymentLockedForFuture = Boolean(futureVisitDate) && !isAdmin;

  useEffect(() => {
    if (!isPaymentLockedForFuture) return;
    setPayments([{ id: 'pay_1', method: 'cash', amountBdtInput: '', reference: '' }]);
  }, [isPaymentLockedForFuture]);

  const switchMode = useCallback((nextMode: BillingMode) => {
    setMode(nextMode);
    setCart((prev) =>
      prev.map((item) =>
        item.priceOverridden || item.category === 'diagnostic_test'
          ? item
          : { ...item, unitPricePaisa: nextMode === 'wholesale' ? item.wholesalePricePaisa : item.retailPricePaisa }
      )
    );
  }, []);

  const addCatalogItem = useCallback((item: CatalogItemRecord) => {
    const fefo = item.trackStock ? pickFefoBatchForItem(batches, item.id, 1, getTodayIsoDate()) : null;
    const batchId = fefo?.batch?.id ?? null;
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.itemId === item.id && c.batchId === batchId);
      if (idx >= 0) return prev.map((c, i) => (i === idx ? { ...c, qty: c.qty + 1 } : c));
      return [...prev, buildCartItemFromCatalog(item, mode, fefo?.batch ?? null)];
    });
  }, [batches, mode]);

  const addDoctorConsult = useCallback((docRecord: DoctorRecord) => {
    const patientId = customer.patientId !== 'walk_in' ? customer.patientId : null;
    const visitCheck = detectPatientVisitType({
      patientId, doctorId: docRecord.id, appointments, referenceDateIso: getTodayIsoDate(),
    });
    setCart((prev) => [...prev, buildDoctorCartItem(docRecord, visitCheck.detectedType)]);
  }, [appointments, customer.patientId]);

  const updateCartItem = useCallback((lineId: string, patch: Partial<CartItem>) => {
    setCart((prev) => prev.map((c) => (c.lineId === lineId ? { ...c, ...patch } : c)));
  }, []);

  const removeCartItem = useCallback((lineId: string) => {
    setCart((prev) => {
      const target = prev.find((c) => c.lineId === lineId) ?? null;
      if (target) setLastRemoved(target);
      return prev.filter((c) => c.lineId !== lineId);
    });
  }, []);

  const undoRemove = useCallback(() => {
    if (!lastRemoved) return;
    setCart((prev) => [...prev, lastRemoved]);
    setLastRemoved(null);
  }, [lastRemoved]);

  const hasStockBlock = useMemo(() => {
    return cart.some((item) => {
      if (!item.trackStock) return false;
      const batch = batches.find((b) => b.id === item.batchId && !b.isDeleted);
      return !batch || item.qty > batch.qtyRemaining;
    });
  }, [cart, batches]);

  const paidPaisa = useMemo(
    () => (isPaymentLockedForFuture ? 0 : sumSplitPaymentsPaisa(payments.map((p) => p.amountBdtInput))),
    [isPaymentLockedForFuture, payments]
  );

  const invoiceDiscountValue =
    invDiscType === 'flat'
      ? bdtToPaisa(Number(invDiscInput) || 0)
      : Math.max(0, Math.min(100, Number(invDiscInput) || 0));
  const vatPercent = Math.max(0, Math.min(100, Number(vatInput) || 0));

  const totals = useMemo(() => calculateInvoiceTotals({
    items: cart.map((c) => ({
      id: c.lineId, qty: c.qty, unitPricePaisa: c.unitPricePaisa,
      discountType: c.discountType, discountValue: c.discountValue,
    })),
    invoiceDiscountType: invDiscType, invoiceDiscountValue, vatPercent, paidPaisa,
  }), [cart, invDiscType, invoiceDiscountValue, vatPercent, paidPaisa]);

  const isAdvancePayment = Boolean(futureVisitDate) && isAdmin && totals.paidPaisa > 0;

  const resetForm = useCallback(() => {
    setCart([]);
    setLastRemoved(null);
    setCustomer(defaultWalkInCustomer(language));
    setInvDiscInput('');
    setVatInput('');
    setPayments([{ id: 'pay_1', method: 'cash', amountBdtInput: '', reference: '' }]);
    setNotes('');
  }, [language]);

  const applyHeldBill = useCallback((bill: HeldBillRecord) => {
    setMode(bill.mode);
    setCustomer(bill.customer);
    setCart(bill.cart);
    setInvDiscType(bill.invoiceDiscountType);
    setInvDiscInput(bill.invoiceDiscountInput);
    setVatInput(bill.vatPercentInput);
    setPayments(bill.payments);
    setNotes(bill.notes);
  }, []);

  const holds = useHeldBillsState({
    mode, customer, cart, invDiscType, invDiscInput, vatInput, payments, notes,
    onResetForm: resetForm, onApplyHeldBill: applyHeldBill,
  });

  const buildPayload = useCallback((idempotencyInvoiceId: string): OfflineInvoicePayload =>
    buildOfflineInvoicePayload({
      idempotencyInvoiceId, mode, customer, cart, invDiscType, invoiceDiscountValue, vatPercent, totals,
      payments: isPaymentLockedForFuture ? [] : payments, notes, seqPrefs,
    }),
  [cart, customer, invDiscType, invoiceDiscountValue, isPaymentLockedForFuture, mode, notes, payments, seqPrefs, totals, vatPercent]);

  const previewInvoice: FullInvoiceRecord = useMemo(() =>
    buildPreviewInvoiceRecord({
      prefix: seqPrefs.prefix, mode, customer, cart, totals, vatPercent,
      payments: isPaymentLockedForFuture ? [] : payments, notes,
    }),
  [cart, customer, isPaymentLockedForFuture, mode, notes, payments, seqPrefs.prefix, totals, vatPercent]);

  return {
    mode, switchMode, cart, lastRemoved, undoRemove, addCatalogItem, addDoctorConsult,
    updateCartItem, removeCartItem, customer, setCustomer, invDiscType, setInvDiscType,
    invDiscInput, setInvDiscInput, vatInput, setVatInput, payments, setPayments,
    notes, setNotes, seqPrefs, setSeqPrefs, ...holds, hasStockBlock, totals,
    futureVisitDate, isPaymentLockedForFuture, isAdvancePayment,
    previewInvoice, buildPayload, resetForm,
  };
}
