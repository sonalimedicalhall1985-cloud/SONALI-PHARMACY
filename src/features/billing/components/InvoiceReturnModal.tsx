import React, { useEffect, useMemo, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import type { AppLanguage, UserRole } from '../../../types';
import { tBill } from '../i18n';
import { processInvoiceReturnTransaction } from '../services/dueAndReturnService';
import type { FullInvoiceRecord } from '../types';
import { formatPaisaCurrency } from '../utils/billingFormatters';
import { computeInvoiceReturnAdjustment } from '../utils/fefoAndReturns';

interface InvoiceReturnModalProps {
  language: AppLanguage;
  invoice: FullInvoiceRecord | null;
  actorRole: UserRole;
  onClose: () => void;
}

export const InvoiceReturnModal: React.FC<InvoiceReturnModalProps> = ({
  language,
  invoice,
  actorRole,
  onClose,
}) => {
  const [returnQtyMap, setReturnQtyMap] = useState<Record<string, number>>({});
  const [reason, setReason] = useState('');
  const [confirmStep, setConfirmStep] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setReturnQtyMap({});
    setReason('');
    setConfirmStep(false);
    setErrorMsg(null);
  }, [invoice]);

  const preview = useMemo(() => {
    if (!invoice) return null;
    const netPaid = Math.max(0, invoice.paidPaisa - invoice.changePaisa);
    return computeInvoiceReturnAdjustment({
      originalItems: invoice.items,
      returnQtyByLineId: returnQtyMap,
      invoiceDiscountType: 'flat',
      invoiceDiscountPaisa: invoice.invoiceDiscountPaisa,
      vatPercent: invoice.vatPercent,
      previousPaidPaisa: netPaid,
    });
  }, [invoice, returnQtyMap]);

  if (!invoice || !preview) return null;

  const totalSelectedToReturn = Object.values(returnQtyMap).reduce((s, q) => s + q, 0);

  const handleConfirm = async () => {
    if (isSaving || totalSelectedToReturn <= 0) return;
    setIsSaving(true);
    setErrorMsg(null);
    try {
      await processInvoiceReturnTransaction({
        invoice,
        returnQtyByLineId: returnQtyMap,
        reason,
        actorRole,
      });
      onClose();
    } catch {
      setErrorMsg(language === 'bn' ? 'রিটার্ন সম্পন্ন করা যায়নি।' : 'Failed to process return.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto">
      <div className="w-full max-w-lg app-card p-5 space-y-4 app-float">
        <div className="flex items-center justify-between border-b border-app-border pb-3">
          <div className="flex items-center gap-2">
            <RotateCcw className="w-5 h-5 text-app-warning" />
            <div>
              <h3 className="text-base font-bold text-app-text">
                {tBill(language, 'returnModalTitle')}
              </h3>
              <p className="text-xs text-app-muted">{invoice.invoiceNumber}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-11 min-w-11 rounded-[10px] flex items-center justify-center text-app-muted hover:bg-app-subtle cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <p className="text-xs text-app-muted">{tBill(language, 'returnModalSubtitle')}</p>

        <div className="space-y-2.5 max-h-60 overflow-y-auto">
          {invoice.items.map((item) => {
            const maxRet = Math.max(0, item.qty - item.returnedQty);
            if (maxRet <= 0) return null;
            const current = returnQtyMap[item.lineId] ?? 0;
            return (
              <div
                key={item.lineId}
                className="p-3 rounded-[10px] border border-app-border bg-app-bg flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-app-text truncate">{item.name}</p>
                  <p className="text-xs text-app-muted font-mono">
                    {tBill(language, 'returnableQtyLabel')}: {maxRet}
                    {item.batchNumber ? ` · ${item.batchNumber}` : ''}
                  </p>
                </div>
                <input
                  type="number"
                  min="0"
                  max={maxRet}
                  value={current}
                  aria-label={tBill(language, 'returnQtyInputLabel')}
                  onChange={(e) => {
                    const val = Math.max(0, Math.min(maxRet, Math.round(Number(e.target.value) || 0)));
                    setReturnQtyMap((prev) => ({ ...prev, [item.lineId]: val }));
                    setConfirmStep(false);
                  }}
                  className="w-20 min-h-11 px-2 text-center rounded-[10px] border border-app-border bg-app-card text-sm font-mono font-bold text-app-text"
                />
              </div>
            );
          })}
        </div>

        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={tBill(language, 'collectNotePlaceholder')}
          className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-xs text-app-text"
        />

        <div className="p-3 rounded-[10px] border border-app-border bg-app-subtle space-y-1 text-xs font-mono">
          <div className="flex justify-between">
            <span>{tBill(language, 'grandTotalLabel')}</span>
            <span className="font-bold">{formatPaisaCurrency(preview.newTotals.grandTotalPaisa, language)}</span>
          </div>
          <div className="flex justify-between">
            <span>{tBill(language, 'dueTotalLabel')}</span>
            <span>{formatPaisaCurrency(preview.newTotals.duePaisa, language)}</span>
          </div>
          {preview.refundDueToCustomerPaisa > 0 && (
            <div className="flex justify-between text-app-warning font-bold">
              <span>{tBill(language, 'refundDueLabel')}</span>
              <span>{formatPaisaCurrency(preview.refundDueToCustomerPaisa, language)}</span>
            </div>
          )}
        </div>

        {confirmStep && (
          <p className="text-xs font-semibold text-app-warning">
            {tBill(language, 'returnConfirmPrompt')}
          </p>
        )}
        {errorMsg && <p className="text-xs font-semibold text-app-danger">{errorMsg}</p>}

        {!confirmStep ? (
          <button
            type="button"
            disabled={totalSelectedToReturn <= 0}
            onClick={() => setConfirmStep(true)}
            className="w-full min-h-12 rounded-[12px] bg-app-accent text-app-on-accent text-sm font-bold disabled:opacity-45 cursor-pointer"
          >
            {tBill(language, 'returnItemsBtn')}
          </button>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setConfirmStep(false)}
              className="min-h-12 rounded-[12px] border border-app-border bg-app-bg text-sm font-semibold text-app-text cursor-pointer"
            >
              {tBill(language, 'discardHoldBtn')}
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={() => {
                void handleConfirm();
              }}
              className="min-h-12 rounded-[12px] bg-app-danger-soft text-app-danger text-sm font-bold disabled:opacity-45 cursor-pointer"
            >
              {isSaving ? tBill(language, 'savingInvoiceBtn') : tBill(language, 'confirmReturnBtn')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
