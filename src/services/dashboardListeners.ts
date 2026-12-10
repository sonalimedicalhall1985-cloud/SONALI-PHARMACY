import {
  db,
  collection,
  query,
  where,
  limit,
  onSnapshot,
  OperationType,
  buildFirestoreErrorInfo,
} from '../firebase';
import type {
  AppointmentRecord,
  LabReportRecord,
  PatientRecord,
  UserRole,
} from '../types';
import type { FullInvoiceRecord } from '../features/billing/types';

export function subscribeDashboardCollections(params: {
  role: UserRole;
  enabled: boolean;
  onPatients: (items: PatientRecord[]) => void;
  onAppointments: (items: AppointmentRecord[]) => void;
  onInvoices: (items: FullInvoiceRecord[]) => void;
  onLabReports: (items: LabReportRecord[]) => void;
  onReady: () => void;
}): () => void {
  if (!params.enabled) {
    return () => {};
  }

  const unsubscribers: Array<() => void> = [];
  const pendingFlags = new Set<string>();
  const markLoaded = (key: string) => {
    pendingFlags.delete(key);
    if (pendingFlags.size === 0) params.onReady();
  };

  pendingFlags.add('patients');
  unsubscribers.push(
    onSnapshot(
      query(collection(db, 'patients'), where('isDeleted', '==', false), limit(300)),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<PatientRecord, 'id'>),
        }));
        rows.sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
        params.onPatients(rows);
        markLoaded('patients');
      },
      (error) => {
        console.error(
          'Patients Listener Error:',
          JSON.stringify(buildFirestoreErrorInfo(error, OperationType.LIST, 'patients'))
        );
        markLoaded('patients');
      }
    )
  );

  if (params.role === 'owner' || params.role === 'reception' || params.role === 'doctor') {
    pendingFlags.add('appointments');
    unsubscribers.push(
      onSnapshot(
        query(collection(db, 'appointments'), where('isDeleted', '==', false), limit(300)),
        (snap) => {
          const rows = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<AppointmentRecord, 'id'>),
          }));
          rows.sort((a, b) => a.serialNumber - b.serialNumber);
          params.onAppointments(rows);
          markLoaded('appointments');
        },
        (error) => {
          console.error(
            'Appointments Listener Error:',
            JSON.stringify(buildFirestoreErrorInfo(error, OperationType.LIST, 'appointments'))
          );
          markLoaded('appointments');
        }
      )
    );
  } else {
    params.onAppointments([]);
  }

  if (params.role === 'owner' || params.role === 'reception' || params.role === 'accounts') {
    pendingFlags.add('invoices');
    unsubscribers.push(
      onSnapshot(
        query(collection(db, 'invoices'), where('isDeleted', '==', false), limit(200)),
        (snap) => {
          params.onInvoices(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<FullInvoiceRecord, 'id'>) }))
          );
          markLoaded('invoices');
        },
        (error) => {
          console.error(
            'Invoices Listener Error:',
            JSON.stringify(buildFirestoreErrorInfo(error, OperationType.LIST, 'invoices'))
          );
          markLoaded('invoices');
        }
      )
    );
  } else {
    params.onInvoices([]);
  }

  if (params.role === 'owner' || params.role === 'lab' || params.role === 'doctor' || params.role === 'reception') {
    pendingFlags.add('labReports');
    unsubscribers.push(
      onSnapshot(
        query(collection(db, 'labReports'), where('isDeleted', '==', false), limit(200)),
        (snap) => {
          params.onLabReports(
            snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LabReportRecord, 'id'>) }))
          );
          markLoaded('labReports');
        },
        (error) => {
          console.error(
            'LabReports Listener Error:',
            JSON.stringify(buildFirestoreErrorInfo(error, OperationType.LIST, 'labReports'))
          );
          markLoaded('labReports');
        }
      )
    );
  } else {
    params.onLabReports([]);
  }

  return () => {
    unsubscribers.forEach((u) => u());
  };
}
