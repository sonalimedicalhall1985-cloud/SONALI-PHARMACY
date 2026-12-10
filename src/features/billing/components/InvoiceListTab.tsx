import React, { useEffect, useMemo, useState } from 'react';
import { Receipt, RefreshCw, Search } from 'lucide-react';
import type { AppLanguage } from '../../../types';
import { formatDateDDMMYYYY } from '../../../utils/formatters';
import { tBill } from '../i18n';
import type { FullInvoiceRecord, OfflineInvoicePayload, PaymentMethod } from '../types';
import { formatPaisaCurrency } from '../utils/billingFormatters';
import { InvoiceRowCard } from './InvoiceRowCard';

interface InvoiceListTabProps {
  language: AppLanguage;
  invoices: ReadonlyArray<FullInvoiceRecord>;
  offlineQueue: ReadonlyArray<OfflineInvoicePayload>;
  isAdmin: boolean;
  isSyncingOffline: boolean;
  initialStatusFilter?: string;
  onSyncOffline: () => void;
  onReprint: (inv: FullInvoiceRecord) => void;
  onCollectDue: (inv: FullInvoiceRecord) => void;
  onReturn: (inv: FullInvoiceRecord) => void;
  onRequestCancel: (inv: FullInvoiceRecord) => void;
  onGoToPos: () => void;
}

export const InvoiceListTab: React.FC<InvoiceListTabProps> = ({
  language,
  invoices,
  offlineQueue,
  isAdmin,
  isSyncingOffline,
  initialStatusFilter,
  onSyncOffline,
  onReprint,
  onCollectDue,
  onReturn,
  onRequestCancel,
  onGoToPos,
}) => {
  const [search, setSearch] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatusFilter || 'all');
  const [methodFilter, setMethodFilter] = useState('all');

  useEffect(() => {
    if (initialStatusFilter) {
      setStatusFilter(initialStatusFilter);
    }
  }, [initialStatusFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (dateFilter && inv.createdDate !== dateFilter) return false;
      if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
      if (methodFilter !== 'all' && !inv.paymentMethods?.includes(methodFilter as PaymentMethod)) {
        return false;
      }
      if (!q) return true;
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q) ||
        inv.customerPhone.includes(q.replace(/\D/g, '')) ||
        inv.patientCode.toLowerCase().includes(q)
      );
    });
  }, [invoices, search, dateFilter, statusFilter, methodFilter]);

  return (
    <div className="space-y-4">
      {offlineQueue.length > 0 && (
        <div className="app-card p-4 border-app-warning/50 bg-app-warning-soft space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-app-warning">
              {tBill(language, 'pendingSyncBadge')} ({offlineQueue.length})
            </span>
            <button
              type="button"
              disabled={isSyncingOffline}
              onClick={onSyncOffline}
              className="min-h-11 px-3 rounded-[10px] bg-app-card border border-app-border text-xs font-bold text-app-text inline-flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingOffline ? 'animate-spin' : ''}`} />
              <span>{tBill(language, 'syncNowBtn')}</span>
            </button>
          </div>
          {offlineQueue.map((q) => (
            <div
              key={q.idempotencyInvoiceId}
              className="flex justify-between items-center text-xs bg-app-card px-3 py-2 rounded-[10px] border border-app-border"
            >
              <span className="font-semibold text-app-text">
                {q.customer.name} · {formatDateDDMMYYYY(q.queuedAtIso, language)}
              </span>
              <span className="font-mono font-bold text-app-warning">
                {formatPaisaCurrency(q.previewTotals.grandTotalPaisa, language)}
              </span>
            </div>
          ))}
        </div>
      )}

      <div className="app-card p-3.5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        <div className="relative">
          <Search className="w-4 h-4 text-app-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tBill(language, 'searchInvoicePlaceholder')}
            className="w-full min-h-11 pl-9 pr-3 rounded-[10px] border border-app-border bg-app-bg text-xs text-app-text"
          />
        </div>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-xs text-app-text"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-xs font-medium text-app-text"
        >
          <option value="all">{tBill(language, 'filterAllStatus')}</option>
          <option value="paid">{tBill(language, 'status_paid')}</option>
          <option value="partial">{tBill(language, 'status_partial')}</option>
          <option value="due">{tBill(language, 'status_due')}</option>
          <option value="returned">{tBill(language, 'status_returned')}</option>
        </select>
        <select
          value={methodFilter}
          onChange={(e) => setMethodFilter(e.target.value)}
          className="min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-xs font-medium text-app-text"
        >
          <option value="all">{tBill(language, 'filterAllMethods')}</option>
          <option value="cash">{tBill(language, 'method_cash')}</option>
          <option value="bkash">{tBill(language, 'method_bkash')}</option>
          <option value="nagad">{tBill(language, 'method_nagad')}</option>
          <option value="card">{tBill(language, 'method_card')}</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <div className="app-card p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-[14px] bg-app-accent-soft text-app-accent mx-auto flex items-center justify-center">
            <Receipt className="w-6 h-6" />
          </div>
          <p className="text-base font-bold text-app-text">
            {tBill(language, 'invoiceListEmptyTitle')}
          </p>
          <p className="text-xs text-app-muted max-w-md mx-auto">
            {tBill(language, 'invoiceListEmptyDesc')}
          </p>
          <button
            type="button"
            onClick={onGoToPos}
            className="min-h-12 px-5 rounded-[12px] bg-app-accent text-app-on-accent text-sm font-bold cursor-pointer"
          >
            {tBill(language, 'createFirstBillBtn')}
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((inv) => (
            <InvoiceRowCard
              key={inv.id}
              language={language}
              invoice={inv}
              isAdmin={isAdmin}
              onReprint={onReprint}
              onCollectDue={onCollectDue}
              onReturn={onReturn}
              onRequestCancel={onRequestCancel}
            />
          ))}
        </div>
      )}
    </div>
  );
};
