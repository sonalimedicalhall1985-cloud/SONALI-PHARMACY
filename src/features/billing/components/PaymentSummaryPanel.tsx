import React from 'react';
import { PauseCircle, Save } from 'lucide-react';
import type { AppLanguage } from '../../../types';
import { formatDateDDMMYYYY } from '../../../utils/formatters';
import { tBill } from '../i18n';
import type { InvoiceSequencePrefs } from '../services/localHoldAndQueue';
import type { BillingCalculationResult, DiscountMode, SplitPaymentRow } from '../types';
import { formatPaisaCurrency } from '../utils/billingFormatters';
import { SplitPaymentsList } from './SplitPaymentsList';

interface PaymentSummaryPanelProps {
  language: AppLanguage;
  totals: BillingCalculationResult;
  invoiceDiscountType: DiscountMode;
  invoiceDiscountInput: string;
  vatPercentInput: string;
  payments: SplitPaymentRow[];
  notes: string;
  seqPrefs: InvoiceSequencePrefs;
  hasStockBlock: boolean;
  cartEmpty: boolean;
  isSaving: boolean;
  futureVisitDate: string | null;
  isPaymentLockedForFuture: boolean;
  isAdvancePayment: boolean;
  onDiscountTypeToggle: () => void;
  onDiscountInputChange: (val: string) => void;
  onVatChange: (val: string) => void;
  onUpdatePayment: (id: string, patch: Partial<SplitPaymentRow>) => void;
  onAddSplitPayment: () => void;
  onRemovePayment: (id: string) => void;
  onNotesChange: (val: string) => void;
  onSeqPrefsChange: (prefs: InvoiceSequencePrefs) => void;
  onHoldBill: () => void;
  onSaveInvoice: () => void;
}

export const PaymentSummaryPanel: React.FC<PaymentSummaryPanelProps> = ({
  language,
  totals,
  invoiceDiscountType,
  invoiceDiscountInput,
  vatPercentInput,
  payments,
  notes,
  seqPrefs,
  hasStockBlock,
  cartEmpty,
  isSaving,
  futureVisitDate,
  isPaymentLockedForFuture,
  isAdvancePayment,
  onDiscountTypeToggle,
  onDiscountInputChange,
  onVatChange,
  onUpdatePayment,
  onAddSplitPayment,
  onRemovePayment,
  onNotesChange,
  onSeqPrefsChange,
  onHoldBill,
  onSaveInvoice,
}) => (
  <div className="app-card p-4 space-y-4">
    <div className="flex items-center justify-between gap-2">
      <div className="flex items-center gap-2">
        <h3 className="text-sm font-bold text-app-text">{tBill(language, 'paymentSectionTitle')}</h3>
        {isAdvancePayment && (
          <span className="px-2 py-0.5 rounded-[8px] bg-app-warning-soft text-app-warning text-xs font-bold">
            {tBill(language, 'advanceBadge')}
          </span>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <input type="text" value={seqPrefs.prefix} maxLength={8} aria-label={tBill(language, 'invoiceConfigPrefixLabel')}
          onChange={(e) => onSeqPrefsChange({ ...seqPrefs, prefix: e.target.value.toUpperCase() })}
          className="w-16 min-h-11 px-2 rounded-[10px] border border-app-border bg-app-bg text-xs font-mono font-bold text-app-text text-center" />
        <select value={seqPrefs.mode}
          onChange={(e) => onSeqPrefsChange({ ...seqPrefs, mode: e.target.value === 'sequential' ? 'sequential' : 'daily' })}
          className="min-h-11 px-2 rounded-[10px] border border-app-border bg-app-bg text-xs font-medium text-app-text">
          <option value="daily">{tBill(language, 'sequenceModeDaily')}</option>
          <option value="sequential">{tBill(language, 'sequenceModeSeq')}</option>
        </select>
      </div>
    </div>

    <div className="grid grid-cols-2 gap-3">
      <div>
        <label className="block text-xs font-semibold text-app-muted mb-1">{tBill(language, 'invoiceDiscountLabel')}</label>
        <div className="flex items-center gap-1">
          <button type="button" onClick={onDiscountTypeToggle}
            className="min-h-11 min-w-11 px-2 rounded-[10px] border border-app-border bg-app-bg text-xs font-bold text-app-accent cursor-pointer">
            {invoiceDiscountType === 'percent' ? '%' : '৳'}
          </button>
          <input type="number" min="0" step={invoiceDiscountType === 'flat' ? '0.01' : '1'} value={invoiceDiscountInput}
            placeholder="0" onChange={(e) => onDiscountInputChange(e.target.value)}
            className="w-full min-h-11 px-2.5 rounded-[10px] border border-app-border bg-app-bg text-xs font-mono text-app-text" />
        </div>
      </div>
      <div>
        <label className="block text-xs font-semibold text-app-muted mb-1">{tBill(language, 'vatPercentLabel')}</label>
        <input type="number" min="0" max="100" step="0.5" value={vatPercentInput} placeholder="0"
          onChange={(e) => onVatChange(e.target.value)}
          className="w-full min-h-11 px-2.5 rounded-[10px] border border-app-border bg-app-bg text-xs font-mono text-app-text" />
      </div>
    </div>

    {futureVisitDate && (
      <div className="p-3 rounded-[10px] border border-app-warning/40 bg-app-warning-soft text-xs font-medium text-app-text space-y-0.5">
        <p className="font-bold">
          {tBill(language, 'paymentDueOnPrefix')} {formatDateDDMMYYYY(futureVisitDate, language)}
        </p>
        <p className="text-app-muted">
          {isPaymentLockedForFuture
            ? tBill(language, 'futureSerialLockNotice')
            : tBill(language, 'ownerAdvanceNotice')}
        </p>
      </div>
    )}

    <SplitPaymentsList
      language={language}
      payments={payments}
      disabled={isPaymentLockedForFuture}
      onUpdatePayment={onUpdatePayment}
      onAddSplitPayment={onAddSplitPayment}
      onRemovePayment={onRemovePayment}
    />

    <div className="p-3.5 rounded-[12px] border border-app-border bg-app-subtle space-y-1.5 text-xs">
      <div className="flex justify-between text-app-muted">
        <span>{tBill(language, 'subtotalLabel')}</span>
        <span className="font-mono tabular-nums text-app-text">{formatPaisaCurrency(totals.subtotalPaisa, language)}</span>
      </div>
      <div className="flex justify-between text-app-muted">
        <span>{tBill(language, 'totalDiscountLabel')}</span>
        <span className="font-mono tabular-nums text-app-text">-{formatPaisaCurrency(totals.totalDiscountPaisa, language)}</span>
      </div>
      <div className="flex justify-between text-app-muted">
        <span>{tBill(language, 'vatAmountLabel')}</span>
        <span className="font-mono tabular-nums text-app-text">{formatPaisaCurrency(totals.vatPaisa, language)}</span>
      </div>
      <div className="flex justify-between items-baseline border-t border-app-border pt-2">
        <span className="text-sm font-bold text-app-text">{tBill(language, 'grandTotalLabel')}</span>
        <span className="text-lg font-bold font-mono tabular-nums text-app-accent">
          {formatPaisaCurrency(totals.grandTotalPaisa, language)}
        </span>
      </div>
      <div className="flex justify-between text-app-muted">
        <span>{tBill(language, 'paidTotalLabel')}</span>
        <span className="font-mono tabular-nums font-semibold text-app-text">
          {formatPaisaCurrency(totals.paidPaisa, language)}
        </span>
      </div>
      <div className="flex justify-between">
        <span className="font-semibold text-app-muted">{tBill(language, 'dueTotalLabel')}</span>
        <span className={`font-mono tabular-nums font-bold ${totals.duePaisa > 0 ? 'text-app-danger' : 'text-app-success'}`}>
          {formatPaisaCurrency(totals.duePaisa, language)}
        </span>
      </div>
      {totals.changePaisa > 0 && (
        <div className="flex justify-between">
          <span className="font-semibold text-app-muted">{tBill(language, 'changeTotalLabel')}</span>
          <span className="font-mono tabular-nums font-bold text-app-success">
            {formatPaisaCurrency(totals.changePaisa, language)}
          </span>
        </div>
      )}
    </div>

    <input type="text" value={notes} onChange={(e) => onNotesChange(e.target.value)}
      placeholder={tBill(language, 'invoiceNotesPlaceholder')}
      className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-xs text-app-text" />

    {hasStockBlock && <p className="text-xs font-semibold text-app-danger">{tBill(language, 'stockInsufficientNotice')}</p>}

    <div className="hidden lg:grid grid-cols-2 gap-2.5">
      <button type="button" disabled={cartEmpty} onClick={onHoldBill}
        className="min-h-12 px-4 rounded-[12px] border border-app-border bg-app-bg hover:bg-app-subtle text-sm font-semibold text-app-text flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer">
        <PauseCircle className="w-4 h-4 text-app-accent" />
        <span>{tBill(language, 'holdBillBtn')}</span>
      </button>
      <button type="button" disabled={cartEmpty || hasStockBlock || isSaving} onClick={onSaveInvoice}
        className="min-h-12 px-4 rounded-[12px] bg-app-accent hover:opacity-95 text-app-on-accent text-sm font-bold flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer">
        <Save className="w-4 h-4" />
        <span>{isSaving ? tBill(language, 'savingInvoiceBtn') : tBill(language, 'saveInvoiceBtn')}</span>
      </button>
    </div>
  </div>
);
