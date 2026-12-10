import {
  auth,
  db,
  doc,
  handleFirestoreError,
  OperationType,
  runTransaction,
  serverTimestamp,
} from '../../../firebase';
import type { UserRole } from '../../../types';
import { getTodayIsoDate } from '../../../utils/formatters';
import { normalizeEmail } from '../../../utils/roles';
import type { FullInvoiceRecord, PaymentMethod } from '../types';
import { deriveInvoiceStatus, paisaToBdt } from '../utils/billingMath';
import { makeBillingDocId } from './invoiceDocumentBuilder';

export async function collectInvoiceDueTransaction(params: {
  invoice: FullInvoiceRecord;
  collectedAmountPaisa: number;
  method: PaymentMethod;
  reference: string;
  note: string;
  actorRole: UserRole;
}): Promise<void> {
  const user = auth.currentUser;
  const actorEmail = normalizeEmail(user?.email);
  if (!user || !actorEmail) throw new Error('Authentication required');

  const todayIso = getTodayIsoDate();
  const invRef = doc(db, 'invoices', params.invoice.id);
  const hasPatient = params.invoice.patientId !== 'walk_in';
  const patientRef = hasPatient ? doc(db, 'patients', params.invoice.patientId) : null;
  const payId = makeBillingDocId('pay');
  const nowIso = new Date().toISOString();

  try {
    await runTransaction(db, async (tx) => {
      const invSnap = await tx.get(invRef);
      if (!invSnap.exists()) throw new Error('Invoice not found');
      const patientSnap = patientRef ? await tx.get(patientRef) : null;

      const invData = invSnap.data() as Omit<FullInvoiceRecord, 'id'>;
      const isFutureVisit = Boolean(invData.visitDate && invData.visitDate > todayIso);
      if (isFutureVisit && params.actorRole !== 'owner') {
        throw new Error('Payment is locked until the visit date (Owner only for advance)');
      }

      const currentDue = Math.max(0, Number(invData.duePaisa) || 0);
      const appliedPaisa = Math.min(currentDue, Math.max(0, Math.round(params.collectedAmountPaisa)));
      if (appliedPaisa <= 0) throw new Error('No due amount to collect');

      const nextPaidPaisa = (Number(invData.paidPaisa) || 0) + appliedPaisa;
      const grandTotal = Number(invData.grandTotalPaisa) || 0;
      const nextDuePaisa = Math.max(0, grandTotal - nextPaidPaisa);
      const nextStatus = deriveInvoiceStatus(
        grandTotal,
        nextPaidPaisa,
        nextDuePaisa,
        invData.status === 'returned'
      );

      const methods = Array.from(new Set([...(invData.paymentMethods || []), params.method]));

      tx.update(invRef, {
        paidPaisa: nextPaidPaisa,
        duePaisa: nextDuePaisa,
        paidAmount: paisaToBdt(Math.min(nextPaidPaisa, grandTotal)),
        dueAmount: paisaToBdt(nextDuePaisa),
        paymentMethods: methods,
        status: nextStatus,
        ...(isFutureVisit ? { isAdvancePayment: true, advanceCollectedByEmail: actorEmail } : {}),
        updatedAt: serverTimestamp(),
      });

      tx.set(doc(db, 'invoices', params.invoice.id, 'payments', payId), {
        invoiceId: params.invoice.id,
        amountPaisa: appliedPaisa,
        method: params.method,
        splitBreakdown: [
          {
            method: params.method,
            amountPaisa: appliedPaisa,
            reference: params.reference.slice(0, 64),
          },
        ],
        collectedByEmail: actorEmail,
        collectedByRole: params.actorRole,
        note: (
          isFutureVisit
            ? `[ADVANCE] ${params.note.trim()}`.trim()
            : params.note.trim()
        ).slice(0, 200),
        createdAtIso: nowIso,
        createdAt: serverTimestamp(),
      });

      if (patientRef && patientSnap?.exists()) {
        const prevDue = Math.max(0, Number(patientSnap.data().totalDuePaisa) || 0);
        tx.update(patientRef, {
          totalDuePaisa: Math.max(0, prevDue - appliedPaisa),
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(doc(db, 'auditLogs', makeBillingDocId('aud_due')), {
        action: isFutureVisit ? 'advance_payment' : 'due_collect',
        actorUid: user.uid,
        actorEmail,
        actorRole: params.actorRole,
        targetId: invData.invoiceNumber,
        details: `${
          isFutureVisit ? `ADVANCE by ${actorEmail} (visit ${invData.visitDate}): ` : ''
        }Collected ৳${paisaToBdt(appliedPaisa)} via ${params.method}; remaining due ৳${paisaToBdt(
          nextDuePaisa
        )}`.slice(0, 500),
        clientTimestampIso: nowIso,
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `invoices/${params.invoice.id}`);
  }
}
