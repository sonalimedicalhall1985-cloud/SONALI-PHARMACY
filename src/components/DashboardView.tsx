import React from 'react';
import {
  AlertCircle,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  Clock,
  FlaskConical,
  Receipt,
  UserPlus,
  Users,
} from 'lucide-react';
import { translate } from '../locales';
import type {
  ActiveRouteId,
  AppLanguage,
  DashboardMetrics,
  PendingWorkItem,
  UserRole,
} from '../types';
import {
  formatCurrency,
  formatDateDDMMYYYY,
  formatGroupedNumber,
  formatShortDateDDMM,
  formatTime12Hour,
} from '../utils/formatters';
import { isRouteAllowedForRole } from '../utils/roles';
import { DashboardLoadingSkeleton } from './Skeletons';

interface DashboardViewProps {
  language: AppLanguage;
  effectiveRole: UserRole;
  actualRole: UserRole;
  metrics: DashboardMetrics;
  pendingWork: PendingWorkItem[];
  isLoadingData: boolean;
  onNavigate: (route: ActiveRouteId) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  language,
  effectiveRole,
  metrics,
  pendingWork,
  isLoadingData,
  onNavigate,
}) => {
  const now = new Date();
  const formattedDate = formatDateDDMMYYYY(now, language);
  const formattedTime = formatTime12Hour(now, language);

  if (isLoadingData) {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h1 className="text-xl sm:text-2xl font-bold text-app-text">
            {translate(language, 'dashboardTitle')}
          </h1>
          <span className="text-xs font-medium text-app-muted">
            {translate(language, 'loadingDashboard')}
          </span>
        </div>
        <DashboardLoadingSkeleton />
      </div>
    );
  }

  const maxTrendAmount = Math.max(
    1,
    ...metrics.dailySales7d.map((pt) => pt.amount)
  );

  interface MetricTile {
    id: string;
    label: string;
    value: string;
    tone: 'danger' | 'warning' | 'accent' | 'neutral';
    icon: React.ComponentType<{ className?: string }>;
  }

  const metricTiles: MetricTile[] = [
    {
      id: 'serials',
      label: translate(language, 'metricTodaySerials'),
      value: formatGroupedNumber(metrics.todayAppointments, language),
      tone: 'accent',
      icon: CalendarCheck,
    },
    {
      id: 'due',
      label: translate(language, 'metricTotalDue'),
      value: formatCurrency(metrics.totalDue, language),
      tone: 'danger',
      icon: AlertCircle,
    },
    {
      id: 'pending-reports',
      label: translate(language, 'metricPendingReports'),
      value: formatGroupedNumber(metrics.pendingLabReports, language),
      tone: 'warning',
      icon: FlaskConical,
    },
    {
      id: 'patients',
      label: translate(language, 'metricTotalPatients'),
      value: formatGroupedNumber(metrics.totalPatients, language),
      tone: 'neutral',
      icon: Users,
    },
  ];

  const getTileToneStyles = (tone: MetricTile['tone']) => {
    switch (tone) {
      case 'danger':
        return {
          iconWrap: 'bg-app-danger-soft text-app-danger',
          valueText: 'text-app-danger',
        };
      case 'warning':
        return {
          iconWrap: 'bg-app-warning-soft text-app-warning',
          valueText: 'text-app-warning',
        };
      case 'accent':
        return {
          iconWrap: 'bg-app-accent-soft text-app-accent',
          valueText: 'text-app-text',
        };
      case 'neutral':
        return {
          iconWrap: 'bg-app-subtle text-app-muted',
          valueText: 'text-app-text',
        };
    }
  };

  const getEmptyStateActionRoute = (): { label: string; route: ActiveRouteId } => {
    if (isRouteAllowedForRole(effectiveRole, 'new-patient')) {
      return {
        label: translate(language, 'pendingWorkActionBtn'),
        route: 'new-patient',
      };
    }
    if (effectiveRole === 'lab') {
      return {
        label: translate(language, 'emptyStateActionLab'),
        route: 'reports',
      };
    }
    if (effectiveRole === 'accounts') {
      return {
        label: translate(language, 'quickActionNewBill'),
        route: 'billing',
      };
    }
    return {
      label: translate(language, 'emptyStateActionDoctor'),
      route: 'appointments',
    };
  };

  const emptyAction = getEmptyStateActionRoute();

  return (
    <div className="space-y-6">
      {/* Page Title & Live Date/12h Clock */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-app-text">
            {translate(language, 'dashboardTitle')}
          </h1>
          <p className="text-xs font-medium text-app-muted">
            {translate(language, 'brandLocation')}
          </p>
        </div>

        <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-app-muted">
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-4 h-4 text-app-accent" aria-hidden="true" />
            {formattedDate}
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-4 h-4 text-app-accent" aria-hidden="true" />
            {formattedTime}
          </span>
        </div>
      </div>

      {/* Hero Card: Large 28px Today's Collection + 7-Day Trend Chart */}
      <section
        aria-label={translate(language, 'todayCollectionTitle')}
        className="app-card p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
      >
        <div className="lg:col-span-5 space-y-2">
          <p className="text-xs font-semibold text-app-muted">
            {translate(language, 'todayCollectionTitle')}
          </p>
          <p className="text-[28px] leading-tight font-bold font-mono tabular-nums text-app-text">
            {formatCurrency(metrics.todaySales, language)}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-xs text-app-muted">
            <span>
              {translate(language, 'metricTodayCheckedIn')}:{' '}
              <strong className="font-mono tabular-nums text-app-text">
                {formatGroupedNumber(metrics.todayCheckedIn, language)}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {translate(language, 'metricApprovedReports')}:{' '}
              <strong className="font-mono tabular-nums text-app-text">
                {formatGroupedNumber(metrics.approvedLabReports, language)}
              </strong>
            </span>
          </div>
        </div>

        {/* Real 7-Day Collection Trend Bar Chart */}
        <div className="lg:col-span-7 space-y-2.5 lg:border-l lg:border-app-border lg:pl-6">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-app-muted">
              {translate(language, 'trend7DaysTitle')}
            </p>
            <span className="text-xs font-mono tabular-nums text-app-muted">
              {formatCurrency(
                metrics.dailySales7d.reduce((acc, item) => acc + item.amount, 0),
                language
              )}
            </span>
          </div>

          <div
            className="grid grid-cols-7 gap-2 items-end h-24 pt-2"
            role="img"
            aria-label={translate(language, 'trend7DaysTitle')}
          >
            {metrics.dailySales7d.map((dayPoint, index) => {
              const isToday = index === metrics.dailySales7d.length - 1;
              const ratio = dayPoint.amount > 0 ? Math.max(14, (dayPoint.amount / maxTrendAmount) * 100) : 8;
              return (
                <div
                  key={dayPoint.isoDate}
                  title={`${formatShortDateDDMM(dayPoint.isoDate, language)}: ${formatCurrency(
                    dayPoint.amount,
                    language
                  )}`}
                  className="flex flex-col items-center justify-end gap-1.5 h-full"
                >
                  <div className="w-full flex-1 flex items-end justify-center">
                    <div
                      className={`w-full max-w-7 rounded-t-[6px] transition-all duration-150 ${
                        dayPoint.amount > 0
                          ? isToday
                            ? 'bg-app-accent'
                            : 'bg-app-accent/65'
                          : 'bg-app-border'
                      }`}
                      style={{ height: `${ratio}%` }}
                    />
                  </div>
                  <span
                    className={`text-xs font-mono tabular-nums leading-none ${
                      isToday ? 'text-app-accent font-bold' : 'text-app-muted'
                    }`}
                  >
                    {formatShortDateDDMM(dayPoint.isoDate, language)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2-Column Metric Tiles with Icons & Colored Status */}
      <section aria-label={translate(language, 'dashboardTitle')}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {metricTiles.map((tile) => {
            const Icon = tile.icon;
            const styles = getTileToneStyles(tile.tone);
            return (
              <div key={tile.id} className="app-card p-4 sm:p-5 space-y-3">
                <div
                  className={`w-10 h-10 rounded-[10px] flex items-center justify-center ${styles.iconWrap}`}
                >
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-app-muted leading-snug">
                    {tile.label}
                  </p>
                  <p
                    className={`text-xl sm:text-2xl font-bold font-mono tabular-nums ${styles.valueText}`}
                  >
                    {tile.value}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Two Big Quick-Action Buttons (Primary Accent + Secondary) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('new-patient')}
          className="min-h-14 px-5 py-3.5 rounded-[14px] bg-app-accent hover:opacity-95 text-app-on-accent font-bold text-base flex items-center justify-center gap-2.5 transition-all duration-150 cursor-pointer"
        >
          <UserPlus className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>{translate(language, 'quickActionNewPatient')}</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('billing')}
          className="min-h-14 px-5 py-3.5 rounded-[14px] border border-app-border bg-app-card hover:bg-app-subtle text-app-text font-semibold text-base flex items-center justify-center gap-2.5 transition-all duration-150 cursor-pointer"
        >
          <Receipt className="w-5 h-5 text-app-accent shrink-0" aria-hidden="true" />
          <span>{translate(language, 'quickActionNewBill')}</span>
        </button>
      </section>

      {/* Compact "Pending Work" List or Polished Empty State */}
      <section className="app-card overflow-hidden">
        <div className="px-5 py-4 border-b border-app-border flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-app-text">
            {translate(language, 'pendingWorkTitle')}
          </h2>
          <span className="text-xs font-mono font-semibold text-app-muted">
            {formatGroupedNumber(pendingWork.length, language)}
          </span>
        </div>

        {pendingWork.length === 0 ? (
          <div className="p-6 sm:p-8 text-center space-y-4">
            <div className="w-12 h-12 rounded-[14px] bg-app-accent-soft text-app-accent mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <p className="text-base font-semibold text-app-text">
                {translate(language, 'pendingWorkEmpty')}
              </p>
              <p className="text-xs text-app-muted">
                {translate(language, 'emptyStateSubtitle')}
              </p>
            </div>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => onNavigate(emptyAction.route)}
                className="min-h-12 px-5 rounded-[12px] bg-app-accent hover:opacity-95 text-app-on-accent text-sm font-semibold transition-all duration-150 cursor-pointer"
              >
                {emptyAction.label}
              </button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-app-border">
            {pendingWork.slice(0, 6).map((item) => {
              const badgeStyle =
                item.tone === 'danger'
                  ? 'bg-app-danger-soft text-app-danger'
                  : item.tone === 'warning'
                  ? 'bg-app-warning-soft text-app-warning'
                  : 'bg-app-accent-soft text-app-accent';

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.targetRoute)}
                  className="w-full min-h-14 px-5 py-3.5 hover:bg-app-subtle flex items-center justify-between gap-4 text-left transition-colors duration-150 cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                        item.tone === 'danger'
                          ? 'bg-app-danger'
                          : item.tone === 'warning'
                          ? 'bg-app-warning'
                          : 'bg-app-accent'
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm sm:text-base font-semibold text-app-text truncate">
                        {item.title}
                      </p>
                      <p className="text-xs text-app-muted truncate">{item.subtitle}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className={`px-2.5 py-1 rounded-[8px] text-xs font-semibold ${badgeStyle}`}>
                      {item.metaText}
                    </span>
                    <ChevronRight className="w-4 h-4 text-app-muted" aria-hidden="true" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
