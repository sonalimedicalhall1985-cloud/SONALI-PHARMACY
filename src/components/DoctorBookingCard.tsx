import React, { useMemo, useState } from 'react';
import { AlertTriangle, Calendar, Clock, Stethoscope } from 'lucide-react';
import { translate } from '../locales';
import type {
  AppLanguage,
  AppointmentRecord,
  DoctorRecord,
  PatientVisitType,
  UserRole,
} from '../types';
import {
  findNextAvailableDate,
  getDoctorFees,
  isDoctorAvailableOnDate,
} from '../utils/doctorSchedule';
import {
  formatCurrency,
  formatDateDDMMYYYY,
  formatGroupedNumber,
  getTodayIsoDate,
} from '../utils/formatters';
import { VisitTypeSelector } from './VisitTypeSelector';

interface DoctorBookingCardProps {
  language: AppLanguage;
  actualRole: UserRole;
  doctors: DoctorRecord[];
  appointments: AppointmentRecord[];
  selectedDoctorId: string;
  appointmentDate: string;
  effectiveVisitType: PatientVisitType;
  detectedVisitType: PatientVisitType;
  lastVisitDate: string | null;
  doctorError?: string;
  onSelectDoctor: (doctorId: string) => void;
  onChangeDate: (isoDate: string) => void;
  onChangeVisitType: (visitType: PatientVisitType) => void;
  onNavigateDoctors: () => void;
}

export const DoctorBookingCard: React.FC<DoctorBookingCardProps> = ({
  language,
  actualRole,
  doctors,
  appointments,
  selectedDoctorId,
  appointmentDate,
  effectiveVisitType,
  detectedVisitType,
  lastVisitDate,
  doctorError,
  onSelectDoctor,
  onChangeDate,
  onChangeVisitType,
  onNavigateDoctors,
}) => {
  const todayIso = getTodayIsoDate();
  const [showDatePicker, setShowDatePicker] = useState(false);

  const selectedDoctor = useMemo(
    () => doctors.find((d) => d.id === selectedDoctorId) ?? null,
    [doctors, selectedDoctorId]
  );

  const nextSerial = useMemo(() => {
    if (!selectedDoctor) return 1;
    const sameDay = appointments.filter(
      (a) =>
        !a.isDeleted &&
        a.status !== 'cancelled' &&
        a.doctorId === selectedDoctor.id &&
        a.appointmentDate === appointmentDate
    );
    return sameDay.reduce((max, item) => (item.serialNumber > max ? item.serialNumber : max), 0) + 1;
  }, [selectedDoctor, appointments, appointmentDate]);

  const isDateAvailable = selectedDoctor
    ? isDoctorAvailableOnDate(selectedDoctor, appointmentDate)
    : true;

  const nextAvailableSuggestion = useMemo(() => {
    if (!selectedDoctor || isDateAvailable) return null;
    return findNextAvailableDate(selectedDoctor, appointmentDate);
  }, [selectedDoctor, isDateAvailable, appointmentDate]);

  const fees = selectedDoctor ? getDoctorFees(selectedDoctor) : { newFee: 0, oldFee: 0 };
  const isFutureDate = appointmentDate > todayIso;

  if (doctors.length === 0) {
    return (
      <section className="app-card p-5 sm:p-6 text-center space-y-3">
        <div className="w-12 h-12 rounded-[14px] bg-app-accent-soft text-app-accent mx-auto flex items-center justify-center">
          <Stethoscope className="w-6 h-6" aria-hidden="true" />
        </div>
        <p className="text-base font-semibold text-app-text">{translate(language, 'noDoctorsAvailableTitle')}</p>
        <p className="text-xs text-app-muted">{translate(language, 'noDoctorsAvailableDesc')}</p>
        {actualRole === 'owner' && (
          <button type="button" onClick={onNavigateDoctors}
            className="min-h-12 px-5 rounded-[12px] bg-app-accent hover:opacity-95 text-app-on-accent text-sm font-semibold cursor-pointer">
            {translate(language, 'goToDoctorsBtn')}
          </button>
        )}
      </section>
    );
  }

  return (
    <section className="app-card p-5 sm:p-6 space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="reg-doctor" className="block text-sm font-semibold text-app-text">
          {translate(language, 'selectDoctorLabel')} *
        </label>
        <select
          id="reg-doctor"
          value={selectedDoctorId}
          onChange={(e) => {
            setShowDatePicker(false);
            onSelectDoctor(e.target.value);
          }}
          className={`w-full min-h-12 px-3.5 rounded-[12px] border bg-app-bg text-sm font-medium text-app-text focus:outline-none focus:ring-2 focus:ring-app-accent ${
            doctorError ? 'border-app-danger' : 'border-app-border'
          }`}
        >
          <option value="">{translate(language, 'selectDoctorPlaceholder')}</option>
          {doctors.map((doc) => (
            <option key={doc.id} value={doc.id}>
              {doc.name} — {doc.speciality} ({doc.chamberRoom})
            </option>
          ))}
        </select>
        {doctorError && <p className="text-xs font-medium text-app-danger">{doctorError}</p>}
      </div>

      {selectedDoctor && (
        <div className="space-y-3 pt-1">
          <div className="rounded-[12px] border border-app-border bg-app-subtle p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
            <div className="space-y-0.5">
              <p className="text-xs text-app-muted flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-app-accent shrink-0" />
                <span>{translate(language, 'doctorChamberLabel')}: {selectedDoctor.chamberRoom}</span>
              </p>
              {selectedDoctor.chamberTime && (
                <p className="text-xs font-semibold text-app-text">{selectedDoctor.chamberTime}</p>
              )}
              <p className="text-xs font-mono text-app-muted">
                {translate(language, 'newFeeShort')}: {formatCurrency(fees.newFee, language)} ·{' '}
                {translate(language, 'oldFeeShort')}: {formatCurrency(fees.oldFee, language)}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-app-muted flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-app-accent shrink-0" />
                <span>{translate(language, 'nextAvailableDateLabel')}</span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-mono font-bold text-app-text">
                  {formatDateDDMMYYYY(appointmentDate, language)}
                </span>
                <button type="button" onClick={() => setShowDatePicker((p) => !p)}
                  className="text-xs font-semibold text-app-accent underline underline-offset-2 cursor-pointer">
                  {showDatePicker ? translate(language, 'hideDateEditLink') : translate(language, 'changeDateLink')}
                </button>
              </div>
              {showDatePicker && (
                <input type="date" value={appointmentDate} onChange={(e) => onChangeDate(e.target.value || todayIso)}
                  className="mt-1 w-full min-h-10 px-3 rounded-[10px] border border-app-border bg-app-bg text-xs font-mono text-app-text" />
              )}
            </div>

            <div className="sm:text-right space-y-0.5">
              <p className="text-xs text-app-muted">{translate(language, 'doctorNextSerial')}</p>
              <p className="text-xl font-bold font-mono tabular-nums text-app-accent">
                #{formatGroupedNumber(nextSerial, language)}
              </p>
            </div>
          </div>

          {!isDateAvailable && (
            <div role="alert" className="rounded-[12px] border border-app-danger/40 bg-app-danger-soft p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 text-app-danger font-medium">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  {nextAvailableSuggestion
                    ? `${translate(language, 'noChamberOnDateNotice')} ${formatDateDDMMYYYY(nextAvailableSuggestion, language)}`
                    : translate(language, 'noChamberScheduledHint')}
                </span>
              </div>
              {nextAvailableSuggestion && (
                <button type="button" onClick={() => onChangeDate(nextAvailableSuggestion)}
                  className="min-h-9 px-3 rounded-[10px] bg-app-accent text-app-on-accent font-semibold cursor-pointer">
                  {translate(language, 'useNextAvailableBtn')}
                </button>
              )}
            </div>
          )}

          {isFutureDate && isDateAvailable && (
            <p className="rounded-[10px] border border-app-warning/40 bg-app-warning-soft px-3 py-2 text-xs font-medium text-app-text">
              {translate(language, 'paymentDueOnLabel')}{' '}
              <span className="font-mono font-bold">{formatDateDDMMYYYY(appointmentDate, language)}</span> ·{' '}
              {translate(language, 'futureSerialCashBookHint')}
            </p>
          )}

          <VisitTypeSelector
            language={language}
            newFee={fees.newFee}
            oldFee={fees.oldFee}
            effectiveVisitType={effectiveVisitType}
            detectedVisitType={detectedVisitType}
            lastVisitDate={lastVisitDate}
            onChangeVisitType={onChangeVisitType}
          />
        </div>
      )}
    </section>
  );
};
