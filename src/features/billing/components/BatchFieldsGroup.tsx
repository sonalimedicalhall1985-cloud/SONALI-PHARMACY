import React from 'react';
import type { AppLanguage } from '../../../types';
import { tBill } from '../i18n';

interface BatchFieldsGroupProps {
  language: AppLanguage;
  batchNumber: string;
  expiryDate: string;
  batchQty: string;
  onBatchNumberChange: (val: string) => void;
  onExpiryDateChange: (val: string) => void;
  onBatchQtyChange: (val: string) => void;
}

export const BatchFieldsGroup: React.FC<BatchFieldsGroupProps> = ({
  language,
  batchNumber,
  expiryDate,
  batchQty,
  onBatchNumberChange,
  onExpiryDateChange,
  onBatchQtyChange,
}) => (
  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-[12px] border border-app-border bg-app-subtle">
    <div>
      <label className="block text-xs font-semibold text-app-muted mb-1">
        {tBill(language, 'batchNumberLabel')} *
      </label>
      <input
        type="text"
        value={batchNumber}
        onChange={(e) => onBatchNumberChange(e.target.value)}
        className="w-full min-h-11 px-2.5 rounded-[10px] border border-app-border bg-app-bg text-xs font-mono text-app-text"
      />
    </div>
    <div>
      <label className="block text-xs font-semibold text-app-muted mb-1">
        {tBill(language, 'batchExpiryLabel')} *
      </label>
      <input
        type="date"
        value={expiryDate}
        onChange={(e) => onExpiryDateChange(e.target.value)}
        className="w-full min-h-11 px-2.5 rounded-[10px] border border-app-border bg-app-bg text-xs text-app-text"
      />
    </div>
    <div>
      <label className="block text-xs font-semibold text-app-muted mb-1">
        {tBill(language, 'batchQtyLabel')} *
      </label>
      <input
        type="number"
        min="1"
        value={batchQty}
        onChange={(e) => onBatchQtyChange(e.target.value)}
        className="w-full min-h-11 px-2.5 rounded-[10px] border border-app-border bg-app-bg text-xs font-mono text-app-text"
      />
    </div>
  </div>
);
