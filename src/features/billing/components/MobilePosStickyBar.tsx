import React from 'react';
import { PauseCircle, Save } from 'lucide-react';
import type { AppLanguage } from '../../../types';
import { formatDateDDMMYYYY } from '../../../utils/formatters';
import { tBill } from '../i18n';
import { formatPaisaCurrency } from '../utils/billingFormatters';

interface MobilePosStickyBarProps {
  language: AppLanguage;
  grandTotalPaisa: number;
  duePaisa: number;
  futureVisitDate: string | null;
  isAdvancePayment: boolean;
  disabledHold: boolean;
  disabledSave: boolean;
  isSaving: boolean;
  onHoldBill: () => void;
  onSaveInvoice: () => void;
}

export const MobilePosStickyBar: React.FC<MobilePosStickyBarProps> = ({
  language,
  grandTotalPaisa,
  duePaisa,
  futureVisitDate,
  isAdvancePayment,
  disabledHold,
  disabledSave,
  isSaving,
  onHoldBill,
  onSaveInvoice,
}) => (
  <div className="lg:hidden sticky bottom-[76px] z-20 rounded-[14px] border border-app-border bg-app-card/95 backdrop-blur-md p-2.5 app-float flex items-center justify-between gap-2">
    <div className="min-w-0 pl-1">
      <div className="flex items-center gap-1.5">
        <p className="text-sm font-bold font-mono tabular-nums text-app-text truncate">
          {formatPaisaCurrency(grandTotalPaisa, language)}
        </p>
        {isAdvancePayment && (
          <span className="px-1.5 py-0.5 rounded bg-app-warning-soft text-app-warning text-[10px] font-bold">
            {tBill(language, 'advanceBadge')}
          </span>
        )}
      </div>
      <p className="text-xs font-mono text-app-danger truncate">
        {futureVisitDate && duePaisa > 0
          ? `${tBill(language, 'paymentDueOnPrefix')} ${formatDateDDMMYYYY(futureVisitDate, language)}`
          : `${tBill(language, 'dueTotalLabel')}: ${formatPaisaCurrency(duePaisa, language)}`}
      </p>
    </div>
    <div className="flex items-center gap-1.5 shrink-0">
      <button
        type="button"
        disabled={disabledHold}
        onClick={onHoldBill}
        aria-label={tBill(language, 'holdBillBtn')}
        className="min-h-11 min-w-11 rounded-[10px] border border-app-border bg-app-bg flex items-center justify-center text-app-text disabled:opacity-45 cursor-pointer"
      >
        <PauseCircle className="w-4 h-4 text-app-accent" />
      </button>
      <button
        type="button"
        disabled={disabledSave}
        onClick={onSaveInvoice}
        className="min-h-11 px-4 rounded-[10px] bg-app-accent text-app-on-accent text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer"
      >
        <Save className="w-4 h-4" />
        <span>
          {isSaving ? tBill(language, 'savingInvoiceBtn') : tBill(language, 'saveInvoiceBtn')}
        </span>
      </button>
    </div>
  </div>
);
