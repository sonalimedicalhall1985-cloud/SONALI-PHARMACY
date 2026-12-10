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
import { makeBillingDocId } from './invoiceDocumentBuilder';

export async function softCancelInvoiceTransaction(params: {
  invoice: FullInvoiceRecord;
  actorRole: UserRole;
}): Promise<void> {
  const user = auth.currentUser;
  const actorEmail = normalizeEmail(user?.email);
  if (!user || !actorEmail) throw new Error('Authentication required');

  const invRef = doc(db, 'invoices', params.invoice.id);
  const hasPatient = params.invoice.patientId !== 'walk_in';
  const patientRef = hasPatient
    ? doc(db, 'patients', params.invoice.patientId)
    : null;
  const nowIso = new Date().toISOString();

  try {
    await runTransaction(db, async (tx) => {
      const invSnap = await tx.get(invRef);
      if (!invSnap.exists()) return;
      const patientSnap = patientRef ? await tx.get(patientRef) : null;
      const invData = invSnap.data() as Omit<FullInvoiceRecord, 'id'>;

      tx.update(invRef, {
        status: 'cancelled',
        isDeleted: true,
        updatedAt: serverTimestamp(),
      });

      const invDue = Number(invData.duePaisa) || 0;
      if (patientRef && patientSnap?.exists() && invDue > 0) {
        const prevDue = Math.max(0, Number(patientSnap.data().totalDuePaisa) || 0);
        tx.update(patientRef, {
          totalDuePaisa: Math.max(0, prevDue - invDue),
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(doc(db, 'auditLogs', makeBillingDocId('aud_can')), {
        action: 'bill_cancel',
        actorUid: user.uid,
        actorEmail,
        actorRole: params.actorRole,
        targetId: invData.invoiceNumber,
        details: `Cancelled invoice ${invData.invoiceNumber}`.slice(0, 500),
        clientTimestampIso: nowIso,
        createdAt: serverTimestamp(),
      });
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.UPDATE,
      `invoices/${params.invoice.id}`
    );
  }
}
