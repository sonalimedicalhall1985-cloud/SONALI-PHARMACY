import React, { useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { translate } from '../locales';
import type { AppLanguage, DoctorRecord, WeekdayKey, WeeklySchedule } from '../types';
import { formatDateDDMMYYYY } from '../utils/formatters';

export const WEEKDAYS: WeekdayKey[] = ['sat', 'sun', 'mon', 'tue', 'wed', 'thu', 'fri'];

interface DoctorScheduleInputsProps {
  language: AppLanguage;
  weeklySchedule: WeeklySchedule;
  holidays: string[];
  clashingDoctors: DoctorRecord[];
  onToggleDay: (day: WeekdayKey) => void;
  onAddHoliday: (isoDate: string) => void;
  onRemoveHoliday: (isoDate: string) => void;
}

export const DoctorScheduleInputs: React.FC<DoctorScheduleInputsProps> = ({
  language,
  weeklySchedule,
  holidays,
  clashingDoctors,
  onToggleDay,
  onAddHoliday,
  onRemoveHoliday,
}) => {
  const [holidayInput, setHolidayInput] = useState('');

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <span className="block text-sm font-medium text-app-text">
          {translate(language, 'doctorWeeklyScheduleLabel')}
        </span>
        <div className="flex flex-wrap gap-2">
          {WEEKDAYS.map((day) => (
            <button
              key={day}
              type="button"
              onClick={() => onToggleDay(day)}
              className={`min-h-11 px-4 rounded-[12px] border text-sm font-semibold cursor-pointer ${
                weeklySchedule[day]
                  ? 'border-app-accent bg-app-accent-soft text-app-accent'
                  : 'border-app-border bg-app-bg text-app-muted'
              }`}
            >
              {translate(language, `day_${day}` as const)}
            </button>
          ))}
        </div>
      </div>

      {clashingDoctors.length > 0 && (
        <div
          role="alert"
          className="rounded-[12px] border border-app-warning/40 bg-app-warning-soft p-4 flex items-start gap-3 text-sm"
        >
          <AlertTriangle className="w-5 h-5 text-app-warning shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-app-text">{translate(language, 'chamberClashWarningTitle')}</p>
            <p className="text-xs text-app-muted">
              {translate(language, 'chamberClashWarningBody')}{' '}
              {clashingDoctors.map((d) => `${d.name} (${d.chamberRoom})`).join(', ')}
            </p>
          </div>
        </div>
      )}

      <div className="space-y-2">
        <label htmlFor="doc-holiday-input" className="block text-sm font-medium text-app-text">
          {translate(language, 'doctorHolidaysLabel')}
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <input
            id="doc-holiday-input"
            type="date"
            value={holidayInput}
            onChange={(e) => setHolidayInput(e.target.value)}
            className="min-h-11 px-3.5 rounded-[12px] border border-app-border bg-app-bg text-sm font-mono text-app-text"
          />
          <button
            type="button"
            onClick={() => {
              if (!holidayInput) return;
              onAddHoliday(holidayInput);
              setHolidayInput('');
            }}
            className="min-h-11 px-4 rounded-[12px] border border-app-border bg-app-bg text-sm font-medium text-app-text hover:bg-app-subtle cursor-pointer"
          >
            {translate(language, 'addHolidayBtn')}
          </button>
        </div>
        {holidays.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {holidays.map((h) => (
              <button
                key={h}
                type="button"
                onClick={() => onRemoveHoliday(h)}
                className="min-h-10 px-3 rounded-[12px] border border-app-border bg-app-subtle text-xs font-mono text-app-text inline-flex items-center gap-2 cursor-pointer"
              >
                <span>{formatDateDDMMYYYY(h, language)}</span>
                <X className="w-3.5 h-3.5 text-app-danger" />
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
