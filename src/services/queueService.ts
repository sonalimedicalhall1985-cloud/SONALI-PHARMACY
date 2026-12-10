import {
  db,
  doc,
  updateDoc,
  serverTimestamp,
  OperationType,
  handleFirestoreError,
} from '../firebase';
import type { AppointmentRecord, AppointmentStatus, UserRole } from '../types';
import { writeAuditLog } from './firestoreHelpers';

export async function toggleAppointmentCheckedIn(params: {
  appointment: AppointmentRecord;
  checkedIn: boolean;
}): Promise<void> {
  const path = `appointments/${params.appointment.id}`;
  const nextStatus: AppointmentStatus =
    params.appointment.status === 'called' ||
    params.appointment.status === 'done' ||
    params.appointment.status === 'skipped'
      ? params.appointment.status
      : params.checkedIn
      ? 'checked_in'
      : 'booked';

  try {
    await updateDoc(doc(db, 'appointments', params.appointment.id), {
      checkedIn: params.checkedIn,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateAppointmentQueueStatus(params: {
  appointment: AppointmentRecord;
  status: AppointmentStatus;
}): Promise<void> {
  const path = `appointments/${params.appointment.id}`;
  try {
    const payload: Record<string, unknown> = {
      status: params.status,
      updatedAt: serverTimestamp(),
    };
    if (params.status === 'called') {
      payload.calledAtIso = new Date().toISOString();
    }
    await updateDoc(doc(db, 'appointments', params.appointment.id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function softDeleteAppointment(params: {
  appointment: AppointmentRecord;
  actorRole: UserRole;
}): Promise<void> {
  const path = `appointments/${params.appointment.id}`;
  try {
    await updateDoc(doc(db, 'appointments', params.appointment.id), {
      status: 'cancelled',
      isDeleted: true,
      updatedAt: serverTimestamp(),
    });
    await writeAuditLog({
      action: 'soft_delete',
      actorRole: params.actorRole,
      targetId: `${params.appointment.patientCode}_S${params.appointment.serialNumber}`,
      details: `Appointment removed: ${params.appointment.patientName} (${params.appointment.appointmentDate})`,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
