import React from 'react';
import { X } from 'lucide-react';
import { translate } from '../locales';
import type { AppLanguage, AppointmentRecord } from '../types';
import { formatDateDDMMYYYY, formatGroupedNumber } from '../utils/formatters';

interface QueueTvOverlayProps {
  language: AppLanguage;
  selectedDate: string;
  activeCall: AppointmentRecord | null;
  waitingAppointments: AppointmentRecord[];
  nextCandidate: AppointmentRecord | null;
  busyId: string | null;
  isMuted: boolean;
  onCallNext: () => void;
  onRepeatCall: () => void;
  onToggleMute: () => void;
  onClose: () => void;
}

export const QueueTvOverlay: React.FC<QueueTvOverlayProps> = ({
  language,
  selectedDate,
  activeCall,
  waitingAppointments,
  nextCandidate,
  busyId,
  isMuted,
  onCallNext,
  onRepeatCall,
  onToggleMute,
  onClose,
}) => (
  <div className="no-print fixed inset-0 z-50 bg-app-bg text-app-text flex flex-col p-6 sm:p-10 overflow-y-auto">
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-app-border pb-5">
      <div>
        <h2 className="text-2xl sm:text-3xl font-bold text-app-text">
          {translate(language, 'brandFullName')}
        </h2>
        <p className="text-sm text-app-muted">
          {translate(language, 'brandLocation')} · {formatDateDDMMYYYY(selectedDate, language)}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={!nextCandidate || Boolean(busyId)}
          onClick={onCallNext}
          className="min-h-12 px-5 rounded-[12px] bg-app-accent hover:opacity-95 disabled:opacity-50 text-app-on-accent text-sm font-semibold cursor-pointer"
        >
          {translate(language, 'callNextBtn')}
        </button>
        <button
          type="button"
          disabled={!activeCall}
          onClick={onRepeatCall}
          className="min-h-12 px-4 rounded-[12px] border border-app-border bg-app-card text-app-text hover:bg-app-subtle disabled:opacity-50 text-sm font-medium cursor-pointer"
        >
          {translate(language, 'repeatCallBtn')}
        </button>
        <button
          type="button"
          onClick={onToggleMute}
          className="min-h-12 px-4 rounded-[12px] border border-app-border bg-app-card text-app-text hover:bg-app-subtle text-sm font-medium cursor-pointer"
        >
          {isMuted ? translate(language, 'unmuteVoiceBtn') : translate(language, 'muteVoiceBtn')}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="min-h-12 px-4 rounded-[12px] border border-app-border bg-app-card text-app-text hover:bg-app-subtle text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span>{translate(language, 'exitTvModeBtn')}</span>
        </button>
      </div>
    </div>

    <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 pt-8">
      <div className="lg:col-span-2 app-card p-8 sm:p-12 flex flex-col justify-center items-center text-center space-y-6">
        <p className="text-lg font-medium text-app-muted">
          {translate(language, 'nowServingLabel')}
        </p>
        {activeCall ? (
          <>
            <p className="text-7xl sm:text-9xl font-bold font-mono tabular-nums text-app-accent leading-none">
              #{formatGroupedNumber(activeCall.serialNumber, language)}
            </p>
            <p className="text-3xl sm:text-5xl font-bold text-app-text">{activeCall.patientName}</p>
            <p className="text-xl text-app-muted">
              {activeCall.doctorName} · {activeCall.chamberRoom}
            </p>
          </>
        ) : (
          <p className="text-2xl text-app-muted">{translate(language, 'noActiveCallText')}</p>
        )}
      </div>

      <div className="app-card p-6 space-y-4">
        <h3 className="text-lg font-bold text-app-text border-b border-app-border pb-3">
          {translate(language, 'waitingQueueLabel')}
        </h3>
        {waitingAppointments.length === 0 ? (
          <p className="text-sm text-app-muted">{translate(language, 'noRecentActivity')}</p>
        ) : (
          <div className="divide-y divide-app-border">
            {waitingAppointments.slice(0, 8).map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-base font-semibold text-app-text truncate">
                    {item.patientName}
                  </p>
                  <p className="text-xs text-app-muted truncate">
                    {item.doctorName} · {item.chamberRoom}
                  </p>
                </div>
                <span className="text-2xl font-bold font-mono tabular-nums text-app-accent shrink-0">
                  #{formatGroupedNumber(item.serialNumber, language)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  </div>
);
