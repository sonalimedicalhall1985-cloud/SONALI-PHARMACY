import React from 'react';
import { Play, Trash2 } from 'lucide-react';
import type { AppLanguage } from '../../../types';
import { formatTime12Hour } from '../../../utils/formatters';
import { tBill } from '../i18n';
import type { HeldBillRecord } from '../types';

interface HeldBillsBarProps {
  language: AppLanguage;
  heldBills: ReadonlyArray<HeldBillRecord>;
  maxAlert: boolean;
  onResume: (bill: HeldBillRecord) => void;
  onDiscard: (id: string) => void;
}

export const HeldBillsBar: React.FC<HeldBillsBarProps> = ({
  language,
  heldBills,
  maxAlert,
  onResume,
  onDiscard,
}) => {
  if (heldBills.length === 0 && !maxAlert) return null;

  return (
    <div className="app-card p-3.5 space-y-2">
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="font-bold text-app-text">
          {tBill(language, 'heldBillsTitle')} ({heldBills.length}/5)
        </span>
        {maxAlert && (
          <span className="font-semibold text-app-warning">
            {tBill(language, 'heldBillsMaxReached')}
          </span>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        {heldBills.map((bill) => (
          <div
            key={bill.id}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-[10px] border border-app-border bg-app-subtle text-xs"
          >
            <span className="font-semibold text-app-text">
              {bill.customer.name} ({bill.cart.length}) · {formatTime12Hour(bill.heldAtIso, language)}
            </span>
            <button
              type="button"
              onClick={() => onResume(bill)}
              title={tBill(language, 'resumeBillBtn')}
              className="min-h-11 min-w-11 px-2 rounded-[8px] bg-app-accent-soft text-app-accent font-bold inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{tBill(language, 'resumeBillBtn')}</span>
            </button>
            <button
              type="button"
              onClick={() => onDiscard(bill.id)}
              aria-label={tBill(language, 'discardHoldBtn')}
              className="min-h-11 min-w-11 rounded-[8px] text-app-danger hover:bg-app-danger-soft flex items-center justify-center cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
