import React, { useMemo, useState } from 'react';
import { PackagePlus, Plus, Search } from 'lucide-react';
import type { AppLanguage } from '../../../types';
import { formatDateDDMMYYYY, getTodayIsoDate } from '../../../utils/formatters';
import { tKits } from '../../kits/i18n';
import { tBill } from '../i18n';
import type { CatalogItemRecord, StockBatchRecord } from '../types';
import { formatPaisaCurrency } from '../utils/billingFormatters';
import { getBatchExpiryFlag, sortBatchesFefo } from '../utils/fefoAndReturns';

interface CatalogManagerTabProps {
  language: AppLanguage;
  items: ReadonlyArray<CatalogItemRecord>;
  batches: ReadonlyArray<StockBatchRecord>;
  onOpenNewItem: () => void;
  onOpenAddBatch: (item: CatalogItemRecord) => void;
  onOpenLinkKits?: (item: CatalogItemRecord) => void;
}

export const CatalogManagerTab: React.FC<CatalogManagerTabProps> = ({
  language,
  items,
  batches,
  onOpenNewItem,
  onOpenAddBatch,
  onOpenLinkKits,
}) => {
  const [search, setSearch] = useState('');
  const todayIso = getTodayIsoDate();

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) =>
        it.name.toLowerCase().includes(q) ||
        it.genericName.toLowerCase().includes(q) ||
        it.barcode.toLowerCase().includes(q)
    );
  }, [items, search]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-app-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tBill(language, 'searchItemPlaceholder')}
            className="w-full min-h-12 pl-9 pr-3 rounded-[12px] border border-app-border bg-app-card text-sm text-app-text"
          />
        </div>
        <button
          type="button"
          onClick={onOpenNewItem}
          className="min-h-12 px-4 rounded-[12px] bg-app-accent text-app-on-accent text-sm font-bold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{tBill(language, 'addCatalogItemBtn')}</span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="app-card p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-[14px] bg-app-accent-soft text-app-accent mx-auto flex items-center justify-center">
            <PackagePlus className="w-6 h-6" />
          </div>
          <p className="text-base font-bold text-app-text">
            {tBill(language, 'catalogEmptyTitle')}
          </p>
          <p className="text-xs text-app-muted max-w-md mx-auto">
            {tBill(language, 'catalogEmptyDesc')}
          </p>
          <button
            type="button"
            onClick={onOpenNewItem}
            className="min-h-12 px-5 rounded-[12px] bg-app-accent text-app-on-accent text-sm font-bold cursor-pointer"
          >
            {tBill(language, 'addCatalogItemBtn')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((item) => {
            const itemBatches = sortBatchesFefo(batches.filter((b) => b.itemId === item.id));
            const totalStock = itemBatches.reduce((sum, b) => sum + b.qtyRemaining, 0);

            return (
              <div key={item.id} className="app-card p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-app-text truncate">{item.name}</p>
                    <p className="text-xs text-app-muted truncate">
                      {tBill(language, `cat_${item.category}` as const)}
                      {item.genericName ? ` · ${item.genericName}` : ''}
                      {item.barcode ? ` · #${item.barcode}` : ''}
                    </p>
                  </div>
                  {item.trackStock && (
                    <button
                      type="button"
                      onClick={() => onOpenAddBatch(item)}
                      className="min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg hover:bg-app-subtle text-xs font-semibold text-app-accent shrink-0 cursor-pointer"
                    >
                      {tBill(language, 'addBatchBtn')}
                    </button>
                  )}
                  {!item.trackStock && item.category === 'diagnostic_test' && onOpenLinkKits && (
                    <button
                      type="button"
                      onClick={() => onOpenLinkKits(item)}
                      className="min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg hover:bg-app-subtle text-xs font-semibold text-app-accent shrink-0 cursor-pointer"
                    >
                      {tKits(language, 'addLinkKitBtn')}
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap gap-4 text-xs">
                  <span className="text-app-muted">
                    {tBill(language, 'modeRetail')}:{' '}
                    <strong className="font-mono text-app-text">
                      {formatPaisaCurrency(item.retailPricePaisa, language)}
                    </strong>
                  </span>
                  <span className="text-app-muted">
                    {tBill(language, 'modeWholesale')}:{' '}
                    <strong className="font-mono text-app-text">
                      {formatPaisaCurrency(item.wholesalePricePaisa, language)}
                    </strong>
                  </span>
                  {item.trackStock && (
                    <span className="text-app-muted">
                      Stock: <strong className="font-mono text-app-text">{totalStock}</strong>
                    </span>
                  )}
                </div>

                {item.category === 'diagnostic_test' && item.linkedKits && item.linkedKits.length > 0 && (
                  <p className="text-xs text-app-accent border-t border-app-border pt-2">
                    {tKits(language, 'linkKitsTitle')}: {item.linkedKits.map((k) => `${k.kitName} ×${k.qtyPerTest}`).join(', ')}
                  </p>
                )}

                {item.trackStock && itemBatches.length > 0 && (
                  <div className="border-t border-app-border pt-2 space-y-1 text-xs">
                    {itemBatches.slice(0, 3).map((b) => {
                      const flag = getBatchExpiryFlag(b.expiryDate, todayIso);
                      return (
                        <div key={b.id} className="flex justify-between items-center font-mono">
                          <span className="text-app-muted">
                            {b.batchNumber} · {formatDateDDMMYYYY(b.expiryDate, language)}
                          </span>
                          <span
                            className={`font-semibold ${
                              flag === 'expired'
                                ? 'text-app-danger'
                                : flag === 'near_expiry'
                                ? 'text-app-warning'
                                : 'text-app-text'
                            }`}
                          >
                            {b.qtyRemaining}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
