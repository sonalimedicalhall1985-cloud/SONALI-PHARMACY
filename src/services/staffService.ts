import {
  auth,
  db,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  query,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  OperationType,
  handleFirestoreError,
  buildFirestoreErrorInfo,
} from '../firebase';
import type { AuditLogEntry, StaffAccessRecord, ThemeId, UserRole } from '../types';
import { BOOTSTRAPPED_OWNER_EMAIL, normalizeEmail } from '../utils/roles';
import { writeAuditLog } from './firestoreHelpers';

export async function resolveUserStaffAccess(
  emailInput: string | null | undefined,
  uid: string,
  displayName: string | null | undefined
): Promise<StaffAccessRecord | null> {
  const email = normalizeEmail(emailInput);
  if (!email) return null;

  const path = `staffAccess/${email}`;
  try {
    const ref = doc(db, 'staffAccess', email);
    const snap = await getDoc(ref);

    if (snap.exists()) {
      const data = snap.data() as Omit<StaffAccessRecord, 'id'>;
      const record: StaffAccessRecord = { id: snap.id, ...data };
      if (record.active && record.uid !== uid) {
        try {
          await updateDoc(ref, {
            uid,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          console.error(
            'Staff UID Link Error:',
            JSON.stringify(buildFirestoreErrorInfo(err, OperationType.UPDATE, path))
          );
        }
      }
      return record;
    }

    if (email === BOOTSTRAPPED_OWNER_EMAIL) {
      const cleanName = (displayName ?? '').trim() || 'Center Owner';
      await setDoc(ref, {
        email,
        name: cleanName.slice(0, 120),
        role: 'owner',
        active: true,
        uid,
        assignedBy: email,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return {
        id: email,
        email,
        name: cleanName,
        role: 'owner',
        active: true,
        uid,
        assignedBy: email,
      };
    }

    return null;
  } catch (error) {
    if (email === BOOTSTRAPPED_OWNER_EMAIL) {
      return {
        id: email,
        email,
        name: (displayName ?? '').trim() || 'Center Owner',
        role: 'owner',
        active: true,
        uid,
        assignedBy: email,
      };
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveUserThemePreference(themeId: ThemeId): Promise<void> {
  const user = auth.currentUser;
  const email = normalizeEmail(user?.email);
  if (!user || !email) return;

  const path = `staffAccess/${email}`;
  try {
    await updateDoc(doc(db, 'staffAccess', email), {
      preferredTheme: themeId,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    console.error(
      'Theme Preference Sync Error:',
      JSON.stringify(buildFirestoreErrorInfo(error, OperationType.UPDATE, path))
    );
  }
}

export function subscribeStaffDirectory(
  enabled: boolean,
  onData: (staff: StaffAccessRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!enabled) {
    onData([]);
    return () => {};
  }
  const path = 'staffAccess';
  const q = query(collection(db, 'staffAccess'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const rows: StaffAccessRecord[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<StaffAccessRecord, 'id'>),
      }));
      rows.sort((a, b) => a.email.localeCompare(b.email));
      onData(rows);
    },
    (error) => {
      const info = buildFirestoreErrorInfo(error, OperationType.LIST, path);
      console.error('Firestore Error: ', JSON.stringify(info));
      if (onError) onError(new Error(JSON.stringify(info)));
    }
  );
}

export async function upsertStaffMember(params: {
  email: string;
  name: string;
  role: UserRole;
  active: boolean;
  actorRole: UserRole;
}): Promise<void> {
  const normalized = normalizeEmail(params.email);
  const actorEmail = normalizeEmail(auth.currentUser?.email);
  if (!normalized || !actorEmail) return;

  const path = `staffAccess/${normalized}`;
  const ref = doc(db, 'staffAccess', normalized);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, {
        name: params.name.trim().slice(0, 120),
        role: params.role,
        active: params.active,
        assignedBy: actorEmail,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        email: normalized,
        name: params.name.trim().slice(0, 120),
        role: params.role,
        active: params.active,
        assignedBy: actorEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await writeAuditLog({
      action: 'role_assign',
      actorRole: params.actorRole,
      targetId: normalized,
      details: `${params.name.trim()} -> ${params.role} (${params.active ? 'active' : 'disabled'})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function toggleStaffActiveStatus(params: {
  record: StaffAccessRecord;
  actorRole: UserRole;
}): Promise<void> {
  const actorEmail = normalizeEmail(auth.currentUser?.email);
  if (!actorEmail) return;
  const path = `staffAccess/${params.record.email}`;
  try {
    await updateDoc(doc(db, 'staffAccess', params.record.email), {
      active: !params.record.active,
      assignedBy: actorEmail,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      action: 'role_toggle',
      actorRole: params.actorRole,
      targetId: params.record.email,
      details: `${params.record.email} -> ${!params.record.active ? 'active' : 'disabled'}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeAuditLogs(
  enabled: boolean,
  onData: (logs: AuditLogEntry[]) => void
): () => void {
  if (!enabled) {
    onData([]);
    return () => {};
  }
  const path = 'auditLogs';
  const q = query(collection(db, 'auditLogs'), orderBy('clientTimestampIso', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items: AuditLogEntry[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AuditLogEntry, 'id'>),
      }));
      onData(items);
    },
    (error) => {
      console.error(
        'Audit Log List Error:',
        JSON.stringify(buildFirestoreErrorInfo(error, OperationType.LIST, path))
      );
    }
  );
}
