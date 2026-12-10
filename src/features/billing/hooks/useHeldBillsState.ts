import { useCallback, useState } from 'react';
import {
  deleteHeldBill,
  loadHeldBills,
  parkHeldBill,
} from '../services/localHoldAndQueue';
import type {
  BillingMode,
  CartItem,
  DiscountMode,
  HeldBillRecord,
  InvoiceCustomerSnapshot,
  SplitPaymentRow,
} from '../types';

export function useHeldBillsState(params: {
  mode: BillingMode;
  customer: InvoiceCustomerSnapshot;
  cart: CartItem[];
  invDiscType: DiscountMode;
  invDiscInput: string;
  vatInput: string;
  payments: SplitPaymentRow[];
  notes: string;
  onResetForm: () => void;
  onApplyHeldBill: (bill: HeldBillRecord) => void;
}) {
  const [heldBills, setHeldBills] = useState<HeldBillRecord[]>(loadHeldBills);
  const [holdMaxAlert, setHoldMaxAlert] = useState(false);

  const holdCurrentBill = useCallback(() => {
    if (params.cart.length === 0) return;
    const result = parkHeldBill({
      id: `hold_${Date.now()}`,
      heldAtIso: new Date().toISOString(),
      mode: params.mode,
      customer: params.customer,
      cart: params.cart,
      invoiceDiscountType: params.invDiscType,
      invoiceDiscountInput: params.invDiscInput,
      vatPercentInput: params.vatInput,
      payments: params.payments,
      notes: params.notes,
    });
    setHeldBills(result.list);
    setHoldMaxAlert(result.capped);
    if (!result.capped) params.onResetForm();
  }, [params]);

  const resumeHeldBill = useCallback(
    (bill: HeldBillRecord) => {
      params.onApplyHeldBill(bill);
      setHeldBills(deleteHeldBill(bill.id));
      setHoldMaxAlert(false);
    },
    [params]
  );

  const discardHeldBill = useCallback((billId: string) => {
    setHeldBills(deleteHeldBill(billId));
    setHoldMaxAlert(false);
  }, []);

  return { heldBills, holdMaxAlert, holdCurrentBill, resumeHeldBill, discardHeldBill };
}
