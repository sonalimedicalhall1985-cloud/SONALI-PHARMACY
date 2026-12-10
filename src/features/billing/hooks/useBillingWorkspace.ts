import { useCallback, useEffect, useRef, useState } from 'react';
import { useOnlineStatus } from '../../../hooks/useOnlineStatus';
import type { AppLanguage, UserRole } from '../../../types';
import { tBill } from '../i18n';
import { subscribeCatalogItems, subscribeStockBatches } from '../services/catalogService';
import { softCancelInvoiceTransaction } from '../services/invoiceCancelService';
import { subscribeFullInvoices } from '../services/invoiceListeners';
import {
  commitInvoiceTransaction,
  generateIdempotentInvoiceId,
} from '../services/invoiceService';
import {
  enqueueOfflineInvoice,
  loadOfflineInvoiceQueue,
  removeOfflineInvoice,
} from '../services/localHoldAndQueue';
import type {
  CatalogItemRecord,
  FullInvoiceRecord,
  OfflineInvoicePayload,
  StockBatchRecord,
} from '../types';

export interface BillingNotice {
  text: string;
  tone: 'ok' | 'warn' | 'err';
}

export function useBillingWorkspace(params: {
  language: AppLanguage;
  actualRole: UserRole;
  onInvoiceSaved: (inv: FullInvoiceRecord) => void;
}) {
  const { language, actualRole, onInvoiceSaved } = params;
  const isOnline = useOnlineStatus();

  const [catalogItems, setCatalogItems] = useState<CatalogItemRecord[]>([]);
  const [batches, setBatches] = useState<StockBatchRecord[]>([]);
  const [invoices, setInvoices] = useState<FullInvoiceRecord[]>([]);
  const [isHydrating, setIsHydrating] = useState(true);
  const [offlineQueue, setOfflineQueue] = useState<OfflineInvoicePayload[]>(
    loadOfflineInvoiceQueue
  );
  const [isSyncingOffline, setIsSyncingOffline] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [notice, setNotice] = useState<BillingNotice | null>(null);
  const activeAttemptIdRef = useRef<string | null>(null);

  useEffect(() => {
    const unsubCat = subscribeCatalogItems(true, (rows) => {
      setCatalogItems(rows);
      setIsHydrating(false);
    });
    const unsubBat = subscribeStockBatches(true, setBatches);
    const unsubInv = subscribeFullInvoices(true, setInvoices);
    return () => {
      unsubCat();
      unsubBat();
      unsubInv();
    };
  }, []);

  const syncOfflineQueue = useCallback(async () => {
    const current = loadOfflineInvoiceQueue();
    if (!isOnline || current.length === 0 || isSyncingOffline) return;

    setIsSyncingOffline(true);
    let syncedCount = 0;
    for (const payload of current) {
      try {
        await commitInvoiceTransaction({ payload, actorRole: actualRole });
        setOfflineQueue(removeOfflineInvoice(payload.idempotencyInvoiceId));
        syncedCount += 1;
      } catch {
        break;
      }
    }
    setIsSyncingOffline(false);
    if (syncedCount > 0) {
      setNotice({ text: tBill(language, 'syncCompleteNotice'), tone: 'ok' });
    }
  }, [actualRole, isOnline, isSyncingOffline, language]);

  useEffect(() => {
    if (isOnline && offlineQueue.length > 0) {
      void syncOfflineQueue();
    }
  }, [isOnline, offlineQueue.length, syncOfflineQueue]);

  const saveInvoice = useCallback(
    async (
      buildPayload: (idempotencyId: string) => OfflineInvoicePayload,
      onResetPos: () => void
    ) => {
      if (isSaving) return;
      setIsSaving(true);
      setNotice(null);

      const idempotencyId =
        activeAttemptIdRef.current ?? generateIdempotentInvoiceId();
      activeAttemptIdRef.current = idempotencyId;
      const payload = buildPayload(idempotencyId);

      if (!isOnline) {
        setOfflineQueue(enqueueOfflineInvoice(payload));
        onResetPos();
        activeAttemptIdRef.current = null;
        setNotice({ text: tBill(language, 'invoiceQueuedOfflineToast'), tone: 'warn' });
        setIsSaving(false);
        return;
      }

      try {
        const saved = await commitInvoiceTransaction({ payload, actorRole: actualRole });
        onResetPos();
        activeAttemptIdRef.current = null;
        onInvoiceSaved(saved);
        setNotice({ text: tBill(language, 'invoiceSavedToast'), tone: 'ok' });
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        const lower = msg.toLowerCase();
        if (lower.includes('offline') || lower.includes('unavailable')) {
          setOfflineQueue(enqueueOfflineInvoice(payload));
          onResetPos();
          activeAttemptIdRef.current = null;
          setNotice({ text: tBill(language, 'invoiceQueuedOfflineToast'), tone: 'warn' });
        } else {
          setNotice({ text: msg || 'Error saving invoice', tone: 'err' });
        }
      } finally {
        setIsSaving(false);
      }
    },
    [actualRole, isOnline, isSaving, language, onInvoiceSaved]
  );

  const cancelInvoice = useCallback(
    async (target: FullInvoiceRecord | null, onDone: () => void) => {
      if (!target || isCancelling) return;
      setIsCancelling(true);
      try {
        await softCancelInvoiceTransaction({ invoice: target, actorRole: actualRole });
        onDone();
      } finally {
        setIsCancelling(false);
      }
    },
    [actualRole, isCancelling]
  );

  return {
    catalogItems,
    batches,
    invoices,
    isHydrating,
    offlineQueue,
    isSyncingOffline,
    isSaving,
    isCancelling,
    notice,
    syncOfflineQueue,
    saveInvoice,
    cancelInvoice,
  };
}
