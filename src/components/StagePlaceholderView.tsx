import React from 'react';
import { translate, type TranslationKey } from '../locales';
import type {
  ActiveRouteId,
  AppLanguage,
  BillingHandoffContext,
  MoreModuleId,
} from '../types';
import {
  formatCurrency,
  formatDateDDMMYYYY,
  formatGroupedNumber,
} from '../utils/formatters';

interface StagePlaceholderViewProps {
  language: AppLanguage;
  activeRoute: ActiveRouteId;
  selectedModuleId: MoreModuleId | null;
  billingHandoff: BillingHandoffContext | null;
  onReturnHome: () => void;
}

export const StagePlaceholderView: React.FC<StagePlaceholderViewProps> = ({
  language,
  activeRoute,
  selectedModuleId,
  billingHandoff,
  onReturnHome,
}) => {
  const getTitle = () => {
    if (activeRoute === 'new-patient') return translate(language, 'navNewPatient');
    if (activeRoute === 'billing') return translate(language, 'navBilling');
    if (activeRoute === 'reports') return translate(language, 'navReports');
    if (selectedModuleId) {
      const camelKey = selectedModuleId.replace(/-([a-z])/g, (_, ch: string) =>
        ch.toUpperCase()
      );
      return translate(language, `module_${camelKey}` as TranslationKey);
    }
    return translate(language, 'stageNoticeTitle');
  };

  const getSpecificHint = () => {
    if (activeRoute === 'new-patient') return translate(language, 'stageNewPatientHint');
    if (activeRoute === 'billing') return translate(language, 'stageBillingHint');
    if (activeRoute === 'reports') return translate(language, 'stageReportsHint');
    return translate(language, 'stageNoticeBody');
  };

  return (
    <div className="app-card p-6 sm:p-8 space-y-4">
      <p className="text-xs font-semibold text-app-accent">
        {translate(language, 'stageNoticeTitle')}
      </p>
      <h1 className="text-xl sm:text-2xl font-bold text-app-text">{getTitle()}</h1>
      <p className="text-base text-app-muted max-w-2xl leading-relaxed">
        {getSpecificHint()}
      </p>

      {activeRoute === 'billing' && billingHandoff && (
        <div className="rounded-[12px] border border-app-border bg-app-subtle p-4 space-y-2 text-sm max-w-lg">
          <p className="text-xs font-semibold text-app-muted">
            {translate(language, 'handoffPatientLabel')}
          </p>
          <p className="font-bold text-app-text">
            {billingHandoff.patient.name} ·{' '}
            <span className="font-mono">{billingHandoff.patient.patientCode}</span>
          </p>
          <p className="text-xs text-app-muted">
            {billingHandoff.appointment.doctorName} · {billingHandoff.appointment.chamberRoom} ·{' '}
            {translate(language, 'serialPrefix')} #
            {formatGroupedNumber(billingHandoff.appointment.serialNumber, language)} ·{' '}
            {formatDateDDMMYYYY(billingHandoff.appointment.appointmentDate, language)} ·{' '}
            <span className="font-mono font-bold text-app-text">
              {formatCurrency(billingHandoff.appointment.consultationFee, language)}
            </span>
          </p>
        </div>
      )}

      <div className="pt-2">
        <button
          type="button"
          onClick={onReturnHome}
          className="min-h-12 px-5 rounded-[12px] bg-app-accent hover:opacity-95 text-app-on-accent text-sm font-semibold transition-all duration-150 cursor-pointer"
        >
          {translate(language, 'returnHome')}
        </button>
      </div>
    </div>
  );
};
