import React from 'react';
import { Bell, Calendar, CheckCircle2, CloudOff, RefreshCw } from 'lucide-react';
import { translate } from '../../../locales';
import type { AppLanguage } from '../../../types';
import {
  formatDateDDMMYYYY,
  formatGroupedNumber,
  getGreetingTranslationKey,
} from '../../../utils/formatters';
import { tHome } from '../i18n';

interface HomeHeaderProps {
  language: AppLanguage;
  centerName: string;
  staffName: string;
  isOnline: boolean;
  pendingSyncCount: number;
  alertCount: number;
  onOpenAlerts: () => void;
}

export const HomeHeader: React.FC<HomeHeaderProps> = ({
  language,
  centerName,
  staffName,
  isOnline,
  pendingSyncCount,
  alertCount,
  onOpenAlerts,
}) => {
  const now = new Date();
  const greetingPrefix = translate(language, getGreetingTranslationKey(now));
  const greetingLine = `${greetingPrefix}, ${staffName}`;
  const todayFormatted = formatDateDDMMYYYY(now, language);

  const syncTone =
    pendingSyncCount > 0
      ? 'bg-app-warning-soft text-app-warning border-app-border'
      : !isOnline
      ? 'bg-app-danger-soft text-app-danger border-app-border'
      : 'bg-app-success-soft text-app-success border-app-border';

  const syncLabel =
    pendingSyncCount > 0
      ? `${tHome(language, 'syncPending')} (${formatGroupedNumber(pendingSyncCount, language)})`
      : !isOnline
      ? tHome(language, 'syncOffline')
      : tHome(language, 'syncSynced');

  return (
    <header
      className="home-fade-up app-card p-3.5 sm:p-4 flex items-center justify-between gap-3"
      style={{ animationDelay: '0ms' }}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          aria-hidden="true"
          className="w-10 h-10 rounded-2xl bg-app-accent text-app-on-accent flex items-center justify-center shrink-0 font-bold text-base shadow-sm"
        >
          S
        </div>
        <div className="min-w-0 space-y-0.5">
          <p className="text-xs font-medium text-app-muted truncate">
            {centerName}
          </p>
          <h1 className="text-base sm:text-lg font-bold text-app-text truncate">
            {greetingLine}
          </h1>
          <p className="text-xs font-mono tabular-nums text-app-muted inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 text-app-accent shrink-0" aria-hidden="true" />
            <span>{todayFormatted}</span>
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <span
          className={`px-2.5 py-1 rounded-[10px] border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap ${syncTone}`}
        >
          {pendingSyncCount > 0 ? (
            <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : !isOnline ? (
            <CloudOff className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{syncLabel}</span>
          <span className="sm:hidden">
            {pendingSyncCount > 0
              ? formatGroupedNumber(pendingSyncCount, language)
              : syncLabel}
          </span>
        </span>

        <button
          type="button"
          onClick={onOpenAlerts}
          aria-label={`${tHome(language, 'alertsSectionTitle')} (${formatGroupedNumber(alertCount, language)})`}
          className="relative min-h-12 min-w-12 rounded-2xl border border-app-border bg-app-subtle hover:bg-app-card text-app-text flex items-center justify-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent cursor-pointer"
        >
          <Bell className="w-5 h-5" aria-hidden="true" />
          {alertCount > 0 && (
            <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-app-danger text-white text-xs font-mono font-bold flex items-center justify-center">
              {formatGroupedNumber(alertCount, language)}
            </span>
          )}
        </button>
      </div>
    </header>
  );
};
