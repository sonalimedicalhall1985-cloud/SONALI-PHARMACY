import React from 'react';
import { ScrollText } from 'lucide-react';
import { translate } from '../locales';
import type { ActiveRouteId, AppLanguage, AuditLogEntry, UserRole } from '../types';
import { formatDateDDMMYYYY, formatTime12Hour } from '../utils/formatters';

interface AuditLogViewProps {
  language: AppLanguage;
  logs: AuditLogEntry[];
  onNavigate: (route: ActiveRouteId) => void;
}

export const AuditLogView: React.FC<AuditLogViewProps> = ({
  language,
  logs,
  onNavigate,
}) => {
  const getActionLabel = (action: AuditLogEntry['action']) =>
    translate(language, `audit_${action}` as const);

  const getRoleLabel = (role: UserRole) =>
    translate(language, `role_${role}` as const);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold text-app-text">
          {translate(language, 'auditTitle')}
        </h1>
        <p className="text-base text-app-muted">
          {translate(language, 'auditSubtitle')}
        </p>
      </div>

      {logs.length === 0 ? (
        <div className="app-card p-6 sm:p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-[14px] bg-app-accent-soft text-app-accent mx-auto flex items-center justify-center">
            <ScrollText className="w-6 h-6" aria-hidden="true" />
          </div>
          <p className="text-base text-app-muted">
            {translate(language, 'auditEmptyMessage')}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="min-h-12 px-5 rounded-[12px] bg-app-accent hover:opacity-95 text-app-on-accent text-sm font-semibold transition-all duration-150 cursor-pointer"
          >
            {translate(language, 'returnHome')}
          </button>
        </div>
      ) : (
        <div className="app-card overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-app-border text-xs font-semibold text-app-muted">
                  <th className="py-3 px-5">{translate(language, 'dashboardUpdatedAt')}</th>
                  <th className="py-3 px-5">{translate(language, 'auditActorLabel')}</th>
                  <th className="py-3 px-5">{translate(language, 'auditTargetLabel')}</th>
                  <th className="py-3 px-5">{translate(language, 'auditTitle')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-app-border text-sm">
                {logs.map((entry) => (
                  <tr key={entry.id}>
                    <td className="py-3.5 px-5 font-mono tabular-nums text-xs text-app-muted whitespace-nowrap">
                      {formatDateDDMMYYYY(entry.clientTimestampIso, language)}
                      <span aria-hidden="true" className="mx-1.5">
                        ·
                      </span>
                      {formatTime12Hour(entry.clientTimestampIso, language)}
                    </td>
                    <td className="py-3.5 px-5 text-app-text">
                      <span className="font-mono text-xs">{entry.actorEmail}</span>
                      <span aria-hidden="true" className="mx-1.5 text-app-muted">
                        ·
                      </span>
                      <span className="text-xs text-app-muted">
                        {getRoleLabel(entry.actorRole)}
                      </span>
                    </td>
                    <td className="py-3.5 px-5 font-mono text-xs text-app-text">
                      {entry.targetId}
                    </td>
                    <td className="py-3.5 px-5">
                      <p className="font-semibold text-app-text">{getActionLabel(entry.action)}</p>
                      <p className="text-xs text-app-muted break-words">{entry.details}</p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-app-border">
            {logs.map((entry) => (
              <div key={entry.id} className="p-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-app-text">
                    {getActionLabel(entry.action)}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-app-muted">
                    {formatDateDDMMYYYY(entry.clientTimestampIso, language)} ·{' '}
                    {formatTime12Hour(entry.clientTimestampIso, language)}
                  </span>
                </div>
                <p className="text-xs font-mono text-app-muted break-all">
                  {entry.actorEmail} · {getRoleLabel(entry.actorRole)}
                </p>
                <p className="text-xs text-app-muted break-words">
                  {entry.targetId} — {entry.details}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
