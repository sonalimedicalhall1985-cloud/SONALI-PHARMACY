import React, { useMemo, useState } from 'react';
import { FlaskConical, Search } from 'lucide-react';
import type { AppLanguage, LabReportRecord, UserRole } from '../../../types';
import { formatGroupedNumber } from '../../../utils/formatters';
import type { MessageTemplateConfig } from '../../messages/types';
import { tReports } from '../i18n';
import { ReportRowCard } from './ReportRowCard';

type ReportFilterTab = 'all' | 'pending' | 'processing' | 'ready' | 'approved';

interface ReportsViewProps {
  language: AppLanguage;
  actualRole: UserRole;
  centerName: string;
  labReports: ReadonlyArray<LabReportRecord>;
  messageTemplates?: MessageTemplateConfig;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  language,
  actualRole,
  centerName,
  labReports,
  messageTemplates,
}) => {
  const [filter, setFilter] = useState<ReportFilterTab>('all');
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState<{ text: string; isWarn: boolean } | null>(null);

  const active = useMemo(
    () =>
      labReports
        .filter((r) => !r.isDeleted)
        .sort((a, b) => (b.createdAtIso || b.createdDate).localeCompare(a.createdAtIso || a.createdDate)),
    [labReports]
  );

  const counts = useMemo(
    () => ({
      all: active.length,
      pending: active.filter((r) => r.status === 'pending' || r.status === 'sample_collected').length,
      processing: active.filter((r) => r.status === 'processing').length,
      ready: active.filter((r) => r.status === 'ready' || r.status === 'completed').length,
      approved: active.filter((r) => r.status === 'approved').length,
    }),
    [active]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return active.filter((r) => {
      if (filter === 'pending' && r.status !== 'pending' && r.status !== 'sample_collected') return false;
      if (filter === 'processing' && r.status !== 'processing') return false;
      if (filter === 'ready' && r.status !== 'ready' && r.status !== 'completed') return false;
      if (filter === 'approved' && r.status !== 'approved') return false;
      if (!q) return true;
      return (
        r.testName.toLowerCase().includes(q) ||
        (r.patientName || '').toLowerCase().includes(q) ||
        (r.patientCode || '').toLowerCase().includes(q) ||
        (r.invoiceNumber || '').toLowerCase().includes(q)
      );
    });
  }, [active, filter, search]);

  const tabs: Array<{ id: ReportFilterTab; label: string; count: number }> = [
    { id: 'all', label: tReports(language, 'filterAll'), count: counts.all },
    { id: 'pending', label: tReports(language, 'filterPending'), count: counts.pending },
    { id: 'processing', label: tReports(language, 'filterProcessing'), count: counts.processing },
    { id: 'ready', label: tReports(language, 'filterReady'), count: counts.ready },
    { id: 'approved', label: tReports(language, 'filterApproved'), count: counts.approved },
  ];

  return (
    <div className="space-y-3.5">
      <div>
        <h1 className="text-lg sm:text-xl font-bold text-app-text">{tReports(language, 'reportsTitle')}</h1>
        <p className="text-xs text-app-muted">{tReports(language, 'reportsSubtitle')}</p>
      </div>

      {notice && (
        <p
          role="status"
          className={`p-2.5 rounded-[10px] text-xs font-semibold border border-app-border ${
            notice.isWarn ? 'bg-app-warning-soft text-app-warning' : 'bg-app-success-soft text-app-success'
          }`}
        >
          {notice.text}
        </p>
      )}

      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-11 px-3 rounded-[10px] text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
              filter === tab.id
                ? 'bg-app-accent text-app-on-accent'
                : 'bg-app-card border border-app-border text-app-muted hover:text-app-text'
            }`}
          >
            {tab.label} ({formatGroupedNumber(tab.count, language)})
          </button>
        ))}
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-app-muted absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={tReports(language, 'searchPlaceholder')}
          className="w-full min-h-11 pl-9 pr-3 rounded-[10px] border border-app-border bg-app-card text-sm text-app-text"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="app-card p-8 text-center space-y-2">
          <div className="w-11 h-11 rounded-[12px] bg-app-accent-soft text-app-accent mx-auto flex items-center justify-center">
            <FlaskConical className="w-5 h-5" />
          </div>
          <p className="text-sm text-app-muted">{tReports(language, 'reportsEmpty')}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((report) => (
            <ReportRowCard
              key={report.id}
              language={language}
              report={report}
              actualRole={actualRole}
              centerName={centerName}
              messageTemplates={messageTemplates}
              onNotice={(text, isWarn = false) => setNotice({ text, isWarn })}
            />
          ))}
        </div>
      )}
    </div>
  );
};
