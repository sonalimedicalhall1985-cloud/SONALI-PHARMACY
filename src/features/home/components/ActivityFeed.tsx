import React from 'react';
import { ChevronRight } from 'lucide-react';
import type { AppLanguage } from '../../../types';
import { formatCurrency, formatTime12Hour } from '../../../utils/formatters';
import type { FullInvoiceRecord } from '../../billing/types';
import { tHome } from '../i18n';
import type { HomeNavigateOptions } from '../types';

interface ActivityFeedProps {
  language: AppLanguage;
  bills: FullInvoiceRecord[];
  onNavigate: (opts: HomeNavigateOptions) => void;
}

export const ActivityFeed: React.FC<ActivityFeedProps> = ({
  language,
  bills,
  onNavigate,
}) => {
  const statusMeta = (status: FullInvoiceRecord['status']) => {
    if (status === 'paid') {
      return {
        label: tHome(language, 'statusPaid'),
        tone: 'bg-app-success-soft text-app-success',
      };
    }
    if (status === 'partial') {
      return {
        label: tHome(language, 'statusPartial'),
        tone: 'bg-app-warning-soft text-app-warning',
      };
    }
    if (status === 'returned') {
      return {
        label: tHome(language, 'statusReturned'),
        tone: 'bg-app-warning-soft text-app-warning',
      };
    }
    return {
      label: tHome(language, 'statusDue'),
      tone: 'bg-app-danger-soft text-app-danger',
    };
  };

  const getInitial = (name: string) =>
    (name.trim().charAt(0) || 'S').toUpperCase();

  return (
    <section
      aria-label={tHome(language, 'recentActivityTitle')}
      className="home-fade-up app-card overflow-hidden"
      style={{ animationDelay: '250ms' }}
    >
      <div className="px-4 py-3.5 border-b border-app-border flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-app-text">
          {tHome(language, 'recentActivityTitle')}
        </h2>
        <button
          type="button"
          onClick={() => onNavigate({ route: 'billing', billingIntent: 'invoices' })}
          className="min-h-11 px-2 text-xs font-bold text-app-accent inline-flex items-center gap-0.5 hover:underline cursor-pointer"
        >
          <span>{tHome(language, 'recentSeeAll')}</span>
          <ChevronRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>

      {bills.length === 0 ? (
        <p className="p-6 text-center text-xs text-app-muted">
          {tHome(language, 'activityEmptyTitle')}
        </p>
      ) : (
        <>
          {/* Mobile Compact Rows */}
          <div className="md:hidden divide-y divide-app-border">
            {bills.map((bill) => {
              const badge = statusMeta(bill.status);
              return (
                <button
                  key={bill.id}
                  type="button"
                  onClick={() => onNavigate({ route: 'billing', billingIntent: 'invoices' })}
                  className="w-full min-h-14 px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-app-subtle transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-full bg-app-accent-soft text-app-accent text-xs font-bold flex items-center justify-center shrink-0">
                      {getInitial(bill.customerName)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-app-text truncate">
                        {bill.customerName}
                      </p>
                      <p className="text-xs font-mono text-app-muted">
                        {formatTime12Hour(bill.createdAtIso, language)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-0.5">
                    <p className="text-sm font-bold font-mono tabular-nums text-app-text">
                      {formatCurrency(bill.totalAmount, language)}
                    </p>
                    <span
                      className={`inline-block px-2 py-0.5 rounded-[8px] text-xs font-semibold ${badge.tone}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Desktop Compact Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-app-border text-xs font-semibold text-app-muted">
                  <th className="py-2.5 px-4">{tHome(language, 'activityCustomerCol')}</th>
                  <th className="py-2.5 px-4">{tHome(language, 'activityTimeCol')}</th>
                  <th className="py-2.5 px-4 text-right">{tHome(language, 'activityAmountCol')}</th>
                  <th className="py-2.5 px-4 text-right">{tHome(language, 'activityStatusCol')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-app-border text-sm">
                {bills.map((bill) => {
                  const badge = statusMeta(bill.status);
                  return (
                    <tr
                      key={bill.id}
                      onClick={() =>
                        onNavigate({ route: 'billing', billingIntent: 'invoices' })
                      }
                      className="hover:bg-app-subtle transition-colors cursor-pointer"
                    >
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-8 h-8 rounded-full bg-app-accent-soft text-app-accent text-xs font-bold flex items-center justify-center shrink-0">
                            {getInitial(bill.customerName)}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold text-app-text truncate">
                              {bill.customerName}
                            </p>
                            <p className="text-xs font-mono text-app-muted">
                              {bill.invoiceNumber}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-app-muted whitespace-nowrap">
                        {formatTime12Hour(bill.createdAtIso, language)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-bold text-app-text whitespace-nowrap">
                        {formatCurrency(bill.totalAmount, language)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-[8px] text-xs font-semibold ${badge.tone}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
};
