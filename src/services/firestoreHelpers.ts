import {
  auth,
  db,
  doc,
  setDoc,
  serverTimestamp,
  OperationType,
  buildFirestoreErrorInfo,
} from '../firebase';
import type { AuditActionType, UserRole } from '../types';
import { normalizeEmail } from '../utils/roles';

export function makeAuditDocId(action: AuditActionType): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${Date.now()}_${action}_${rand}`;
}

export function makeDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function writeAuditLog(params: {
  action: AuditActionType;
  actorRole: UserRole;
  targetId: string;
  details: string;
}): Promise<void> {
  const user = auth.currentUser;
  const email = normalizeEmail(user?.email);
  if (!user || !email) return;

  const logId = makeAuditDocId(params.action);
  const path = `auditLogs/${logId}`;
  try {
    await setDoc(doc(db, 'auditLogs', logId), {
      action: params.action,
      actorUid: user.uid,
      actorEmail: email,
      actorRole: params.actorRole,
      targetId: params.targetId.slice(0, 160),
      details: params.details.slice(0, 500),
      clientTimestampIso: new Date().toISOString(),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.error(
      'Audit Log Error: ',
      JSON.stringify(buildFirestoreErrorInfo(error, OperationType.CREATE, path))
    );
  }
}
