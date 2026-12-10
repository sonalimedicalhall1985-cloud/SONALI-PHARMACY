import {
  auth,
  db,
  doc,
  setDoc,
  updateDoc,
  collection,
  query,
  where,
  limit,
  onSnapshot,
  serverTimestamp,
  OperationType,
  handleFirestoreError,
  buildFirestoreErrorInfo,
} from '../firebase';
import type { CenterSettings, DoctorRecord, UserRole, WeeklySchedule } from '../types';
import { getDoctorFees } from '../utils/doctorSchedule';
import { normalizeEmail } from '../utils/roles';
import { makeDocId, writeAuditLog } from './firestoreHelpers';

export const DEFAULT_CENTER_SETTINGS: CenterSettings = {
  centerName: 'SONALI Diagnostic Center',
  address: 'নিয়ামতি বন্দর, বাকেরগঞ্জ, বাংলাদেশ',
  helplinePhone: '',
  lowStockThreshold: 10,
};

export function subscribeCenterSettings(
  onData: (settings: CenterSettings) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'settings/centerConfig';
  return onSnapshot(
    doc(db, 'settings', 'centerConfig'),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as Partial<CenterSettings>;
        onData({
          centerName: data.centerName || DEFAULT_CENTER_SETTINGS.centerName,
          address: data.address || DEFAULT_CENTER_SETTINGS.address,
          helplinePhone: data.helplinePhone ?? '',
          lowStockThreshold:
            typeof data.lowStockThreshold === 'number'
              ? data.lowStockThreshold
              : DEFAULT_CENTER_SETTINGS.lowStockThreshold,
          updatedBy: data.updatedBy,
          updatedAt: data.updatedAt,
        });
      } else {
        onData(DEFAULT_CENTER_SETTINGS);
      }
    },
    (error) => {
      const info = buildFirestoreErrorInfo(error, OperationType.GET, path);
      console.error('Firestore Error: ', JSON.stringify(info));
      if (onError) onError(new Error(JSON.stringify(info)));
    }
  );
}

export async function saveCenterSettings(params: {
  helplinePhone: string;
  lowStockThreshold: number;
  actorRole: UserRole;
}): Promise<void> {
  const email = normalizeEmail(auth.currentUser?.email);
  if (!email) return;

  const path = 'settings/centerConfig';
  try {
    await setDoc(doc(db, 'settings', 'centerConfig'), {
      centerName: DEFAULT_CENTER_SETTINGS.centerName,
      address: DEFAULT_CENTER_SETTINGS.address,
      helplinePhone: params.helplinePhone.trim().slice(0, 30),
      lowStockThreshold: Math.max(0, Math.min(10000, Math.round(params.lowStockThreshold))),
      updatedBy: email,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      action: 'settings_update',
      actorRole: params.actorRole,
      targetId: 'centerConfig',
      details: `Helpline: ${params.helplinePhone || '-'}, Low stock threshold: ${params.lowStockThreshold}`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeDoctors(
  enabled: boolean,
  onData: (doctors: DoctorRecord[]) => void
): () => void {
  if (!enabled) {
    onData([]);
    return () => {};
  }
  const path = 'doctors';
  const q = query(collection(db, 'doctors'), where('isDeleted', '==', false), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      const items: DoctorRecord[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<DoctorRecord, 'id'>),
      }));
      items.sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (error) => {
      console.error(
        'Doctors Listener Error:',
        JSON.stringify(buildFirestoreErrorInfo(error, OperationType.LIST, path))
      );
    }
  );
}

export async function saveDoctorRecord(params: {
  existingDoctor?: DoctorRecord | null;
  name: string;
  bmdcNumber: string;
  speciality: string;
  newPatientFee: number;
  oldPatientFee: number;
  chamberTime: string;
  chamberRoom: string;
  weeklySchedule: WeeklySchedule;
  holidays: string[];
  feeChangeReason?: string;
  actorRole: UserRole;
}): Promise<string> {
  const doctorId = params.existingDoctor ? params.existingDoctor.id : makeDocId('doc');
  const path = `doctors/${doctorId}`;
  const cleanNewFee = Math.max(0, Math.round(params.newPatientFee));
  const cleanOldFee = Math.max(0, Math.round(params.oldPatientFee));
  const cleanChamberTime = params.chamberTime.trim().slice(0, 80);

  try {
    if (params.existingDoctor) {
      const prevFees = getDoctorFees(params.existingDoctor);
      await updateDoc(doc(db, 'doctors', doctorId), {
        name: params.name.trim().slice(0, 120),
        bmdcNumber: params.bmdcNumber.trim().slice(0, 40),
        speciality: params.speciality.trim().slice(0, 120),
        fee: cleanNewFee,
        newPatientFee: cleanNewFee,
        oldPatientFee: cleanOldFee,
        chamberTime: cleanChamberTime,
        chamberRoom: params.chamberRoom.trim().slice(0, 40),
        weeklySchedule: params.weeklySchedule,
        holidays: params.holidays.slice(0, 60),
        updatedAt: serverTimestamp(),
      });

      if (prevFees.newFee !== cleanNewFee || prevFees.oldFee !== cleanOldFee) {
        await writeAuditLog({
          action: 'fee_change',
          actorRole: params.actorRole,
          targetId: doctorId,
          details: `${params.name.trim()}: New ${prevFees.newFee}->${cleanNewFee}, Old ${prevFees.oldFee}->${cleanOldFee} (${(params.feeChangeReason ?? '').trim()})`,
        });
      }
    } else {
      await setDoc(doc(db, 'doctors', doctorId), {
        name: params.name.trim().slice(0, 120),
        bmdcNumber: params.bmdcNumber.trim().slice(0, 40),
        speciality: params.speciality.trim().slice(0, 120),
        fee: cleanNewFee,
        newPatientFee: cleanNewFee,
        oldPatientFee: cleanOldFee,
        chamberTime: cleanChamberTime,
        chamberRoom: params.chamberRoom.trim().slice(0, 40),
        weeklySchedule: params.weeklySchedule,
        holidays: params.holidays.slice(0, 60),
        isDeleted: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return doctorId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function softDeleteDoctor(params: {
  doctor: DoctorRecord;
  actorRole: UserRole;
}): Promise<void> {
  const path = `doctors/${params.doctor.id}`;
  try {
    await updateDoc(doc(db, 'doctors', params.doctor.id), {
      isDeleted: true,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      action: 'soft_delete',
      actorRole: params.actorRole,
      targetId: params.doctor.id,
      details: `Doctor removed: ${params.doctor.name} (${params.doctor.chamberRoom})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
