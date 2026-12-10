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
import type { FullInvoiceRecord, OfflineInvoicePayload } from '../types';
import { calculateInvoiceTotals, paisaToBdt } from '../utils/billingMath';
import { buildCommittedInvoiceData, makeBillingDocId } from './invoiceDocumentBuilder';

export function generateIdempotentInvoiceId(): string {
  return makeBillingDocId('inv');
}

export async function commitInvoiceTransaction(params: {
  payload: OfflineInvoicePayload;
  actorRole: UserRole;
}): Promise<FullInvoiceRecord> {
  const user = auth.currentUser;
  const actorEmail = normalizeEmail(user?.email);
  if (!user || !actorEmail) throw new Error('Authentication required');

  const { payload } = params;
  const invoiceId = payload.idempotencyInvoiceId;
  const createdDate = getTodayIsoDate();
  const createdAtIso = new Date().toISOString();

  const isFutureVisit = Boolean(payload.visitDate && payload.visitDate > createdDate);
  if (isFutureVisit && payload.paidPaisa > 0 && params.actorRole !== 'owner') {
    throw new Error('Advance payment on future serials requires Owner permission');
  }

  const counterId =
    payload.sequenceMode === 'daily' ? `invoiceSerial_${createdDate}` : 'invoiceSerial_global';

  const invoiceRef = doc(db, 'invoices', invoiceId);
  const counterRef = doc(db, 'counters', counterId);
  const hasLinkedPatient = payload.customer.patientId !== 'walk_in';
  const patientRef = hasLinkedPatient ? doc(db, 'patients', payload.customer.patientId) : null;

  const uniqueBatchIds = Array.from(
    new Set(payload.cart.filter((c) => c.trackStock && c.batchId).map((c) => c.batchId as string))
  );

  try {
    return await runTransaction(db, async (tx) => {
      const existingInv = await tx.get(invoiceRef);
      if (existingInv.exists()) {
        return {
          id: existingInv.id,
          ...(existingInv.data() as Omit<FullInvoiceRecord, 'id'>),
        };
      }

      const counterSnap = await tx.get(counterRef);
      const patientSnap = patientRef ? await tx.get(patientRef) : null;
      const batchSnaps = await Promise.all(
        uniqueBatchIds.map((bId) => tx.get(doc(db, 'stockBatches', bId)))
      );

      const batchQtyMap = new Map<string, number>();
      uniqueBatchIds.forEach((bId, idx) => {
        const snap = batchSnaps[idx];
        if (!snap.exists()) throw new Error(`Batch ${bId} no longer exists`);
        batchQtyMap.set(bId, Number(snap.data().qtyRemaining) || 0);
      });

      const requestedByBatch = new Map<string, number>();
      for (const item of payload.cart) {
        if (item.trackStock && item.batchId) {
          requestedByBatch.set(item.batchId, (requestedByBatch.get(item.batchId) ?? 0) + item.qty);
        }
      }

      for (const [bId, reqQty] of requestedByBatch.entries()) {
        if ((batchQtyMap.get(bId) ?? 0) < reqQty) {
          throw new Error(`Insufficient stock in batch ${bId}`);
        }
      }

      const calc = calculateInvoiceTotals({
        items: payload.cart.map((c) => ({
          id: c.lineId,
          qty: c.qty,
          unitPricePaisa: c.unitPricePaisa,
          discountType: c.discountType,
          discountValue: c.discountValue,
        })),
        invoiceDiscountType: payload.invoiceDiscountType,
        invoiceDiscountValue: payload.invoiceDiscountValue,
        vatPercent: payload.vatPercent,
        paidPaisa: payload.paidPaisa,
      });

      const nextSeq = counterSnap.exists() ? Number(counterSnap.data().nextSequence) || 1 : 1;
      const cleanPrefix = payload.prefix.trim().toUpperCase().slice(0, 8) || 'INV';
      const seqPad = String(nextSeq).padStart(4, '0');
      const invoiceNumber =
        payload.sequenceMode === 'daily'
          ? `${cleanPrefix}-${createdDate.replace(/-/g, '')}-${seqPad}`
          : `${cleanPrefix}-${seqPad}`;

      if (counterSnap.exists()) {
        tx.update(counterRef, { nextSequence: nextSeq + 1, updatedAt: serverTimestamp() });
      } else {
        tx.set(counterRef, { nextSequence: 2, prefix: cleanPrefix, updatedAt: serverTimestamp() });
      }

      for (const [bId, reqQty] of requestedByBatch.entries()) {
        tx.update(doc(db, 'stockBatches', bId), {
          qtyRemaining: (batchQtyMap.get(bId) ?? 0) - reqQty,
          updatedAt: serverTimestamp(),
        });
      }

      const { docData, methods } = buildCommittedInvoiceData({
        payload,
        calc,
        invoiceNumber,
        createdDate,
        createdAtIso,
        actorEmail,
        actorRole: params.actorRole,
      });

      tx.set(invoiceRef, {
        ...docData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (calc.paidPaisa > 0) {
        tx.set(doc(db, 'invoices', invoiceId, 'payments', `${invoiceId}_init`), {
          invoiceId,
          amountPaisa: Math.min(calc.paidPaisa, calc.grandTotalPaisa),
          method: methods[0],
          splitBreakdown: payload.splitPayments.slice(0, 8),
          collectedByEmail: actorEmail,
          collectedByRole: params.actorRole,
          note: docData.isAdvancePayment ? 'Advance payment (Owner)' : 'Initial counter payment',
          createdAtIso,
          createdAt: serverTimestamp(),
        });
      }

      if (patientRef && patientSnap?.exists() && calc.duePaisa > 0) {
        const prevDue = Number(patientSnap.data().totalDuePaisa) || 0;
        tx.update(patientRef, { totalDuePaisa: prevDue + calc.duePaisa, updatedAt: serverTimestamp() });
      }

      payload.cart.forEach((line, idx) => {
        if (
          line.category === 'diagnostic_test' &&
          !line.itemId.startsWith('appt_') &&
          !line.itemId.startsWith('doc_')
        ) {
          tx.set(doc(db, 'labReports', `rep_${invoiceId}_${idx}`), {
            patientId: payload.customer.patientId,
            patientCode: payload.customer.patientCode.slice(0, 32),
            patientName: payload.customer.name.slice(0, 120),
            patientPhone: payload.customer.phone.slice(0, 16),
            invoiceId,
            invoiceNumber,
            testItemId: line.itemId,
            testName: line.name.slice(0, 160),
            status: 'pending',
            kitsDeducted: false,
            createdDate,
            createdAtIso,
            isDeleted: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      });

      tx.set(doc(db, 'auditLogs', makeBillingDocId('aud_bill')), {
        action: docData.isAdvancePayment ? 'advance_payment' : 'bill_create',
        actorUid: user.uid,
        actorEmail,
        actorRole: params.actorRole,
        targetId: invoiceNumber,
        details: `${
          docData.isAdvancePayment ? `ADVANCE by ${actorEmail} for visit ${docData.visitDate}: ` : ''
        }Created ${invoiceNumber} (${payload.customer.name}): Total ৳${paisaToBdt(
          calc.grandTotalPaisa
        )}, Paid ৳${paisaToBdt(calc.paidPaisa)}, Due ৳${paisaToBdt(calc.duePaisa)}`.slice(0, 500),
        clientTimestampIso: createdAtIso,
        createdAt: serverTimestamp(),
      });

      return { id: invoiceId, ...docData };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `invoices/${invoiceId}`);
  }
}
