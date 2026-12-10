import React from 'react';
import { CheckCircle2, Printer, SkipForward, Trash2 } from 'lucide-react';
import { translate } from '../locales';
import type { AppLanguage, AppointmentRecord, UserRole } from '../types';
import { formatCurrency, formatDateDDMMYYYY, formatGroupedNumber } from '../utils/formatters';
import { QuickSendMessageActions } from '../features/messages/components/QuickSendMessageActions';
import type { MessageTemplateConfig } from '../features/messages/types';

interface QueueAppointmentRowProps {
  language: AppLanguage;
  actorRole: UserRole;
  centerName: string;
  messageTemplates?: MessageTemplateConfig;
  appt: AppointmentRecord;
  todayIso: string;
  isToday: boolean;
  canModify: boolean;
  isBusy: boolean;
  onToggleCheckedIn: (appt: AppointmentRecord) => void;
  onStatusChange: (appt: AppointmentRecord, status: AppointmentRecord['status']) => void;
  onPrint: (appt: AppointmentRecord) => void;
  onDelete: (appt: AppointmentRecord) => void;
}

export const QueueAppointmentRow: React.FC<QueueAppointmentRowProps> = ({
  language, actorRole, centerName, messageTemplates, appt, todayIso, isToday, canModify, isBusy,
  onToggleCheckedIn, onStatusChange, onPrint, onDelete,
}) => {
  const apptFuture = appt.appointmentDate > todayIso;

  return (
    <div className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div className="flex items-start gap-4">
        <div className="min-w-14 min-h-14 rounded-[12px] border border-app-border bg-app-subtle flex flex-col items-center justify-center px-2">
          <span className="text-xs text-app-muted">{translate(language, 'serialPrefix')}</span>
          <span className="text-lg font-bold font-mono tabular-nums text-app-text">
            #{formatGroupedNumber(appt.serialNumber, language)}
          </span>
        </div>
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-bold text-app-text">{appt.patientName}</span>
            <span className="text-xs font-mono text-app-muted">{appt.patientCode}</span>
            {appt.patientVisitType && (
              <span className="text-xs font-semibold text-app-accent">
                ({translate(language, `visitType_${appt.patientVisitType}` as const)})
              </span>
            )}
          </div>
          <p className="text-xs text-app-muted">
            {appt.doctorName} · {appt.chamberRoom} ·{' '}
            <span className="font-mono text-app-text">{formatCurrency(appt.consultationFee, language)}</span>
            {apptFuture ? ` · ${translate(language, 'paymentDueOnLabel')} ${formatDateDDMMYYYY(appt.appointmentDate, language)}` : ''}
          </p>
          <p className="text-xs font-semibold text-app-accent">
            {translate(language, `status_${appt.status}` as const)} · {appt.patientPhone}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {canModify && (
          <button type="button" disabled={!isToday || isBusy} onClick={() => onToggleCheckedIn(appt)}
            className={`min-h-11 px-3.5 rounded-[12px] border text-xs font-semibold cursor-pointer disabled:opacity-45 ${
              appt.checkedIn ? 'border-app-accent bg-app-accent-soft text-app-accent' : 'border-app-border bg-app-bg text-app-text'
            }`}>
            {translate(language, 'checkedInLabel')}
          </button>
        )}
        {appt.status !== 'done' && (
          <button type="button" disabled={isBusy} onClick={() => onStatusChange(appt, 'done')}
            className="min-h-11 px-3.5 rounded-[12px] border border-app-border bg-app-bg text-xs font-semibold text-app-text hover:bg-app-subtle inline-flex items-center gap-1.5 cursor-pointer">
            <CheckCircle2 className="w-4 h-4 text-app-success" />
            <span>{translate(language, 'doneBtn')}</span>
          </button>
        )}
        {appt.status !== 'skipped' && appt.status !== 'done' && (
          <button type="button" disabled={isBusy} onClick={() => onStatusChange(appt, 'skipped')}
            className="min-h-11 px-3.5 rounded-[12px] border border-app-border bg-app-bg text-xs font-semibold text-app-text hover:bg-app-subtle inline-flex items-center gap-1.5 cursor-pointer">
            <SkipForward className="w-4 h-4" />
            <span>{translate(language, 'skipBtn')}</span>
          </button>
        )}
        <button type="button" onClick={() => onPrint(appt)}
          className="min-h-11 px-3.5 rounded-[12px] border border-app-border bg-app-bg text-xs font-semibold text-app-text hover:bg-app-subtle inline-flex items-center gap-1.5 cursor-pointer">
          <Printer className="w-4 h-4 text-app-accent" />
          <span>{translate(language, 'printSlipBtn')}</span>
        </button>
        <QuickSendMessageActions
          language={language}
          actorRole={actorRole}
          templateKey={apptFuture ? 'visit_reminder' : 'serial_confirm'}
          templates={messageTemplates}
          vars={{
            name: appt.patientName,
            serial: appt.serialNumber,
            date: formatDateDDMMYYYY(appt.appointmentDate, language),
            time: appt.chamberTime || '',
            doctor: appt.doctorName,
            center: centerName,
          }}
          patientId={appt.patientId}
          patientName={appt.patientName}
          phone={appt.patientPhone}
          refType="serial"
          refId={appt.id}
        />
        {canModify && (
          <button type="button" onClick={() => onDelete(appt)} aria-label={translate(language, 'deleteAction')}
            className="min-h-11 min-w-11 rounded-[12px] border border-app-border bg-app-bg text-app-danger hover:bg-app-danger-soft flex items-center justify-center cursor-pointer">
            <Trash2 className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
