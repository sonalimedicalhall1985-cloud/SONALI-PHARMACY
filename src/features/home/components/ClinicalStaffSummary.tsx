import React from 'react';
import {
  Activity,
  CalendarCheck,
  ChevronRight,
  FlaskConical,
  Stethoscope,
  Users,
} from 'lucide-react';
import type { AppLanguage, UserRole } from '../../../types';
import { formatCurrency, formatGroupedNumber } from '../../../utils/formatters';
import { isRouteAllowedForRole } from '../../../utils/roles';
import { tHome } from '../i18n';
import type { ClinicalStaffSummaryData, HomeNavigateOptions } from '../types';

interface ClinicalStaffSummaryProps {
  language: AppLanguage;
  effectiveRole: UserRole;
  summary: ClinicalStaffSummaryData;
  onNavigate: (opts: HomeNavigateOptions) => void;
}

export const ClinicalStaffSummary: React.FC<ClinicalStaffSummaryProps> = ({
  language,
  effectiveRole,
  summary,
  onNavigate,
}) => {
  const canPatients = isRouteAllowedForRole(effectiveRole, 'patients');
  const canQueue = isRouteAllowedForRole(effectiveRole, 'appointments');
  const canReports = isRouteAllowedForRole(effectiveRole, 'reports');
  const canBilling = isRouteAllowedForRole(effectiveRole, 'billing');
  const canAudit = isRouteAllowedForRole(effectiveRole, 'audit-log');

  const roleLabels: Record<'reception' | 'doctor' | 'lab' | 'accounts', string> = {
    reception: tHome(language, 'opsRoleReception'),
    doctor: tHome(language, 'opsRoleDoctor'),
    lab: tHome(language, 'opsRoleLab'),
    accounts: tHome(language, 'opsRoleAccounts'),
  };

  return (
    <section
      aria-label={tHome(language, 'opsSummaryTitle')}
      className="home-fade-up space-y-3"
      style={{ animationDelay: '150ms' }}
    >
      <h2 className="text-sm font-bold text-app-text">
        {tHome(language, 'opsSummaryTitle')}
      </h2>

      <div className="grid grid-cols-2 gap-3">
        {/* 1. Patient Directory */}
        <button
          type="button"
          onClick={() => onNavigate({ route: canPatients ? 'patients' : 'home' })}
          className="app-card p-3.5 text-left space-y-2 hover:bg-app-subtle active:scale-[0.98] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="w-9 h-9 rounded-full bg-app-accent-soft text-app-accent flex items-center justify-center shrink-0">
              <Users className="w-4 h-4" aria-hidden="true" />
            </span>
            <ChevronRight className="w-4 h-4 text-app-muted shrink-0" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-app-muted">
              {tHome(language, 'opsPatientsLabel')}
            </p>
            <p className="text-xl font-bold font-mono tabular-nums text-app-text mt-0.5">
              {formatGroupedNumber(summary.totalPatients, language)}
            </p>
            <p className="text-xs text-app-muted">
              {tHome(language, 'opsPatientsSub')}
            </p>
          </div>
        </button>

        {/* 2. Today's Serial Flow: Arrived / Doctor Seen / Remaining */}
        <button
          type="button"
          onClick={() => onNavigate({ route: canQueue ? 'appointments' : 'home' })}
          className="app-card p-3.5 text-left space-y-2 hover:bg-app-subtle active:scale-[0.98] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="w-9 h-9 rounded-full bg-app-accent-soft text-app-accent flex items-center justify-center shrink-0">
              <CalendarCheck className="w-4 h-4" aria-hidden="true" />
            </span>
            <ChevronRight className="w-4 h-4 text-app-muted shrink-0" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-app-muted">
              {tHome(language, 'opsSerialLabel')} ({formatGroupedNumber(summary.serialTotalToday, language)})
            </p>
            <div className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 text-xs font-mono tabular-nums">
              <span className="text-app-text">
                {tHome(language, 'opsSerialArrived')}:{' '}
                <strong>{formatGroupedNumber(summary.serialArrived, language)}</strong>
              </span>
              <span className="text-app-success">
                {tHome(language, 'opsSerialSeen')}:{' '}
                <strong>{formatGroupedNumber(summary.serialSeen, language)}</strong>
              </span>
              <span className="text-app-warning">
                {tHome(language, 'opsSerialWaiting')}:{' '}
                <strong>{formatGroupedNumber(summary.serialWaiting, language)}</strong>
              </span>
            </div>
          </div>
        </button>

        {/* 3. Lab Reports Done vs Pending */}
        <button
          type="button"
          onClick={() => onNavigate({ route: canReports ? 'reports' : 'home' })}
          className="app-card p-3.5 text-left space-y-2 hover:bg-app-subtle active:scale-[0.98] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="w-9 h-9 rounded-full bg-app-warning-soft text-app-warning flex items-center justify-center shrink-0">
              <FlaskConical className="w-4 h-4" aria-hidden="true" />
            </span>
            <ChevronRight className="w-4 h-4 text-app-muted shrink-0" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-app-muted">
              {tHome(language, 'opsReportsLabel')}
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-0.5 text-xs font-mono tabular-nums">
              <span className="text-app-success font-bold">
                {tHome(language, 'opsReportsDone')}:{' '}
                {formatGroupedNumber(summary.reportsDone, language)}
              </span>
              <span className="text-app-danger font-bold">
                {tHome(language, 'opsReportsPending')}:{' '}
                {formatGroupedNumber(summary.reportsPending, language)}
              </span>
            </div>
          </div>
        </button>

        {/* 4. Diagnostic Tests Today (Count & BDT Value) */}
        <button
          type="button"
          onClick={() =>
            onNavigate({
              route: canBilling ? 'billing' : 'home',
              billingIntent: canBilling ? 'pos-diagnostic' : undefined,
            })
          }
          className="app-card p-3.5 text-left space-y-2 hover:bg-app-subtle active:scale-[0.98] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="w-9 h-9 rounded-full bg-app-success-soft text-app-success flex items-center justify-center shrink-0">
              <Stethoscope className="w-4 h-4" aria-hidden="true" />
            </span>
            <ChevronRight className="w-4 h-4 text-app-muted shrink-0" aria-hidden="true" />
          </div>
          <div>
            <p className="text-xs font-semibold text-app-muted">
              {tHome(language, 'opsTestsLabel')}
            </p>
            <p className="text-base sm:text-lg font-bold font-mono tabular-nums text-app-text mt-0.5 truncate">
              {formatCurrency(summary.diagnosticTestBdtToday, language)}
            </p>
            <p className="text-xs font-mono tabular-nums text-app-muted">
              {formatGroupedNumber(summary.diagnosticTestCountToday, language)}{' '}
              {tHome(language, 'opsTestsCountSuffix')}
            </p>
          </div>
        </button>
      </div>

      {/* 5. Today's Staff Work Progress */}
      <button
        type="button"
        onClick={() =>
          onNavigate({ route: canAudit ? 'audit-log' : 'appointments' })
        }
        className="w-full app-card p-3.5 text-left space-y-2.5 hover:bg-app-subtle transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-app-accent cursor-pointer"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-app-accent shrink-0" aria-hidden="true" />
            <span className="text-xs font-bold text-app-text">
              {tHome(language, 'opsStaffLabel')}
            </span>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-app-muted">
            <span>
              {tHome(language, 'opsStaffActive')}:{' '}
              <strong className="text-app-text">
                {formatGroupedNumber(summary.activeStaffTotal, language)}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {tHome(language, 'opsStaffActions')}:{' '}
              <strong className="text-app-accent">
                {formatGroupedNumber(summary.staffActionsToday, language)}
              </strong>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {summary.staffWorkflowSteps.map((step) => (
            <div
              key={step.key}
              className="rounded-[10px] border border-app-border bg-app-subtle px-2.5 py-1.5 flex items-center justify-between gap-1 text-xs"
            >
              <span className="text-app-muted truncate">{roleLabels[step.key]}</span>
              <span className="font-mono font-bold tabular-nums text-app-text">
                {formatGroupedNumber(step.count, language)}
              </span>
            </div>
          ))}
        </div>
      </button>
    </section>
  );
};
