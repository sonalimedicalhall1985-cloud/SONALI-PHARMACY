import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { AppLanguage } from '../../../types';
import { tBill } from '../i18n';
import type { PaymentMethod, SplitPaymentRow } from '../types';

interface SplitPaymentsListProps {
  language: AppLanguage;
  payments: SplitPaymentRow[];
  disabled?: boolean;
  onUpdatePayment: (id: string, patch: Partial<SplitPaymentRow>) => void;
  onAddSplitPayment: () => void;
  onRemovePayment: (id: string) => void;
}

const METHODS: PaymentMethod[] = ['cash', 'bkash', 'nagad', 'card'];

export const SplitPaymentsList: React.FC<SplitPaymentsListProps> = ({
  language,
  payments,
  disabled = false,
  onUpdatePayment,
  onAddSplitPayment,
  onRemovePayment,
}) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs font-semibold text-app-muted">
        {tBill(language, 'splitPaymentsLabel')}
      </span>
      {!disabled && payments.length < 4 && (
        <button
          type="button"
          onClick={onAddSplitPayment}
          className="min-h-11 px-2.5 rounded-[10px] text-xs font-semibold text-app-accent hover:bg-app-accent-soft inline-flex items-center gap-1 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{tBill(language, 'addSplitPaymentBtn')}</span>
        </button>
      )}
    </div>

    {payments.map((row) => (
      <div key={row.id} className="grid grid-cols-12 gap-1.5 items-center">
        <select
          value={row.method}
          disabled={disabled}
          onChange={(e) =>
            onUpdatePayment(row.id, { method: e.target.value as PaymentMethod })
          }
          className="col-span-4 min-h-11 px-2 rounded-[10px] border border-app-border bg-app-bg text-xs font-medium text-app-text disabled:opacity-50"
        >
          {METHODS.map((m) => (
            <option key={m} value={m}>
              {tBill(language, `method_${m}` as const)}
            </option>
          ))}
        </select>
        <input
          type="number"
          min="0"
          step="0.01"
          disabled={disabled}
          value={row.amountBdtInput}
          placeholder={tBill(language, 'paidAmountInputLabel')}
          onChange={(e) => onUpdatePayment(row.id, { amountBdtInput: e.target.value })}
          className="col-span-4 min-h-11 px-2.5 rounded-[10px] border border-app-border bg-app-bg text-xs font-mono font-bold text-app-text disabled:opacity-50"
        />
        <input
          type="text"
          disabled={disabled}
          value={row.reference}
          placeholder={tBill(language, 'referenceInputPlaceholder')}
          onChange={(e) => onUpdatePayment(row.id, { reference: e.target.value })}
          className={`${
            payments.length > 1 ? 'col-span-3' : 'col-span-4'
          } min-h-11 px-2 rounded-[10px] border border-app-border bg-app-bg text-xs text-app-text disabled:opacity-50`}
        />
        {!disabled && payments.length > 1 && (
          <button
            type="button"
            onClick={() => onRemovePayment(row.id)}
            aria-label={tBill(language, 'discardHoldBtn')}
            className="col-span-1 min-h-11 flex items-center justify-center text-app-danger cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    ))}
  </div>
);
