import React, { useMemo, useState } from 'react';
import { CalendarCheck, Monitor, RotateCcw, Volume2, VolumeX } from 'lucide-react';
import { translate } from '../locales';
import type { ActiveRouteId, AppLanguage, AppointmentRecord, CenterSettings, DoctorRecord, UserRole } from '../types';
import { formatDateDDMMYYYY, formatGroupedNumber, getTodayIsoDate } from '../utils/formatters';
import { announceQueueCall } from '../utils/speech';
import { softDeleteAppointment, toggleAppointmentCheckedIn, updateAppointmentQueueStatus } from '../services/firestoreService';
import type { MessageTemplateConfig } from '../features/messages/types';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { QueueAppointmentRow } from './QueueAppointmentRow';
import { QueueTvOverlay } from './QueueTvOverlay';
import { ThermalSlipModal } from './ThermalSlipModal';

interface QueueViewProps {
  language: AppLanguage;
  actualRole: UserRole;
  doctors: DoctorRecord[];
  appointments: AppointmentRecord[];
  settings: CenterSettings;
  messageTemplates?: MessageTemplateConfig;
  onNavigate: (route: ActiveRouteId) => void;
}

export const QueueView: React.FC<QueueViewProps> = ({
  language, actualRole, doctors, appointments, settings, messageTemplates, onNavigate,
}) => {
  const todayIso = getTodayIsoDate();
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string>('all');
  const [isMuted, setIsMuted] = useState(false);
  const [tvModeOpen, setTvModeOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [printTarget, setPrintTarget] = useState<AppointmentRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AppointmentRecord | null>(null);

  const canModify = actualRole === 'owner' || actualRole === 'reception';
  const isToday = selectedDate === todayIso;
  const isFutureDate = selectedDate > todayIso;

  const filteredAppointments = useMemo(() => (
    appointments
      .filter((a) => !a.isDeleted && a.status !== 'cancelled' && a.appointmentDate === selectedDate && (selectedDoctorId === 'all' || a.doctorId === selectedDoctorId))
      .sort((a, b) => a.serialNumber - b.serialNumber)
  ), [appointments, selectedDate, selectedDoctorId]);

  const activeCall = useMemo(() => {
    const calledList = filteredAppointments.filter((a) => a.status === 'called');
    if (calledList.length === 0) return null;
    return calledList.sort((a, b) => (b.calledAtIso || '').localeCompare(a.calledAtIso || ''))[0];
  }, [filteredAppointments]);

  const waitingAppointments = useMemo(() => (
    [...filteredAppointments.filter((a) => a.status === 'checked_in'), ...filteredAppointments.filter((a) => a.status === 'booked')]
  ), [filteredAppointments]);

  const nextCandidate = waitingAppointments[0] ?? null;

  const announce = (appt: AppointmentRecord) => announceQueueCall({
    serialNumber: appt.serialNumber,
    patientName: appt.patientName,
    doctorName: appt.doctorName,
    chamberRoom: appt.chamberRoom,
    language,
    muted: isMuted,
  });

  const handleCallNext = async () => {
    if (!nextCandidate || busyId) return;
    setBusyId(nextCandidate.id);
    try {
      await updateAppointmentQueueStatus({ appointment: nextCandidate, status: 'called' });
      announce(nextCandidate);
    } finally {
      setBusyId(null);
    }
  };

  const handleRepeatCall = () => {
    if (activeCall) announce(activeCall);
  };

  const handleStatusChange = async (appt: AppointmentRecord, status: AppointmentRecord['status']) => {
    if (busyId) return;
    setBusyId(appt.id);
    try {
      await updateAppointmentQueueStatus({ appointment: appt, status });
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleCheckedIn = async (appt: AppointmentRecord) => {
    if (!canModify || !isToday || busyId) return;
    setBusyId(appt.id);
    try {
      await toggleAppointmentCheckedIn({ appointment: appt, checkedIn: !appt.checkedIn });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-app-text">{translate(language, 'queueTitle')}</h1>
          <p className="text-base text-app-muted">{translate(language, 'queueSubtitle')}</p>
        </div>
        <button type="button" onClick={() => setTvModeOpen(true)}
          className="min-h-12 px-4 rounded-[12px] border border-app-border bg-app-card text-app-text hover:bg-app-subtle text-sm font-medium inline-flex items-center gap-2 whitespace-nowrap cursor-pointer">
          <Monitor className="w-4 h-4 text-app-accent" aria-hidden="true" />
          <span>{translate(language, 'tvModeBtn')}</span>
        </button>
      </div>

      <section className="app-card p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="queue-doctor-filter" className="block text-xs font-medium text-app-muted">{translate(language, 'selectDoctorLabel')}</label>
          <select id="queue-doctor-filter" value={selectedDoctorId} onChange={(e) => setSelectedDoctorId(e.target.value)}
            className="w-full min-h-12 px-3.5 rounded-[12px] border border-app-border bg-app-bg text-sm text-app-text focus:outline-none focus:ring-2 focus:ring-app-accent">
            <option value="all">{translate(language, 'allDoctorsOption')}</option>
            {doctors.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.chamberRoom})</option>)}
          </select>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="queue-date-filter" className="block text-xs font-medium text-app-muted">
            {translate(language, 'appointmentDateLabel')} ({formatDateDDMMYYYY(selectedDate, language)})
          </label>
          <input id="queue-date-filter" type="date" value={selectedDate} onChange={(e) => setSelectedDate(e.target.value || todayIso)}
            className="w-full min-h-12 px-3.5 rounded-[12px] border border-app-border bg-app-bg text-sm font-mono text-app-text focus:outline-none focus:ring-2 focus:ring-app-accent" />
        </div>
      </section>

      <section className="app-card p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-app-muted">{translate(language, 'nowServingLabel')}</p>
            {activeCall ? (
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-3xl sm:text-4xl font-bold font-mono tabular-nums text-app-accent">
                  #{formatGroupedNumber(activeCall.serialNumber, language)}
                </span>
                <span className="text-base sm:text-lg font-bold text-app-text">{activeCall.patientName}</span>
                <span className="text-xs text-app-muted">{activeCall.doctorName} · {activeCall.chamberRoom}</span>
              </div>
            ) : (
              <p className="text-base font-medium text-app-muted">{translate(language, 'noActiveCallText')}</p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={!nextCandidate || Boolean(busyId)} onClick={() => void handleCallNext()}
              className="min-h-11 px-5 rounded-[12px] bg-app-accent hover:opacity-95 disabled:opacity-50 text-app-on-accent text-sm font-semibold cursor-pointer">
              {translate(language, 'callNextBtn')}
            </button>
            <button type="button" disabled={!activeCall} onClick={handleRepeatCall}
              className="min-h-11 px-4 rounded-[12px] border border-app-border bg-app-bg text-app-text hover:bg-app-subtle disabled:opacity-50 text-sm font-medium inline-flex items-center gap-2 cursor-pointer">
              <RotateCcw className="w-4 h-4" />
              <span>{translate(language, 'repeatCallBtn')}</span>
            </button>
            <button type="button" onClick={() => setIsMuted((p) => !p)}
              className="min-h-11 px-4 rounded-[12px] border border-app-border bg-app-bg text-app-text hover:bg-app-subtle text-sm font-medium inline-flex items-center gap-2 cursor-pointer">
              {isMuted ? <VolumeX className="w-4 h-4 text-app-danger" /> : <Volume2 className="w-4 h-4 text-app-accent" />}
              <span>{isMuted ? translate(language, 'unmuteVoiceBtn') : translate(language, 'muteVoiceBtn')}</span>
            </button>
          </div>
        </div>
        {!isToday && (
          <p className="text-xs font-medium text-app-warning">
            {translate(language, 'checkInTodayOnlyHint')}
            {isFutureDate ? ` · ${translate(language, 'paymentDueOnLabel')} ${formatDateDDMMYYYY(selectedDate, language)}` : ''}
          </p>
        )}
      </section>

      {filteredAppointments.length === 0 ? (
        <div className="app-card p-6 sm:p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-[14px] bg-app-accent-soft text-app-accent mx-auto flex items-center justify-center"><CalendarCheck className="w-6 h-6" /></div>
          <p className="text-base font-semibold text-app-text">{translate(language, 'queueEmptyTitle')}</p>
          <p className="text-sm text-app-muted">{translate(language, 'queueEmptyDesc')}</p>
          {canModify && (
            <button type="button" onClick={() => onNavigate('new-patient')} className="min-h-12 px-5 rounded-[12px] bg-app-accent hover:opacity-95 text-app-on-accent text-sm font-semibold cursor-pointer">
              {translate(language, 'navNewPatient')}
            </button>
          )}
        </div>
      ) : (
        <div className="app-card divide-y divide-app-border overflow-hidden">
          {filteredAppointments.map((appt) => (
            <QueueAppointmentRow
              key={appt.id}
              language={language}
              actorRole={actualRole}
              centerName={settings.centerName}
              messageTemplates={messageTemplates}
              appt={appt}
              todayIso={todayIso}
              isToday={isToday}
              canModify={canModify}
              isBusy={busyId === appt.id}
              onToggleCheckedIn={(a) => void handleToggleCheckedIn(a)}
              onStatusChange={(a, st) => void handleStatusChange(a, st)}
              onPrint={setPrintTarget}
              onDelete={setDeleteTarget}
            />
          ))}
        </div>
      )}

      {tvModeOpen && (
        <QueueTvOverlay
          language={language}
          selectedDate={selectedDate}
          activeCall={activeCall}
          waitingAppointments={waitingAppointments}
          nextCandidate={nextCandidate}
          busyId={busyId}
          isMuted={isMuted}
          onCallNext={() => void handleCallNext()}
          onRepeatCall={handleRepeatCall}
          onToggleMute={() => setIsMuted((p) => !p)}
          onClose={() => setTvModeOpen(false)}
        />
      )}

      <ThermalSlipModal language={language} appointment={printTarget} settings={settings} onClose={() => setPrintTarget(null)} />
      <ConfirmDeleteModal
        language={language}
        open={Boolean(deleteTarget)}
        message={translate(language, 'confirmDeleteAppointmentMsg')}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await softDeleteAppointment({ appointment: deleteTarget, actorRole: actualRole });
          setDeleteTarget(null);
        }}
      />
    </div>
  );
};
