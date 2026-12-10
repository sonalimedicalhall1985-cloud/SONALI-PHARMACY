import {
  buildFirestoreErrorInfo,
  collection,
  db,
  limit,
  onSnapshot,
  OperationType,
  query,
  where,
} from '../../../firebase';
import type { FullInvoiceRecord, PaymentEntryRecord } from '../types';

export function subscribeFullInvoices(
  enabled: boolean,
  onData: (invoices: FullInvoiceRecord[]) => void
): () => void {
  if (!enabled) {
    onData([]);
    return () => {};
  }
  const path = 'invoices';
  const q = query(collection(db, path), where('isDeleted', '==', false), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      const items: FullInvoiceRecord[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<FullInvoiceRecord, 'id'>),
      }));
      items.sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
      onData(items);
    },
    (error) => {
      console.error(
        'Invoices Listener Error:',
        JSON.stringify(buildFirestoreErrorInfo(error, OperationType.LIST, path))
      );
    }
  );
}

export function subscribeInvoicePayments(
  invoiceId: string | null,
  onData: (payments: PaymentEntryRecord[]) => void
): () => void {
  if (!invoiceId) {
    onData([]);
    return () => {};
  }
  const path = `invoices/${invoiceId}/payments`;
  const q = query(collection(db, 'invoices', invoiceId, 'payments'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const rows: PaymentEntryRecord[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<PaymentEntryRecord, 'id'>),
      }));
      rows.sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
      onData(rows);
    },
    (error) => {
      console.error(
        'Payments Listener Error:',
        JSON.stringify(buildFirestoreErrorInfo(error, OperationType.LIST, path))
      );
    }
  );
}
