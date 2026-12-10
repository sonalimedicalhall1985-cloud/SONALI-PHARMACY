import React, { useEffect, useState } from 'react';
import { Wallet, X } from 'lucide-react';
import type { AppLanguage, UserRole } from '../../../types';
import { formatDateDDMMYYYY, formatTime12Hour, getTodayIsoDate } from '../../../utils/formatters';
import { QuickSendMessageActions } from '../../messages/components/QuickSendMessageActions';
import type { MessageTemplateConfig } from '../../messages/types';
import { tBill } from '../i18n';
import { collectInvoiceDueTransaction } from '../services/dueAndReturnService';
import { subscribeInvoicePayments } from '../services/invoiceListeners';
import type { FullInvoiceRecord, PaymentEntryRecord, PaymentMethod } from '../types';
import { formatPaisaCurrency } from '../utils/billingFormatters';
import { bdtToPaisa, paisaToBdt } from '../utils/billingMath';

interface DueCollectionDrawerProps {
  language: AppLanguage;
  invoice: FullInvoiceRecord | null;
  actorRole: UserRole;
  centerName?: string;
  messageTemplates?: MessageTemplateConfig;
  onClose: () => void;
}

const METHODS: PaymentMethod[] = ['cash', 'bkash', 'nagad', 'card'];

export const DueCollectionDrawer: React.FC<DueCollectionDrawerProps> = ({
  language,
  invoice,
  actorRole,
  centerName = 'SONALI Diagnostic Center',
  messageTemplates,
  onClose,
}) => {
  const [payments, setPayments] = useState<PaymentEntryRecord[]>([]);
  const [amountInput, setAmountInput] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!invoice) return;
    setAmountInput(String(paisaToBdt(invoice.duePaisa)));
    setErrorMsg(null);
    return subscribeInvoicePayments(invoice.id, setPayments);
  }, [invoice]);

  if (!invoice) return null;

  const isAdmin = actorRole === 'owner';
  const isFutureDue = Boolean(invoice.visitDate && invoice.visitDate > getTodayIsoDate());
  const isBlockedForRole = isFutureDue && !isAdmin;

  const handleCollect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving || isBlockedForRole) return;
    setErrorMsg(null);

    const amountPaisa = bdtToPaisa(Number(amountInput) || 0);
    if (amountPaisa <= 0) {
      setErrorMsg(language === 'bn' ? 'সঠিক টাকার পরিমাণ লিখুন।' : 'Enter a valid payment amount.');
      return;
    }

    setIsSaving(true);
    try {
      await collectInvoiceDueTransaction({
        invoice,
        collectedAmountPaisa: amountPaisa,
        method,
        reference,
        note,
        actorRole,
      });
      setReference('');
      setNote('');
      onClose();
    } catch {
      setErrorMsg(language === 'bn' ? 'পেমেন্ট সংরক্ষণ করা যায়নি।' : 'Failed to record payment.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/70">
      <div className="w-full max-w-md h-full bg-app-card border-l border-app-border p-5 flex flex-col justify-between overflow-y-auto space-y-5">
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b border-app-border pb-3">
            <div className="flex items-center gap-2">
              <Wallet className="w-5 h-5 text-app-accent" />
              <h3 className="text-base font-bold text-app-text">{tBill(language, 'dueDrawerTitle')}</h3>
            </div>
            <button type="button" onClick={onClose} aria-label="Close"
              className="min-h-11 min-w-11 rounded-[10px] flex items-center justify-center text-app-muted hover:bg-app-subtle cursor-pointer">
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-3.5 rounded-[12px] border border-app-border bg-app-subtle space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="font-bold text-app-text">{invoice.invoiceNumber}</span>
              <span className="text-app-muted">{invoice.customerName}</span>
            </div>
            {invoice.visitDate && (
              <p className="text-app-muted font-mono">
                {tBill(language, 'visitDateLabel')}: {formatDateDDMMYYYY(invoice.visitDate, language)}
              </p>
            )}
            <div className="flex justify-between items-baseline pt-1">
              <span className="text-app-muted">{tBill(language, 'dueRemainingLabel')}</span>
              <span className="text-xl font-bold font-mono text-app-danger">
                {formatPaisaCurrency(invoice.duePaisa, language)}
              </span>
            </div>
            {invoice.duePaisa > 0 && invoice.customerPhone && (
              <div className="pt-2 border-t border-app-border flex justify-end">
                <QuickSendMessageActions
                  language={language}
                  actorRole={actorRole}
                  templateKey="due_reminder"
                  templates={messageTemplates}
                  vars={{
                    name: invoice.customerName,
                    due: invoice.dueAmount,
                    date: formatDateDDMMYYYY(invoice.createdDate, language),
                    center: centerName,
                  }}
                  patientId={invoice.patientId !== 'walk_in' ? invoice.patientId : undefined}
                  patientName={invoice.customerName}
                  phone={invoice.customerPhone}
                  refType="due"
                  refId={invoice.id}
                />
              </div>
            )}
          </div>

          {invoice.duePaisa > 0 && isBlockedForRole && invoice.visitDate && (
            <div className="p-3.5 rounded-[12px] border border-app-warning/40 bg-app-warning-soft text-xs space-y-1">
              <p className="font-bold text-app-text">
                {tBill(language, 'paymentDueOnPrefix')} {formatDateDDMMYYYY(invoice.visitDate, language)}
              </p>
              <p className="text-app-muted">{tBill(language, 'dueCollectFutureBlocked')}</p>
            </div>
          )}

          {invoice.duePaisa > 0 && !isBlockedForRole && (
            <form onSubmit={handleCollect} className="space-y-3">
              {isFutureDue && isAdmin && (
                <p className="p-2.5 rounded-[10px] border border-app-warning/40 bg-app-warning-soft text-xs text-app-text">
                  {tBill(language, 'ownerAdvanceNotice')}
                </p>
              )}
              <div>
                <label className="block text-xs font-semibold text-app-muted mb-1">
                  {tBill(language, 'collectAmountLabel')} *
                </label>
                <input type="number" min="1" step="0.01" value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  className="w-full min-h-12 px-3 rounded-[10px] border border-app-border bg-app-bg text-base font-mono font-bold text-app-text" />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <select value={method} onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                  className="min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-xs font-semibold text-app-text">
                  {METHODS.map((m) => (
                    <option key={m} value={m}>{tBill(language, `method_${m}` as const)}</option>
                  ))}
                </select>
                <input type="text" value={reference} placeholder={tBill(language, 'referenceInputPlaceholder')}
                  onChange={(e) => setReference(e.target.value)}
                  className="min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-xs text-app-text" />
              </div>

              <input type="text" value={note} placeholder={tBill(language, 'collectNotePlaceholder')}
                onChange={(e) => setNote(e.target.value)}
                className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-xs text-app-text" />

              {errorMsg && <p className="text-xs font-semibold text-app-danger">{errorMsg}</p>}

              <button type="submit" disabled={isSaving}
                className="w-full min-h-12 rounded-[12px] bg-app-accent text-app-on-accent font-bold text-sm disabled:opacity-50 cursor-pointer">
                {isSaving ? tBill(language, 'savingInvoiceBtn') : tBill(language, 'confirmCollectDueBtn')}
              </button>
            </form>
          )}

          <div className="space-y-2 border-t border-app-border pt-3">
            <h4 className="text-xs font-bold text-app-muted">{tBill(language, 'paymentHistoryTitle')}</h4>
            {payments.length === 0 ? (
              <p className="text-xs text-app-muted py-3">{tBill(language, 'noPaymentsYet')}</p>
            ) : (
              <div className="space-y-2">
                {payments.map((p) => (
                  <div key={p.id} className="p-2.5 rounded-[10px] border border-app-border bg-app-bg text-xs space-y-0.5">
                    <div className="flex justify-between font-semibold">
                      <span className="text-app-text">{tBill(language, `method_${p.method}` as const)}</span>
                      <span className="font-mono text-app-success">{formatPaisaCurrency(p.amountPaisa, language)}</span>
                    </div>
                    <div className="flex justify-between text-app-muted">
                      <span>{p.collectedByEmail}</span>
                      <span className="font-mono">
                        {formatDateDDMMYYYY(p.createdAtIso, language)} · {formatTime12Hour(p.createdAtIso, language)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
