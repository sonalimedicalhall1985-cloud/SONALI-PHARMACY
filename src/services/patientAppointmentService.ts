import {
  db,
  doc,
  updateDoc,
  runTransaction,
  serverTimestamp,
  OperationType,
  handleFirestoreError,
} from '../firebase';
import type {
  AppointmentRecord,
  DoctorRecord,
  GenderOption,
  PatientRecord,
  PatientVisitType,
  UserRole,
} from '../types';
import { getDoctorFees } from '../utils/doctorSchedule';
import { makeDocId, writeAuditLog } from './firestoreHelpers';

export async function registerPatientAndBookSerial(params: {
  existingPatient: PatientRecord | null;
  phone: string;
  name: string;
  age: number;
  gender: GenderOption;
  address: string;
  symptoms: string;
  notes: string;
  doctor: DoctorRecord;
  appointmentDate: string;
  consultationFee?: number;
  patientVisitType?: PatientVisitType;
  detectedVisitType?: PatientVisitType;
  actorRole?: UserRole;
}): Promise<{ patient: PatientRecord; appointment: AppointmentRecord }> {
  const nowIso = new Date().toISOString();
  const appointmentId = makeDocId('appt');
  const patientCounterRef = doc(db, 'counters', 'patientSerial');
  const serialCounterRef = doc(db, 'counters', `serial_${params.doctor.id}_${params.appointmentDate}`);
  const { newFee, oldFee } = getDoctorFees(params.doctor);
  const resolvedVisitType: PatientVisitType = params.patientVisitType ?? 'new';
  const resolvedDetectedType: PatientVisitType = params.detectedVisitType ?? resolvedVisitType;
  const resolvedFee = Math.max(
    0,
    Math.round(
      typeof params.consultationFee === 'number'
        ? params.consultationFee
        : resolvedVisitType === 'old'
        ? oldFee
        : newFee
    )
  );
  const chamberTime = (params.doctor.chamberTime ?? '').trim().slice(0, 80);

  try {
    const result = await runTransaction(db, async (tx) => {
      const patientCounterSnap = params.existingPatient ? null : await tx.get(patientCounterRef);
      const serialCounterSnap = await tx.get(serialCounterRef);

      let patientCode: string;
      let patientId: string;
      if (params.existingPatient) {
        patientId = params.existingPatient.id;
        patientCode = params.existingPatient.patientCode;
      } else {
        const nextNum = patientCounterSnap?.exists()
          ? Number(patientCounterSnap.data().nextSequence) || 1001
          : 1001;
        patientCode = `SDC-${nextNum}`;
        patientId = makeDocId('pat');
        if (patientCounterSnap?.exists()) {
          tx.update(patientCounterRef, { nextSequence: nextNum + 1, updatedAt: serverTimestamp() });
        } else {
          tx.set(patientCounterRef, { nextSequence: 1002, prefix: 'SDC', updatedAt: serverTimestamp() });
        }
        tx.set(doc(db, 'patients', patientId), {
          patientCode,
          name: params.name.trim().slice(0, 120),
          phone: params.phone.trim(),
          age: Math.max(0, Math.min(150, Math.round(params.age))),
          gender: params.gender,
          address: params.address.trim().slice(0, 240),
          symptoms: params.symptoms.trim().slice(0, 400),
          notes: params.notes.trim().slice(0, 400),
          isDeleted: false,
          createdAtIso: nowIso,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const assignedSerial = serialCounterSnap.exists()
        ? Number(serialCounterSnap.data().nextSequence) || 1
        : 1;
      if (serialCounterSnap.exists()) {
        tx.update(serialCounterRef, { nextSequence: assignedSerial + 1, updatedAt: serverTimestamp() });
      } else {
        tx.set(serialCounterRef, { nextSequence: 2, prefix: 'SERIAL', updatedAt: serverTimestamp() });
      }

      const patientName = params.existingPatient ? params.existingPatient.name : params.name.trim().slice(0, 120);
      const patientPhone = params.existingPatient ? params.existingPatient.phone : params.phone.trim();

      tx.set(doc(db, 'appointments', appointmentId), {
        patientId, patientCode, patientName, patientPhone,
        doctorId: params.doctor.id, doctorName: params.doctor.name,
        doctorSpeciality: params.doctor.speciality, chamberRoom: params.doctor.chamberRoom,
        chamberTime, consultationFee: resolvedFee,
        patientVisitType: resolvedVisitType, detectedVisitType: resolvedDetectedType,
        appointmentDate: params.appointmentDate, serialNumber: assignedSerial,
        checkedIn: false, status: 'booked', createdAtIso: nowIso, isDeleted: false,
        createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
      });

      const savedPatient: PatientRecord = params.existingPatient ?? {
        id: patientId, patientCode, name: patientName, phone: patientPhone,
        age: Math.max(0, Math.min(150, Math.round(params.age))),
        gender: params.gender,
        address: params.address.trim().slice(0, 240),
        symptoms: params.symptoms.trim().slice(0, 400),
        notes: params.notes.trim().slice(0, 400),
        isDeleted: false, createdAtIso: nowIso,
      };
      const savedAppointment: AppointmentRecord = {
        id: appointmentId, patientId, patientCode, patientName, patientPhone,
        doctorId: params.doctor.id, doctorName: params.doctor.name,
        doctorSpeciality: params.doctor.speciality, chamberRoom: params.doctor.chamberRoom,
        chamberTime, consultationFee: resolvedFee,
        patientVisitType: resolvedVisitType, detectedVisitType: resolvedDetectedType,
        appointmentDate: params.appointmentDate, serialNumber: assignedSerial,
        checkedIn: false, status: 'booked', createdAtIso: nowIso, isDeleted: false,
      };
      return { patient: savedPatient, appointment: savedAppointment };
    });

    if (params.actorRole && resolvedVisitType !== resolvedDetectedType) {
      await writeAuditLog({
        action: 'visit_type_override',
        actorRole: params.actorRole,
        targetId: `${result.patient.patientCode}_S${result.appointment.serialNumber}`,
        details: `${params.doctor.name}: auto ${resolvedDetectedType} -> manual ${resolvedVisitType} (fee ${resolvedFee})`,
      });
    }
    return result;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `appointments/${appointmentId}`);
  }
}

export async function updatePatientProfile(params: {
  patient: PatientRecord;
  name: string;
  phone: string;
  age: number;
  gender: GenderOption;
  address: string;
  symptoms: string;
  notes: string;
  actorRole: UserRole;
}): Promise<void> {
  const path = `patients/${params.patient.id}`;
  try {
    await updateDoc(doc(db, 'patients', params.patient.id), {
      name: params.name.trim().slice(0, 120),
      phone: params.phone.trim(),
      age: Math.max(0, Math.min(150, Math.round(params.age))),
      gender: params.gender,
      address: params.address.trim().slice(0, 240),
      symptoms: params.symptoms.trim().slice(0, 400),
      notes: params.notes.trim().slice(0, 400),
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      action: 'patient_edit',
      actorRole: params.actorRole,
      targetId: params.patient.patientCode,
      details: `Updated ${params.name.trim()} (${params.phone.trim()})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function softDeletePatient(params: {
  patient: PatientRecord;
  actorRole: UserRole;
}): Promise<void> {
  const path = `patients/${params.patient.id}`;
  try {
    await updateDoc(doc(db, 'patients', params.patient.id), {
      isDeleted: true,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      action: 'soft_delete',
      actorRole: params.actorRole,
      targetId: params.patient.patientCode,
      details: `Patient removed: ${params.patient.name} (${params.patient.phone})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
