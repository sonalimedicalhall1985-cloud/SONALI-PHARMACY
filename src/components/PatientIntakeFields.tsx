import React from 'react';
import { UserCheck } from 'lucide-react';
import { translate } from '../locales';
import type { AppLanguage, GenderOption, PatientRecord } from '../types';
import { formatGroupedNumber, sanitizeIntegerInput } from '../utils/formatters';

export interface IntakeFormErrors {
  phone?: string;
  name?: string;
  age?: string;
  gender?: string;
  doctor?: string;
}

interface PatientIntakeFieldsProps {
  language: AppLanguage;
  phone: string;
  name: string;
  age: string;
  gender: GenderOption | '';
  address: string;
  existingPatient: PatientRecord | null;
  matchedByPhone: PatientRecord | null;
  errors: IntakeFormErrors;
  onPhoneChange: (digits: string) => void;
  onNameChange: (val: string) => void;
  onAgeChange: (val: string) => void;
  onGenderChange: (g: GenderOption) => void;
  onAddressChange: (val: string) => void;
  onPrefillExisting: (patient: PatientRecord) => void;
  onClearExisting: () => void;
}

export const PatientIntakeFields: React.FC<PatientIntakeFieldsProps> = ({
  language, phone, name, age, gender, address, existingPatient, matchedByPhone, errors,
  onPhoneChange, onNameChange, onAgeChange, onGenderChange, onAddressChange,
  onPrefillExisting, onClearExisting,
}) => (
  <div className="space-y-4">
    {existingPatient && (
      <div className="rounded-[12px] border border-app-border bg-app-subtle p-3.5 flex flex-wrap items-center justify-between gap-2 text-sm">
        <div className="flex items-center gap-2">
          <UserCheck className="w-4 h-4 text-app-accent shrink-0" />
          <span className="font-medium text-app-text">{translate(language, 'prefilledBadgeText')}:</span>
          <span className="font-mono font-bold text-app-accent">{existingPatient.patientCode}</span>
        </div>
        <button type="button" onClick={onClearExisting}
          className="min-h-10 px-3 text-xs font-semibold text-app-accent underline underline-offset-2 cursor-pointer">
          {translate(language, 'clearExistingBtn')}
        </button>
      </div>
    )}

    {matchedByPhone && (
      <div className="rounded-[12px] border border-app-warning/40 bg-app-warning-soft p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-0.5 text-sm">
          <p className="font-semibold text-app-text">{translate(language, 'existingPatientFoundTitle')}</p>
          <p className="text-xs text-app-muted font-mono">
            {matchedByPhone.patientCode} · {matchedByPhone.name} ·{' '}
            {formatGroupedNumber(matchedByPhone.age, language)} ·{' '}
            {translate(language, `gender_${matchedByPhone.gender}` as const)}
          </p>
        </div>
        <button type="button" onClick={() => onPrefillExisting(matchedByPhone)}
          className="min-h-11 px-4 rounded-[12px] border border-app-border bg-app-card text-app-text hover:bg-app-subtle text-sm font-semibold whitespace-nowrap cursor-pointer">
          {translate(language, 'prefillExistingBtn')}
        </button>
      </div>
    )}

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      <div className="space-y-1.5">
        <label htmlFor="reg-mobile" className="block text-sm font-medium text-app-text">
          {translate(language, 'patientMobileLabel')} *
        </label>
        <input id="reg-mobile" type="tel" inputMode="numeric" maxLength={11} value={phone}
          onChange={(e) => onPhoneChange(e.target.value.replace(/\D/g, '').slice(0, 11))}
          placeholder={translate(language, 'patientMobilePlaceholder')}
          className={`w-full min-h-12 px-3.5 rounded-[12px] border bg-app-bg text-sm font-mono text-app-text focus:outline-none focus:ring-2 focus:ring-app-accent ${
            errors.phone ? 'border-app-danger' : 'border-app-border'
          }`} />
        {errors.phone && <p className="text-xs font-medium text-app-danger">{errors.phone}</p>}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="reg-name" className="block text-sm font-medium text-app-text">
          {translate(language, 'patientNameLabel')} *
        </label>
        <input id="reg-name" type="text" disabled={Boolean(existingPatient)} value={name}
          onChange={(e) => onNameChange(e.target.value)}
          placeholder={translate(language, 'patientNamePlaceholder')}
          className={`w-full min-h-12 px-3.5 rounded-[12px] border bg-app-bg text-sm text-app-text disabled:opacity-70 focus:outline-none focus:ring-2 focus:ring-app-accent ${
            errors.name ? 'border-app-danger' : 'border-app-border'
          }`} />
        {errors.name && <p className="text-xs font-medium text-app-danger">{errors.name}</p>}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="reg-age" className="block text-sm font-medium text-app-text">
          {translate(language, 'patientAgeLabel')} *
        </label>
        <input id="reg-age" type="text" inputMode="numeric" disabled={Boolean(existingPatient)} value={age}
          onChange={(e) => onAgeChange(sanitizeIntegerInput(e.target.value))}
          placeholder={translate(language, 'patientAgePlaceholder')}
          className={`w-full min-h-12 px-3.5 rounded-[12px] border bg-app-bg text-sm font-mono tabular-nums text-app-text disabled:opacity-70 focus:outline-none focus:ring-2 focus:ring-app-accent ${
            errors.age ? 'border-app-danger' : 'border-app-border'
          }`} />
        {errors.age && <p className="text-xs font-medium text-app-danger">{errors.age}</p>}
      </div>
    </div>

    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div className="space-y-1.5">
        <span className="block text-sm font-medium text-app-text">{translate(language, 'patientGenderLabel')} *</span>
        <div className="grid grid-cols-3 gap-2">
          {(['male', 'female', 'other'] as GenderOption[]).map((g) => (
            <button key={g} type="button" disabled={Boolean(existingPatient)} onClick={() => onGenderChange(g)}
              className={`min-h-12 px-3 rounded-[12px] border text-sm font-semibold cursor-pointer disabled:opacity-75 ${
                gender === g ? 'border-app-accent bg-app-accent-soft text-app-accent'
                  : errors.gender ? 'border-app-danger bg-app-bg text-app-text'
                  : 'border-app-border bg-app-bg text-app-text hover:bg-app-subtle'
              }`}>
              {translate(language, `gender_${g}` as const)}
            </button>
          ))}
        </div>
        {errors.gender && <p className="text-xs font-medium text-app-danger">{errors.gender}</p>}
      </div>

      <div className="space-y-1.5">
        <label htmlFor="reg-address" className="block text-sm font-medium text-app-text">
          {translate(language, 'patientAddressLabel')}
        </label>
        <input id="reg-address" type="text" disabled={Boolean(existingPatient)} value={address}
          onChange={(e) => onAddressChange(e.target.value)}
          placeholder={translate(language, 'patientAddressPlaceholder')}
          className="w-full min-h-12 px-3.5 rounded-[12px] border border-app-border bg-app-bg text-sm text-app-text disabled:opacity-70 focus:outline-none focus:ring-2 focus:ring-app-accent" />
      </div>
    </div>
  </div>
);
