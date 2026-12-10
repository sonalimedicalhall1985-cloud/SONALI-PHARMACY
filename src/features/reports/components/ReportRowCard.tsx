import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, LockOpen, Play } from 'lucide-react';
import type { AppLanguage, LabReportRecord, UserRole } from '../../../types';
import { formatDateDDMMYYYY } from '../../../utils/formatters';
import { QuickSendMessageActions } from '../../messages/components/QuickSendMessageActions';
import type { MessageTemplateConfig } from '../../messages/types';
import { tReports } from '../i18n';
import { startTestProcessingTransaction, updateLabReportStatus } from '../services/labReportService';

interface ReportRowCardProps {
  language: AppLanguage;
  report: LabReportRecord;
  actualRole: UserRole;
  centerName: string;
  messageTemplates?: MessageTemplateConfig;
  onNotice: (text: string, isWarn?: boolean) => void;
}

export const ReportRowCard: React.FC<ReportRowCardProps> = ({
  language,
  report,
  actualRole,
  centerName,
  messageTemplates,
  onNotice,
}) => {
  const [summaryInput, setSummaryInput] = useState(report.resultSummary || '');
  const [busy, setBusy] = useState(false);

  const canLabEdit = actualRole === 'owner' || actualRole === 'lab';
  const isOwner = actualRole === 'owner';
  const isReadyOrDone =
    report.status === 'ready' || report.status === 'approved' || report.status === 'completed';

  const statusTone = isReadyOrDone
    ? 'bg-app-success-soft text-app-success'
    : report.status === 'processing'
    ? 'bg-app-accent-soft text-app-accent'
    : 'bg-app-warning-soft text-app-warning';

  const handleStartProcessing = async () => {
    if (busy || !canLabEdit) return;
    setBusy(true);
    try {
      const { warnings } = await startTestProcessingTransaction({ report, actorRole: actualRole });
      if (warnings.length > 0) {
        onNotice(`${tReports(language, 'kitWarningPrefix')} ${warnings.join(' · ')}`, true);
      } else {
        onNotice(tReports(language, 'kitDeductedTag'));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleStatusUpdate = async (nextStatus: LabReportRecord['status']) => {
    if (busy) return;
    setBusy(true);
    try {
      await updateLabReportStatus({
        report,
        nextStatus,
        resultSummary: nextStatus === 'ready' ? summaryInput : undefined,
        actorRole: actualRole,
      });
      onNotice(`${report.testName} → ${tReports(language, `status_${nextStatus}` as const)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="app-card p-3.5 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-bold text-app-text truncate">{report.testName}</p>
          <p className="text-xs text-app-muted truncate">
            {report.patientName || report.patientCode || report.patientId}
            {report.patientPhone ? ` · ${report.patientPhone}` : ''}
            {report.invoiceNumber ? ` · ${report.invoiceNumber}` : ''}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span className={`px-2 py-0.5 rounded-[8px] text-[11px] font-bold whitespace-nowrap ${statusTone}`}>
            {tReports(language, `status_${report.status}` as const)}
          </span>
          <span className="text-[11px] font-mono text-app-muted">
            {formatDateDDMMYYYY(report.createdDate, language)}
          </span>
        </div>
      </div>

      {report.deductionWarnings && report.deductionWarnings.length > 0 && (
        <div className="p-2 rounded-[8px] bg-app-warning-soft text-app-warning text-xs flex items-start gap-1.5">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>
            {tReports(language, 'kitWarningPrefix')} {report.deductionWarnings.join(' · ')}
          </span>
        </div>
      )}

      {report.resultSummary && report.status !== 'processing' && (
        <p className="text-xs text-app-text bg-app-subtle rounded-[8px] px-2.5 py-1.5">
          {report.resultSummary}
        </p>
      )}

      {canLabEdit && report.status === 'processing' && (
        <input
          type="text"
          value={summaryInput}
          onChange={(e) => setSummaryInput(e.target.value)}
          placeholder={tReports(language, 'resultPlaceholder')}
          className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-xs text-app-text"
        />
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {canLabEdit && (report.status === 'pending' || report.status === 'sample_collected') && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleStartProcessing()}
              className="min-h-11 px-3 rounded-[10px] bg-app-accent text-app-on-accent text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{busy ? tReports(language, 'updatingLabel') : tReports(language, 'startProcessingBtn')}</span>
            </button>
          )}
          {canLabEdit && report.status === 'processing' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleStatusUpdate('ready')}
              className="min-h-11 px-3 rounded-[10px] bg-app-accent text-app-on-accent text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{tReports(language, 'markReadyBtn')}</span>
            </button>
          )}
          {canLabEdit && (report.status === 'ready' || report.status === 'completed') && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleStatusUpdate('approved')}
              className="min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg hover:bg-app-subtle text-xs font-bold text-app-success inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{tReports(language, 'approveBtn')}</span>
            </button>
          )}
          {isOwner && report.status === 'approved' && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleStatusUpdate('ready')}
              className="min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg hover:bg-app-subtle text-xs font-bold text-app-muted inline-flex items-center gap-1.5 whitespace-nowrap disabled:opacity-50 cursor-pointer"
            >
              <LockOpen className="w-3.5 h-3.5" />
              <span>{tReports(language, 'unlockBtn')}</span>
            </button>
          )}
        </div>

        {isReadyOrDone && report.patientPhone && (
          <QuickSendMessageActions
            language={language}
            actorRole={actualRole}
            templateKey="report_ready"
            templates={messageTemplates}
            vars={{
              name: report.patientName || report.patientCode || '-',
              test: report.testName,
              date: formatDateDDMMYYYY(report.createdDate, language),
              center: centerName,
            }}
            patientId={report.patientId !== 'walk_in' ? report.patientId : undefined}
            patientName={report.patientName || report.patientCode || 'Patient'}
            phone={report.patientPhone}
            refType="report"
            refId={report.id}
            onLogged={(msg) => onNotice(msg)}
          />
        )}
      </div>
    </article>
  );
};
