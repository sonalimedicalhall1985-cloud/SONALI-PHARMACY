import React from 'react';
import {
  AlertTriangle,
  CalendarClock,
  ChevronRight,
  Clock,
  FlaskConical,
  Package,
  Wallet,
} from 'lucide-react';
import type { AppLanguage } from '../../../types';
import { formatGroupedNumber } from '../../../utils/formatters';
import { tHome } from '../i18n';
import type { AlertFilterKind } from '../types';

interface AlertStripProps {
  language: AppLanguage;
  variant: 'mobile' | 'desktop';
  lowStockCount: number;
  expiringCount: number;
  kitLowCount?: number;
  kitExpiringCount?: number;
  todayDueCount: number;
  orderDayCount: number;
  onSelectAlert: (kind: AlertFilterKind) => void;
}

export const AlertStrip: React.FC<AlertStripProps> = ({
  language,
  variant,
  lowStockCount,
  expiringCount,
  kitLowCount = 0,
  kitExpiringCount = 0,
  todayDueCount,
  orderDayCount,
  onSelectAlert,
}) => {
  const chips: Array<{
    kind: AlertFilterKind;
    label: string;
    count: number;
    icon: React.ComponentType<{ className?: string }>;
    toneClass: string;
  }> = [
    {
      kind: 'kit_low',
      label: tHome(language, 'alertKitLow'),
      count: kitLowCount,
      icon: Package,
      toneClass:
        kitLowCount > 0
          ? 'bg-app-warning-soft text-app-warning border-app-warning/30'
          : 'bg-app-card text-app-muted border-app-border',
    },
    {
      kind: 'kit_expiring',
      label: tHome(language, 'alertKitExpiring'),
      count: kitExpiringCount,
      icon: FlaskConical,
      toneClass:
        kitExpiringCount > 0
          ? 'bg-app-danger-soft text-app-danger border-app-danger/30'
          : 'bg-app-card text-app-muted border-app-border',
    },
    {
      kind: 'low_stock',
      label: tHome(language, 'alertLowStock'),
      count: lowStockCount,
      icon: AlertTriangle,
      toneClass:
        lowStockCount > 0
          ? 'bg-app-warning-soft text-app-warning border-app-warning/30'
          : 'bg-app-card text-app-muted border-app-border',
    },
    {
      kind: 'expiring',
      label: tHome(language, 'alertExpiring'),
      count: expiringCount,
      icon: Clock,
      toneClass:
        expiringCount > 0
          ? 'bg-app-danger-soft text-app-danger border-app-danger/30'
          : 'bg-app-card text-app-muted border-app-border',
    },
    {
      kind: 'today_due',
      label: tHome(language, 'alertTodayDue'),
      count: todayDueCount,
      icon: Wallet,
      toneClass:
        todayDueCount > 0
          ? 'bg-app-danger-soft text-app-danger border-app-danger/30'
          : 'bg-app-card text-app-muted border-app-border',
    },
    {
      kind: 'order_day',
      label: tHome(language, 'alertOrderDay'),
      count: orderDayCount,
      icon: CalendarClock,
      toneClass:
        orderDayCount > 0
          ? 'bg-app-accent-soft text-app-accent border-app-accent/30'
          : 'bg-app-card text-app-muted border-app-border',
    },
  ];

  if (variant === 'desktop') {
    return (
      <section
        aria-label={tHome(language, 'alertsSectionTitle')}
        className="home-fade-up app-card p-4 space-y-2.5"
        style={{ animationDelay: '200ms' }}
      >
        <h2 className="text-sm font-bold text-app-text">
          {tHome(language, 'alertsSectionTitle')}
        </h2>
        <div className="space-y-2">
          {chips.map((chip) => {
            const Icon = chip.icon;
            return (
              <button
                key={chip.kind}
                type="button"
                onClick={() => onSelectAlert(chip.kind)}
                className={`w-full min-h-12 px-3 rounded-[12px] border flex items-center justify-between gap-2 text-xs font-bold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent cursor-pointer ${chip.toneClass}`}
              >
                <span className="inline-flex items-center gap-2 truncate">
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{chip.label}</span>
                </span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums shrink-0">
                  <span>{formatGroupedNumber(chip.count, language)}</span>
                  <ChevronRight className="w-4 h-4" aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label={tHome(language, 'alertsSectionTitle')}
      className="home-fade-up space-y-2"
      style={{ animationDelay: '200ms' }}
    >
      <h2 className="text-sm font-bold text-app-text">
        {tHome(language, 'alertsSectionTitle')}
      </h2>
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {chips.map((chip) => {
          const Icon = chip.icon;
          return (
            <button
              key={chip.kind}
              type="button"
              onClick={() => onSelectAlert(chip.kind)}
              className={`min-h-12 px-3.5 rounded-2xl border shrink-0 inline-flex items-center gap-2 text-xs font-bold whitespace-nowrap active:scale-[0.97] transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent cursor-pointer ${chip.toneClass}`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{chip.label}</span>
              <span className="font-mono tabular-nums">
                ({formatGroupedNumber(chip.count, language)})
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
