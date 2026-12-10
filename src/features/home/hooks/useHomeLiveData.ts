import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  buildFirestoreErrorInfo,
  collection,
  db,
  limit,
  onSnapshot,
  OperationType,
  query,
  where,
} from '../../../firebase';
import type {
  AppLanguage,
  AppointmentRecord,
  AuditLogEntry,
  CenterSettings,
  LabReportRecord,
  PatientRecord,
  StaffAccessRecord,
} from '../../../types';
import type {
  CatalogItemRecord,
  FullInvoiceRecord,
  StockBatchRecord,
} from '../../billing/types';
import type { HomeDashboardData } from '../types';
import { computeHomeDerivedMetrics } from '../utils/computeHomeMetrics';

export function useHomeLiveData(params: {
  language: AppLanguage;
  patients: ReadonlyArray<PatientRecord>;
  appointments: ReadonlyArray<AppointmentRecord>;
  labReports: ReadonlyArray<LabReportRecord>;
  staffList: ReadonlyArray<StaffAccessRecord>;
  auditLogs: ReadonlyArray<AuditLogEntry>;
  settings: CenterSettings;
}): HomeDashboardData {
  const [invoices, setInvoices] = useState<FullInvoiceRecord[]>([]);
  const [catalogItems, setCatalogItems] = useState<CatalogItemRecord[]>([]);
  const [batches, setBatches] = useState<StockBatchRecord[]>([]);
  const [invLoaded, setInvLoaded] = useState(false);
  const [catLoaded, setCatLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const [retryToken, setRetryToken] = useState(0);

  const retry = useCallback(() => {
    setHasError(false);
    setInvLoaded(false);
    setCatLoaded(false);
    setRetryToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const invQ = query(
      collection(db, 'invoices'),
      where('isDeleted', '==', false),
      limit(250)
    );
    const catQ = query(
      collection(db, 'catalogItems'),
      where('isDeleted', '==', false),
      limit(300)
    );
    const batQ = query(
      collection(db, 'stockBatches'),
      where('isDeleted', '==', false),
      limit(500)
    );

    const unsubInv = onSnapshot(
      invQ,
      (snap) => {
        const rows: FullInvoiceRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<FullInvoiceRecord, 'id'>),
        }));
        rows.sort((a, b) =>
          (b.createdAtIso || '').localeCompare(a.createdAtIso || '')
        );
        setInvoices(rows);
        setInvLoaded(true);
      },
      (err) => {
        console.error(
          'Home Invoices Listener Error:',
          JSON.stringify(buildFirestoreErrorInfo(err, OperationType.LIST, 'invoices'))
        );
        setHasError(true);
        setInvLoaded(true);
      }
    );

    const unsubCat = onSnapshot(
      catQ,
      (snap) => {
        const rows: CatalogItemRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<CatalogItemRecord, 'id'>),
        }));
        rows.sort((a, b) => a.name.localeCompare(b.name));
        setCatalogItems(rows);
        setCatLoaded(true);
      },
      (err) => {
        console.error(
          'Home Catalog Listener Error:',
          JSON.stringify(buildFirestoreErrorInfo(err, OperationType.LIST, 'catalogItems'))
        );
        setHasError(true);
        setCatLoaded(true);
      }
    );

    const unsubBat = onSnapshot(
      batQ,
      (snap) => {
        const rows: StockBatchRecord[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<StockBatchRecord, 'id'>),
        }));
        rows.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate));
        setBatches(rows);
      },
      (err) => {
        console.error(
          'Home Batches Listener Error:',
          JSON.stringify(buildFirestoreErrorInfo(err, OperationType.LIST, 'stockBatches'))
        );
      }
    );

    return () => {
      unsubInv();
      unsubCat();
      unsubBat();
    };
  }, [retryToken]);

  const derived = useMemo(
    () =>
      computeHomeDerivedMetrics({
        language: params.language,
        invoices,
        catalogItems,
        batches,
        patients: params.patients,
        appointments: params.appointments,
        labReports: params.labReports,
        staffList: params.staffList,
        auditLogs: params.auditLogs,
        settings: params.settings,
      }),
    [
      params.language,
      invoices,
      catalogItems,
      batches,
      params.patients,
      params.appointments,
      params.labReports,
      params.staffList,
      params.auditLogs,
      params.settings,
    ]
  );

  return {
    ...derived,
    isHydrating: !invLoaded || !catLoaded,
    hasError: hasError && invoices.length === 0 && catalogItems.length === 0,
    retry,
  };
}
