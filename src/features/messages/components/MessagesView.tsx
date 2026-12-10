import React, { useEffect, useMemo, useState } from 'react';
import { MessageSquare, RefreshCw } from 'lucide-react';
import { useOnlineStatus } from '../../../hooks/useOnlineStatus';
import type { AppLanguage, AppointmentRecord, LabReportRecord, UserRole } from '../../../types';
import { formatDateDDMMYYYY, formatTime12Hour, getTodayIsoDate } from '../../../utils/formatters';
import type { FullInvoiceRecord } from '../../billing/types';
import { tMessages } from '../i18n';
import { loadOfflineMessageQueue } from '../services/messageOfflineQueue';
import { flushOfflineMessageLogs } from '../services/messageService';
import type { MessageLogRecord, MessageTemplateConfig } from '../types';
import { buildSuggestedMessages } from '../utils/messageLinks';
import { SuggestionsListCard } from './SuggestionsListCard';
import { TemplateEditorCard } from './TemplateEditorCard';

type MsgTab = 'suggested' | 'templates' | 'log';

interface MessagesViewProps {
  language: AppLanguage;
  actualRole: UserRole;
  centerName: string;
  appointments: ReadonlyArray<AppointmentRecord>;
  labReports: ReadonlyArray<LabReportRecord>;
  invoices: ReadonlyArray<FullInvoiceRecord>;
  templates: MessageTemplateConfig;
  messageLogs: ReadonlyArray<MessageLogRecord>;
}

export const MessagesView: React.FC<MessagesViewProps> = ({
  language,
  actualRole,
  centerName,
  appointments,
  labReports,
  invoices,
  templates,
  messageLogs,
}) => {
  const isOnline = useOnlineStatus();
  const todayIso = getTodayIsoDate();
  const [tab, setTab] = useState<MsgTab>('suggested');
  const [toast, setToast] = useState<string | null>(null);
  const [pendingCount, setPendingCount] = useState(() => loadOfflineMessageQueue().length);

  useEffect(() => {
    if (isOnline && loadOfflineMessageQueue().length > 0) {
      void flushOfflineMessageLogs(actualRole).then(() =>
        setPendingCount(loadOfflineMessageQueue().length)
      );
    }
  }, [isOnline, actualRole]);

  const suggestions = useMemo(
    () =>
      buildSuggestedMessages({
        todayIso,
        centerName,
        appointments,
        labReports,
        invoices,
        messageLogs,
      }),
    [todayIso, centerName, appointments, labReports, invoices, messageLogs]
  );

  const handleLogged = (msg: string) => {
    setPendingCount(loadOfflineMessageQueue().length);
    setToast(msg);
  };

  return (
    <div className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-app-text">
            {tMessages(language, 'msgCenterTitle')}
          </h1>
          <p className="text-xs text-app-muted">{tMessages(language, 'msgCenterSubtitle')}</p>
        </div>
        {pendingCount > 0 && (
          <button
            type="button"
            onClick={() =>
              void flushOfflineMessageLogs(actualRole).then(() =>
                setPendingCount(loadOfflineMessageQueue().length)
              )
            }
            className="min-h-11 px-3 rounded-[10px] border border-app-warning/40 bg-app-warning-soft text-app-warning text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>
              {tMessages(language, 'pendingSyncLabel')} ({pendingCount})
            </span>
          </button>
        )}
      </div>

      {toast && <p role="status" className="text-xs font-semibold text-app-success">{toast}</p>}

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {(['suggested', 'templates', 'log'] as MsgTab[]).map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`min-h-11 px-3.5 rounded-[10px] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
              tab === id
                ? 'bg-app-accent text-app-on-accent'
                : 'bg-app-card border border-app-border text-app-muted hover:text-app-text'
            }`}
          >
            {id === 'suggested'
              ? `${tMessages(language, 'tabSuggested')} (${suggestions.length})`
              : id === 'templates'
              ? tMessages(language, 'tabTemplates')
              : `${tMessages(language, 'tabLog')} (${messageLogs.length})`}
          </button>
        ))}
      </div>

      {tab === 'suggested' && (
        <SuggestionsListCard
          language={language}
          actorRole={actualRole}
          suggestions={suggestions}
          templates={templates}
          onLogged={handleLogged}
        />
      )}

      {tab === 'templates' && (
        <TemplateEditorCard
          language={language}
          actorRole={actualRole}
          templates={templates}
          onSaved={setToast}
        />
      )}

      {tab === 'log' &&
        (messageLogs.length === 0 ? (
          <div className="app-card p-8 text-center space-y-2">
            <div className="w-11 h-11 rounded-[12px] bg-app-accent-soft text-app-accent mx-auto flex items-center justify-center">
              <MessageSquare className="w-5 h-5" />
            </div>
            <p className="text-sm text-app-muted">{tMessages(language, 'logEmpty')}</p>
          </div>
        ) : (
          <div className="app-card divide-y divide-app-border">
            {messageLogs.map((log) => (
              <div key={log.id} className="p-3.5 space-y-1 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-app-text truncate">
                    {log.patientName} · <span className="font-mono">{log.phone}</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-[6px] bg-app-accent-soft text-app-accent font-bold uppercase shrink-0">
                    {log.channel} · {tMessages(language, `ref_${log.refType}` as const)}
                  </span>
                </div>
                <p className="text-app-muted line-clamp-2">{log.messagePreview}</p>
                <p className="text-[11px] font-mono text-app-muted">
                  {log.sentByEmail} · {formatDateDDMMYYYY(log.createdAtIso, language)}{' '}
                  {formatTime12Hour(log.createdAtIso, language)}
                </p>
              </div>
            ))}
          </div>
        ))}
    </div>
  );
};
