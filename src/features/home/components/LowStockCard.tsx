import React from 'react';
import { PackageCheck } from 'lucide-react';
import type { AppLanguage } from '../../../types';
import { formatGroupedNumber } from '../../../utils/formatters';
import { tHome } from '../i18n';
import type { HomeNavigateOptions, LowStockAlertItem } from '../types';

interface LowStockCardProps {
  language: AppLanguage;
  items: LowStockAlertItem[];
  onNavigate: (opts: HomeNavigateOptions) => void;
}

export const LowStockCard: React.FC<LowStockCardProps> = ({
  language,
  items,
  onNavigate,
}) => {
  const top5 = items.slice(0, 5);

  return (
    <section
      aria-label={tHome(language, 'lowStockTopTitle')}
      className="home-fade-up app-card p-4 space-y-3"
      style={{ animationDelay: '300ms' }}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-app-text">
          {tHome(language, 'lowStockTopTitle')}
        </h2>
        <button
          type="button"
          onClick={() => onNavigate({ route: 'billing', billingIntent: 'catalog' })}
          className="min-h-11 px-2 text-xs font-bold text-app-accent hover:underline cursor-pointer"
        >
          {tHome(language, 'qaAddStock')}
        </button>
      </div>

      {top5.length === 0 ? (
        <div className="py-4 text-center space-y-1.5">
          <PackageCheck className="w-6 h-6 text-app-success mx-auto" aria-hidden="true" />
          <p className="text-xs text-app-muted">{tHome(language, 'lowStockAllHealthy')}</p>
        </div>
      ) : (
        <div className="divide-y divide-app-border">
          {top5.map((item) => (
            <div
              key={item.itemId}
              className="py-2.5 flex items-center justify-between gap-2 text-xs"
            >
              <span className="font-semibold text-app-text truncate">{item.name}</span>
              <span className="px-2 py-0.5 rounded-[8px] bg-app-warning-soft text-app-warning font-mono font-bold tabular-nums shrink-0">
                {formatGroupedNumber(item.qtyRemaining, language)}
              </span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
