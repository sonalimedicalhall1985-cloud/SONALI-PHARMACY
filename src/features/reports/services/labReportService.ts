import {
  auth,
  db,
  doc,
  handleFirestoreError,
  OperationType,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
} from '../../../firebase';
import type { LabReportRecord, LabReportStatus, UserRole } from '../../../types';
import { normalizeEmail } from '../../../utils/roles';
import type { LabKitRecord, TestKitLink } from '../../kits/types';
import { planTestKitDeductions } from '../../kits/utils/kitAlertMath';

function makeRepId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function startTestProcessingTransaction(params: {
  report: LabReportRecord;
  actorRole: UserRole;
}): Promise<{ warnings: string[] }> {
  const user = auth.currentUser;
  const actorEmail = normalizeEmail(user?.email);
  if (!user || !actorEmail) throw new Error('Authentication required');

  const { report, actorRole } = params;
  const nowIso = new Date().toISOString();
  const reportRef = doc(db, 'labReports', report.id);

  try {
    return await runTransaction(db, async (tx) => {
      const reportSnap = await tx.get(reportRef);
      if (!reportSnap.exists()) throw new Error('Lab report not found');

      const existingData = reportSnap.data() as Omit<LabReportRecord, 'id'>;
      const alreadyDeducted = Boolean(existingData.kitsDeducted);
      const testItemId = existingData.testItemId || report.testItemId;

      let links: TestKitLink[] = [];
      if (!alreadyDeducted && testItemId) {
        const itemSnap = await tx.get(doc(db, 'catalogItems', testItemId));
        if (itemSnap.exists()) {
          const rawLinks = itemSnap.data().linkedKits;
          if (Array.isArray(rawLinks)) {
            links = rawLinks as TestKitLink[];
          }
        }
      }

      const uniqueKitIds = Array.from(new Set(links.map((l) => l.kitId).filter(Boolean)));
      const kitSnaps = await Promise.all(uniqueKitIds.map((id) => tx.get(doc(db, 'labKits', id))));

      const kitsById = new Map<string, LabKitRecord>();
      kitSnaps.forEach((snap) => {
        if (snap.exists()) {
          kitsById.set(snap.id, {
            id: snap.id,
            ...(snap.data() as Omit<LabKitRecord, 'id'>),
          });
        }
      });

      const plan = alreadyDeducted ? [] : planTestKitDeductions(kitsById, links);
      const warnings = plan
        .filter((p) => p.hitEmptyWarning || p.hitLowStock)
        .map((p) => {
          const shortText = p.shortfallQty > 0 ? ` (-${p.shortfallQty})` : '';
          return `${p.kitName}: ${p.afterStock} ${p.unit}${shortText}`.slice(0, 160);
        })
        .slice(0, 20);

      for (const p of plan) {
        tx.update(doc(db, 'labKits', p.kitId), {
          stock: p.afterStock,
          updatedAt: serverTimestamp(),
        });

        tx.set(doc(db, 'kitMovements', makeRepId('kmov')), {
          kitId: p.kitId,
          kitName: p.kitName.slice(0, 120),
          type: 'test_deduct',
          qtyChange: -p.deductedQty,
          stockAfter: p.afterStock,
          shortfallQty: p.shortfallQty,
          refReportId: report.id,
          note: `${report.testName}${report.invoiceNumber ? ` (${report.invoiceNumber})` : ''}`.slice(0, 200),
          actorEmail,
          actorRole,
          createdAtIso: nowIso,
          createdAt: serverTimestamp(),
        });
      }

      tx.update(reportRef, {
        status: 'processing',
        kitsDeducted: true,
        deductionWarnings: warnings,
        updatedAt: serverTimestamp(),
      });

      const summary =
        plan.length > 0
          ? plan.map((p) => `${p.kitName} -${p.deductedQty}${p.shortfallQty > 0 ? ` (short ${p.shortfallQty})` : ''}`).join(', ')
          : 'Started processing (no linked kits)';

      tx.set(doc(db, 'auditLogs', makeRepId('aud_proc')), {
        action: plan.length > 0 ? 'kit_test_deduct' : 'report_status',
        actorUid: user.uid,
        actorEmail,
        actorRole,
        targetId: report.id,
        details: `${report.testName}: ${summary}`.slice(0, 500),
        clientTimestampIso: nowIso,
        createdAt: serverTimestamp(),
      });

      return { warnings };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `labReports/${report.id}`);
  }
}

export async function updateLabReportStatus(params: {
  report: LabReportRecord;
  nextStatus: LabReportStatus;
  resultSummary?: string;
  actorRole: UserRole;
}): Promise<void> {
  const user = auth.currentUser;
  const actorEmail = normalizeEmail(user?.email);
  if (!user || !actorEmail) throw new Error('Authentication required');

  const { report, nextStatus, resultSummary, actorRole } = params;
  const nowIso = new Date().toISOString();
  const isUnlock = report.status === 'approved' && nextStatus !== 'approved';
  const updates: Record<string, unknown> = {
    status: nextStatus,
    updatedAt: serverTimestamp(),
  };
  if (resultSummary !== undefined) {
    updates.resultSummary = resultSummary.trim().slice(0, 400);
  }

  try {
    await updateDoc(doc(db, 'labReports', report.id), updates);
    await setDoc(doc(db, 'auditLogs', makeRepId('aud_rep')), {
      action: isUnlock ? 'report_unlock' : 'report_status',
      actorUid: user.uid,
      actorEmail,
      actorRole,
      targetId: report.id,
      details: `${report.testName}: ${report.status} -> ${nextStatus}`.slice(0, 500),
      clientTimestampIso: nowIso,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `labReports/${report.id}`);
  }
}
