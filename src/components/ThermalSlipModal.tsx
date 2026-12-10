import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { Printer, Receipt, X } from 'lucide-react';
import { translate } from '../locales';
import type { AppLanguage, AppointmentRecord, CenterSettings } from '../types';
import {
  formatCurrency,
  formatDateDDMMYYYY,
  formatGroupedNumber,
  formatTime12Hour,
  getTodayIsoDate,
} from '../utils/formatters';

interface ThermalSlipModalProps {
  language: AppLanguage;
  appointment: AppointmentRecord | null;
  settings: CenterSettings;
  onClose: () => void;
  onContinueToBilling?: () => void;
}

export const ThermalSlipModal: React.FC<ThermalSlipModalProps> = ({
  language,
  appointment,
  settings,
  onClose,
  onContinueToBilling,
}) => {
  const [paperWidth, setPaperWidth] = useState<'58mm' | '80mm'>('58mm');

  if (!appointment) return null;

  const slipTime = appointment.createdAtIso ? new Date(appointment.createdAtIso) : new Date();
  const isFutureSerial = appointment.appointmentDate > getTodayIsoDate();

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 overflow-y-auto print:static print:inset-auto print:block print:bg-white print:p-0">
      <div className="w-full max-w-md app-card p-5 space-y-4 app-float print:border-0 print:p-0 print:bg-white print:shadow-none print:max-w-none">
        <div className="no-print flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-app-text">
            {translate(language, 'slipTitle')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={translate(language, 'close')}
            className="min-h-12 min-w-12 rounded-[12px] flex items-center justify-center text-app-muted hover:bg-app-subtle cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="no-print grid grid-cols-2 gap-2">
          {(['58mm', '80mm'] as const).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setPaperWidth(w)}
              className={`min-h-12 rounded-[12px] border text-sm font-semibold cursor-pointer transition-colors duration-150 ${
                paperWidth === w
                  ? 'border-app-accent bg-app-accent-soft text-app-accent'
                  : 'border-app-border bg-app-bg text-app-muted hover:text-app-text'
              }`}
            >
              {translate(language, w === '58mm' ? 'slipWidth58' : 'slipWidth80')}
            </button>
          ))}
        </div>

        <div className="flex justify-center bg-app-subtle rounded-[12px] p-4 print:p-0 print:bg-white">
          <div
            className={`print-only-slip bg-white text-black font-mono border border-dashed border-neutral-400 p-4 space-y-3 print:border-0 print:p-1 ${
              paperWidth === '58mm' ? 'w-[58mm] slip-58mm text-xs' : 'w-[80mm] slip-80mm text-sm'
            }`}
          >
            <div className="text-center space-y-0.5 border-b border-dashed border-neutral-400 pb-2">
              <p className="font-bold text-sm leading-tight">
                {translate(language, 'brandFullName')}
              </p>
              <p className="text-xs leading-snug">{settings.address}</p>
              {settings.helplinePhone && (
                <p className="text-xs">
                  {translate(language, 'helplineLabel')}: {settings.helplinePhone}
                </p>
              )}
            </div>

            <div className="text-center py-2 border-b border-dashed border-neutral-400">
              <p className="text-xs uppercase tracking-wide">
                {translate(language, 'slipSerialLabel')}
              </p>
              <p className="text-4xl font-bold tabular-nums leading-none mt-1">
                #{formatGroupedNumber(appointment.serialNumber, language)}
              </p>
              {appointment.patientVisitType && (
                <p className="text-xs font-bold mt-1">
                  [{translate(language, `visitType_${appointment.patientVisitType}` as const)}]
                </p>
              )}
            </div>

            <div className="space-y-1 text-xs leading-relaxed border-b border-dashed border-neutral-400 pb-2">
              <div className="flex justify-between gap-2">
                <span>{translate(language, 'slipPatientIdLabel')}:</span>
                <span className="font-bold">{appointment.patientCode}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>{translate(language, 'patientNameLabel')}:</span>
                <span className="font-semibold text-right">{appointment.patientName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>{translate(language, 'patientMobileLabel')}:</span>
                <span>{appointment.patientPhone}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>{translate(language, 'doctorNameLabel')}:</span>
                <span className="font-semibold text-right">{appointment.doctorName}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span>{translate(language, 'doctorChamberLabel')}:</span>
                <span>{appointment.chamberRoom}</span>
              </div>
              {appointment.chamberTime && (
                <div className="flex justify-between gap-2">
                  <span>{translate(language, 'doctorChamberTimeLabel')}:</span>
                  <span>{appointment.chamberTime}</span>
                </div>
              )}
              <div className="flex justify-between gap-2">
                <span>{translate(language, 'doctorFeeLabel')}:</span>
                <span className="font-bold">
                  {formatCurrency(appointment.consultationFee, language)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span>{translate(language, 'slipDateLabel')}:</span>
                <span>
                  {formatDateDDMMYYYY(appointment.appointmentDate, language)} ·{' '}
                  {formatTime12Hour(slipTime, language)}
                </span>
              </div>
            </div>

            {isFutureSerial && (
              <p className="text-center text-xs font-bold border border-neutral-600 py-1 px-1">
                {translate(language, 'paymentDueOnLabel')}{' '}
                {formatDateDDMMYYYY(appointment.appointmentDate, language)}
              </p>
            )}

            <p className="text-center text-xs leading-snug pt-0.5">
              {translate(language, 'slipFooterNote')}
            </p>
          </div>
        </div>

        <div className="no-print flex flex-col sm:flex-row gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 min-h-12 px-4 rounded-[12px] bg-app-accent hover:opacity-95 text-app-on-accent text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            <span>{translate(language, 'printSlipBtn')}</span>
          </button>

          {onContinueToBilling && (
            <button
              type="button"
              onClick={onContinueToBilling}
              className="flex-1 min-h-12 px-4 rounded-[12px] border border-app-border bg-app-bg text-app-text hover:bg-app-subtle text-sm font-medium flex items-center justify-center gap-2 cursor-pointer"
            >
              <Receipt className="w-4 h-4 text-app-accent" aria-hidden="true" />
              <span>{translate(language, 'goToBillingBtn')}</span>
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
