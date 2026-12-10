import React from 'react';
import { AlertTriangle, Minus, Plus, Trash2 } from 'lucide-react';
import type { AppLanguage } from '../../../types';
import { formatDateDDMMYYYY, getTodayIsoDate } from '../../../utils/formatters';
import { tBill } from '../i18n';
import type { CartItem, DiscountMode, StockBatchRecord } from '../types';
import { formatPaisaCurrency } from '../utils/billingFormatters';
import { bdtToPaisa, computeLineItem, paisaToBdt } from '../utils/billingMath';
import { getBatchExpiryFlag, sortBatchesFefo } from '../utils/fefoAndReturns';

interface CartLineRowProps {
  language: AppLanguage;
  item: CartItem;
  batches: ReadonlyArray<StockBatchRecord>;
  canOverridePrice: boolean;
  onUpdate: (lineId: string, patch: Partial<CartItem>) => void;
  onRemove: (lineId: string) => void;
}

export const CartLineRow: React.FC<CartLineRowProps> = ({
  language,
  item,
  batches,
  canOverridePrice,
  onUpdate,
  onRemove,
}) => {
  const todayIso = getTodayIsoDate();
  const itemBatches = sortBatchesFefo(batches.filter((b) => b.itemId === item.itemId));
  const selectedBatch = itemBatches.find((b) => b.id === item.batchId) ?? null;
  const expiryFlag = selectedBatch ? getBatchExpiryFlag(selectedBatch.expiryDate, todayIso) : 'ok';
  const exceedsStock = item.trackStock && (!selectedBatch || item.qty > selectedBatch.qtyRemaining);

  const computed = computeLineItem({
    id: item.lineId,
    qty: item.qty,
    unitPricePaisa: item.unitPricePaisa,
    discountType: item.discountType,
    discountValue: item.discountValue,
  });

  const discInputVal =
    item.discountType === 'flat' ? String(paisaToBdt(item.discountValue)) : String(item.discountValue);

  return (
    <div className="p-3.5 rounded-[12px] border border-app-border bg-app-bg space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-app-text truncate">{item.name}</p>
          {item.genericName && (
            <p className="text-xs text-app-muted truncate">{item.genericName}</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => onRemove(item.lineId)}
          aria-label="Remove"
          className="min-h-11 min-w-11 rounded-[10px] text-app-danger hover:bg-app-danger-soft flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* FEFO Batch & Expiry Controls */}
      {item.trackStock && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {itemBatches.length > 0 ? (
            <select
              value={item.batchId ?? ''}
              onChange={(e) => {
                const chosen = itemBatches.find((b) => b.id === e.target.value);
                onUpdate(item.lineId, {
                  batchId: chosen?.id ?? null,
                  batchNumber: chosen?.batchNumber ?? null,
                  batchExpiryDate: chosen?.expiryDate ?? null,
                });
              }}
              className="min-h-11 px-2.5 rounded-[10px] border border-app-border bg-app-card text-xs font-mono text-app-text"
            >
              {itemBatches.map((b) => (
                <option key={b.id} value={b.id}>
                  {tBill(language, 'batchLabel')}: {b.batchNumber} ({b.qtyRemaining}) ·{' '}
                  {formatDateDDMMYYYY(b.expiryDate, language)}
                </option>
              ))}
            </select>
          ) : (
            <span className="text-xs font-semibold text-app-danger">
              {tBill(language, 'noBatchAvailable')}
            </span>
          )}

          {expiryFlag === 'expired' && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-app-danger">
              <AlertTriangle className="w-3.5 h-3.5" /> {tBill(language, 'expiredWarning')}
            </span>
          )}
          {expiryFlag === 'near_expiry' && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-app-warning">
              <AlertTriangle className="w-3.5 h-3.5" /> {tBill(language, 'nearExpiryWarning')}
            </span>
          )}
          {exceedsStock && selectedBatch && (
            <span className="text-xs font-semibold text-app-danger">
              {tBill(language, 'stockExceededBlock')} {selectedBatch.qtyRemaining})
            </span>
          )}
        </div>
      )}

      {/* Qty, Price Override, Line Discount & Net Row */}
      <div className="grid grid-cols-2 sm:grid-cols-12 gap-2 items-center">
        <div className="col-span-2 sm:col-span-4 flex items-center gap-1">
          <button
            type="button"
            onClick={() => onUpdate(item.lineId, { qty: Math.max(0, item.qty - 1) })}
            className="min-h-11 min-w-11 rounded-[10px] border border-app-border bg-app-card flex items-center justify-center text-app-text cursor-pointer"
          >
            <Minus className="w-4 h-4" />
          </button>
          <input
            type="number"
            min="0"
            value={item.qty}
            onChange={(e) => onUpdate(item.lineId, { qty: Math.max(0, Math.round(Number(e.target.value) || 0)) })}
            aria-label={tBill(language, 'qtyLabel')}
            className="w-16 min-h-11 text-center rounded-[10px] border border-app-border bg-app-card text-sm font-mono font-bold text-app-text"
          />
          <button
            type="button"
            onClick={() => onUpdate(item.lineId, { qty: item.qty + 1 })}
            className="min-h-11 min-w-11 rounded-[10px] border border-app-border bg-app-card flex items-center justify-center text-app-text cursor-pointer"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>

        <div className="sm:col-span-3">
          <label className="block text-xs text-app-muted mb-0.5">
            {tBill(language, 'unitPriceLabel')}
          </label>
          {canOverridePrice ? (
            <input
              type="number"
              min="0"
              step="0.01"
              title={tBill(language, 'overridePriceTitle')}
              value={paisaToBdt(item.unitPricePaisa)}
              onChange={(e) =>
                onUpdate(item.lineId, {
                  unitPricePaisa: bdtToPaisa(Number(e.target.value) || 0),
                  priceOverridden: true,
                })
              }
              className="w-full min-h-11 px-2.5 rounded-[10px] border border-app-border bg-app-card text-xs font-mono font-semibold text-app-text"
            />
          ) : (
            <p className="min-h-11 px-2.5 flex items-center rounded-[10px] border border-app-border bg-app-subtle text-xs font-mono font-semibold text-app-text">
              {formatPaisaCurrency(item.unitPricePaisa, language)}
            </p>
          )}
        </div>

        <div className="sm:col-span-3">
          <label className="block text-xs text-app-muted mb-0.5">
            {tBill(language, 'lineDiscountLabel')}
          </label>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                const nextType: DiscountMode = item.discountType === 'percent' ? 'flat' : 'percent';
                onUpdate(item.lineId, { discountType: nextType, discountValue: 0 });
              }}
              className="min-h-11 min-w-11 px-2 rounded-[10px] border border-app-border bg-app-card text-xs font-bold text-app-accent cursor-pointer"
            >
              {item.discountType === 'percent' ? '%' : '৳'}
            </button>
            <input
              type="number"
              min="0"
              step={item.discountType === 'flat' ? '0.01' : '1'}
              value={discInputVal === '0' ? '' : discInputVal}
              placeholder="0"
              onChange={(e) => {
                const raw = Number(e.target.value) || 0;
                onUpdate(item.lineId, {
                  discountValue:
                    item.discountType === 'flat' ? bdtToPaisa(raw) : Math.max(0, Math.min(100, raw)),
                });
              }}
              className="w-full min-h-11 px-2 rounded-[10px] border border-app-border bg-app-card text-xs font-mono text-app-text"
            />
          </div>
        </div>

        <div className="col-span-2 sm:col-span-2 text-right">
          <p className="text-xs text-app-muted">{tBill(language, 'subtotalLabel')}</p>
          <p className="text-sm font-bold font-mono tabular-nums text-app-text">
            {formatPaisaCurrency(computed.lineNetPaisa, language)}
          </p>
        </div>
      </div>
    </div>
  );
};
