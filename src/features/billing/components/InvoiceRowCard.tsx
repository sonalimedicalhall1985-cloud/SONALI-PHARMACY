import React from 'react';
import { Printer, RotateCcw, Trash2, Wallet } from 'lucide-react';
import type { AppLanguage } from '../../../types';
import { formatDateDDMMYYYY, formatTime12Hour, getTodayIsoDate } from '../../../utils/formatters';
import { tBill } from '../i18n';
import type { FullInvoiceRecord } from '../types';
import { formatPaisaCurrency, formatPhoneWith880 } from '../utils/billingFormatters';

interface InvoiceRowCardProps {
  language: AppLanguage;
  invoice: FullInvoiceRecord;
  isAdmin: boolean;
  onReprint: (inv: FullInvoiceRecord) => void;
  onCollectDue: (inv: FullInvoiceRecord) => void;
  onReturn: (inv: FullInvoiceRecord) => void;
  onRequestCancel: (inv: FullInvoiceRecord) => void;
}

export const InvoiceRowCard: React.FC<InvoiceRowCardProps> = ({
  language,
  invoice,
  isAdmin,
  onReprint,
  onCollectDue,
  onReturn,
  onRequestCancel,
}) => {
  const hasReturnable = invoice.items.some((i) => i.qty - i.returnedQty > 0);
  const isFutureDue = Boolean(
    invoice.visitDate && invoice.visitDate > getTodayIsoDate() && invoice.duePaisa > 0
  );
  const statusTone =
    invoice.status === 'paid'
      ? 'text-app-success bg-app-success-soft'
      : invoice.status === 'due' || invoice.status === 'partial'
      ? 'text-app-danger bg-app-danger-soft'
      : 'text-app-warning bg-app-warning-soft';

  return (
    <div className="app-card p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div className="space-y-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold font-mono text-app-text">
            {invoice.invoiceNumber}
          </span>
          <span className={`px-2 py-0.5 rounded-[8px] text-xs font-semibold ${statusTone}`}>
            {tBill(language, `status_${invoice.status}` as const)}
          </span>
          {invoice.isAdvancePayment && (
            <span className="px-2 py-0.5 rounded-[8px] text-xs font-bold text-app-warning bg-app-warning-soft">
              {tBill(language, 'advanceBadge')}
            </span>
          )}
          <span className="text-xs text-app-muted font-mono">
            {formatDateDDMMYYYY(invoice.createdDate, language)} ·{' '}
            {formatTime12Hour(invoice.createdAtIso, language)}
          </span>
        </div>
        <p className="text-xs text-app-muted truncate">
          <strong className="text-app-text">{invoice.customerName}</strong> ({invoice.patientCode})
          {invoice.customerPhone ? ` · ${formatPhoneWith880(invoice.customerPhone)}` : ''}
          {invoice.visitDate
            ? ` · ${tBill(language, 'visitDateLabel')}: ${formatDateDDMMYYYY(invoice.visitDate, language)}`
            : ''}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 justify-between lg:justify-end">
        <div className="text-left lg:text-right mr-2">
          <p className="text-sm font-bold font-mono tabular-nums text-app-text">
            {formatPaisaCurrency(invoice.grandTotalPaisa, language)}
          </p>
          {invoice.duePaisa > 0 && (
            <p className="text-xs font-mono font-bold text-app-danger">
              {isFutureDue && invoice.visitDate
                ? `${tBill(language, 'paymentDueOnPrefix')} ${formatDateDDMMYYYY(invoice.visitDate, language)} (${formatPaisaCurrency(invoice.duePaisa, language)})`
                : `${tBill(language, 'dueTotalLabel')}: ${formatPaisaCurrency(invoice.duePaisa, language)}`}
            </p>
          )}
        </div>

        {invoice.duePaisa > 0 && invoice.status !== 'cancelled' && (
          <button
            type="button"
            onClick={() => onCollectDue(invoice)}
            className="min-h-11 px-3 rounded-[10px] bg-app-accent text-app-on-accent text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>{tBill(language, 'collectDueBtn')}</span>
          </button>
        )}

        {hasReturnable && invoice.status !== 'cancelled' && (
          <button
            type="button"
            onClick={() => onReturn(invoice)}
            className="min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg hover:bg-app-subtle text-xs font-semibold text-app-text inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5 text-app-warning" />
            <span>{tBill(language, 'returnItemsBtn')}</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => onReprint(invoice)}
          className="min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg hover:bg-app-subtle text-xs font-semibold text-app-text inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5 text-app-accent" />
          <span>{tBill(language, 'reprintBtn')}</span>
        </button>

        {isAdmin && invoice.status !== 'cancelled' && (
          <button
            type="button"
            onClick={() => onRequestCancel(invoice)}
            aria-label={tBill(language, 'cancelInvoiceBtn')}
            className="min-h-11 min-w-11 rounded-[10px] border border-app-border text-app-danger hover:bg-app-danger-soft flex items-center justify-center cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
