import React from 'react';
import {
  ChevronRight,
  FlaskConical,
  PackagePlus,
  Receipt,
  Wallet,
} from 'lucide-react';
import type { AppLanguage } from '../../../types';
import { tHome } from '../i18n';
import type { HomeNavigateOptions } from '../types';

interface QuickActionsProps {
  language: AppLanguage;
  onNavigate: (opts: HomeNavigateOptions) => void;
}

export const QuickActions: React.FC<QuickActionsProps> = ({
  language,
  onNavigate,
}) => {
  const actions: Array<{
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    circleClass: string;
    target: HomeNavigateOptions;
  }> = [
    {
      id: 'new-bill',
      label: tHome(language, 'qaNewBill'),
      icon: Receipt,
      circleClass: 'bg-app-accent-soft text-app-accent',
      target: { route: 'billing', billingIntent: 'pos' },
    },
    {
      id: 'collect-due',
      label: tHome(language, 'qaCollectDue'),
      icon: Wallet,
      circleClass: 'bg-app-danger-soft text-app-danger',
      target: { route: 'billing', billingIntent: 'invoices-due' },
    },
    {
      id: 'add-stock',
      label: tHome(language, 'qaAddStock'),
      icon: PackagePlus,
      circleClass: 'bg-app-warning-soft text-app-warning',
      target: { route: 'billing', billingIntent: 'catalog' },
    },
    {
      id: 'diagnostic-test',
      label: tHome(language, 'qaDiagnosticTest'),
      icon: FlaskConical,
      circleClass: 'bg-app-success-soft text-app-success',
      target: { route: 'billing', billingIntent: 'pos-diagnostic' },
    },
  ];

  return (
    <section
      aria-label={tHome(language, 'quickActionsTitle')}
      className="home-fade-up space-y-2.5"
      style={{ animationDelay: '100ms' }}
    >
      <h2 className="text-sm font-bold text-app-text">
        {tHome(language, 'quickActionsTitle')}
      </h2>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.id}
              type="button"
              onClick={() => onNavigate(action.target)}
              className="app-card min-h-[72px] p-3.5 flex items-center justify-between gap-2.5 text-left active:scale-[0.97] hover:bg-app-subtle transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${action.circleClass}`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </span>
                <span className="text-sm font-bold text-app-text leading-snug">
                  {action.label}
                </span>
              </div>
              <ChevronRight
                className="w-4 h-4 text-app-muted shrink-0"
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>
    </section>
  );
};
