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
import { normalizeEmail } from '../../../utils/roles';
import type { FullInvoiceRecord } from '../types';
import { paisaToBdt } from '../utils/billingMath';
import { computeInvoiceReturnAdjustment } from '../utils/fefoAndReturns';
import { makeBillingDocId } from './invoiceDocumentBuilder';

export async function processInvoiceReturnTransaction(params: {
  invoice: FullInvoiceRecord;
  returnQtyByLineId: Record<string, number>;
  reason: string;
  actorRole: UserRole;
}): Promise<{ refundDuePaisa: number }> {
  const user = auth.currentUser;
  const actorEmail = normalizeEmail(user?.email);
  if (!user || !actorEmail) throw new Error('Authentication required');

  const invRef = doc(db, 'invoices', params.invoice.id);
  const hasPatient = params.invoice.patientId !== 'walk_in';
  const patientRef = hasPatient ? doc(db, 'patients', params.invoice.patientId) : null;
  const nowIso = new Date().toISOString();

  const batchIds = Array.from(
    new Set(
      params.invoice.items
        .filter((i) => (params.returnQtyByLineId[i.lineId] ?? 0) > 0 && i.trackStock && i.batchId)
        .map((i) => i.batchId as string)
    )
  );

  try {
    return await runTransaction(db, async (tx) => {
      const invSnap = await tx.get(invRef);
      if (!invSnap.exists()) throw new Error('Invoice not found');
      const patientSnap = patientRef ? await tx.get(patientRef) : null;
      const batchSnaps = await Promise.all(
        batchIds.map((bId) => tx.get(doc(db, 'stockBatches', bId)))
      );

      const invData = invSnap.data() as Omit<FullInvoiceRecord, 'id'>;
      const netPaidOnInvoicePaisa = Math.max(
        0,
        (Number(invData.paidPaisa) || 0) - (Number(invData.changePaisa) || 0)
      );
      const adjustment = computeInvoiceReturnAdjustment({
        originalItems: invData.items,
        returnQtyByLineId: params.returnQtyByLineId,
        invoiceDiscountType: 'flat',
        invoiceDiscountPaisa: Number(invData.invoiceDiscountPaisa) || 0,
        vatPercent: Number(invData.vatPercent) || 0,
        previousPaidPaisa: netPaidOnInvoicePaisa,
      });

      batchIds.forEach((bId, idx) => {
        const snap = batchSnaps[idx];
        const restockQty = adjustment.restockByBatchId[bId] ?? 0;
        if (snap.exists() && restockQty > 0) {
          const curQty = Math.max(0, Number(snap.data().qtyRemaining) || 0);
          tx.update(doc(db, 'stockBatches', bId), {
            qtyRemaining: curQty + restockQty,
            updatedAt: serverTimestamp(),
          });
        }
      });

      const oldDue = Math.max(0, Number(invData.duePaisa) || 0);
      const dueDelta = adjustment.newTotals.duePaisa - oldDue;

      tx.update(invRef, {
        items: adjustment.updatedItems,
        subtotalPaisa: adjustment.newTotals.subtotalPaisa,
        lineDiscountTotalPaisa: adjustment.newTotals.lineDiscountTotalPaisa,
        invoiceDiscountPaisa: adjustment.newTotals.invoiceDiscountPaisa,
        totalDiscountPaisa: adjustment.newTotals.totalDiscountPaisa,
        vatPaisa: adjustment.newTotals.vatPaisa,
        grandTotalPaisa: adjustment.newTotals.grandTotalPaisa,
        paidPaisa: adjustment.newTotals.paidPaisa,
        duePaisa: adjustment.newTotals.duePaisa,
        changePaisa: adjustment.newTotals.changePaisa,
        totalAmount: paisaToBdt(adjustment.newTotals.grandTotalPaisa),
        paidAmount: paisaToBdt(adjustment.newTotals.paidPaisa),
        dueAmount: paisaToBdt(adjustment.newTotals.duePaisa),
        status: adjustment.newStatus,
        updatedAt: serverTimestamp(),
      });

      if (patientRef && patientSnap?.exists() && dueDelta !== 0) {
        const prevPatDue = Math.max(0, Number(patientSnap.data().totalDuePaisa) || 0);
        tx.update(patientRef, {
          totalDuePaisa: Math.max(0, prevPatDue + dueDelta),
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(doc(db, 'invoiceReturns', makeBillingDocId('ret')), {
        invoiceId: params.invoice.id,
        invoiceNumber: invData.invoiceNumber,
        returnedItems: params.returnQtyByLineId,
        refundDuePaisa: adjustment.refundDueToCustomerPaisa,
        reason: params.reason.trim().slice(0, 240) || 'Item return',
        processedByEmail: actorEmail,
        processedByRole: params.actorRole,
        createdAtIso: nowIso,
        createdAt: serverTimestamp(),
      });

      tx.set(doc(db, 'auditLogs', makeBillingDocId('aud_ret')), {
        action: 'bill_return',
        actorUid: user.uid,
        actorEmail,
        actorRole: params.actorRole,
        targetId: invData.invoiceNumber,
        details: `Return processed on ${invData.invoiceNumber}; new total ৳${paisaToBdt(
          adjustment.newTotals.grandTotalPaisa
        )}, refund ৳${paisaToBdt(adjustment.refundDueToCustomerPaisa)}`.slice(0, 500),
        clientTimestampIso: nowIso,
        createdAt: serverTimestamp(),
      });

      return { refundDuePaisa: adjustment.refundDueToCustomerPaisa };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `invoices/${params.invoice.id}`);
  }
}
