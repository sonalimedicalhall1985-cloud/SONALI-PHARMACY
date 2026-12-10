import React from 'react';
import { translate } from '../locales';
import type { AppLanguage, PatientVisitType } from '../types';
import { formatCurrency, formatDateDDMMYYYY } from '../utils/formatters';

interface VisitTypeSelectorProps {
  language: AppLanguage;
  newFee: number;
  oldFee: number;
  effectiveVisitType: PatientVisitType;
  detectedVisitType: PatientVisitType;
  lastVisitDate: string | null;
  onChangeVisitType: (visitType: PatientVisitType) => void;
}

export const VisitTypeSelector: React.FC<VisitTypeSelectorProps> = ({
  language,
  newFee,
  oldFee,
  effectiveVisitType,
  detectedVisitType,
  lastVisitDate,
  onChangeVisitType,
}) => (
  <div className="space-y-1.5">
    <span className="block text-xs font-semibold text-app-muted">
      {translate(language, 'patientVisitTypeLabel')}
    </span>
    <div className="grid grid-cols-2 gap-2">
      {(['new', 'old'] as PatientVisitType[]).map((vt) => {
        const selected = effectiveVisitType === vt;
        const feeVal = vt === 'old' ? oldFee : newFee;
        return (
          <button
            key={vt}
            type="button"
            onClick={() => onChangeVisitType(vt)}
            className={`min-h-11 px-3 rounded-[12px] border text-sm font-semibold flex items-center justify-between gap-2 cursor-pointer ${
              selected
                ? 'border-app-accent bg-app-accent-soft text-app-accent'
                : 'border-app-border bg-app-bg text-app-text hover:bg-app-subtle'
            }`}
          >
            <span>{translate(language, `visitType_${vt}` as const)}</span>
            <span className="font-mono">{formatCurrency(feeVal, language)}</span>
          </button>
        );
      })}
    </div>
    <p className="text-xs text-app-muted">
      {detectedVisitType === 'old' && lastVisitDate
        ? `${translate(language, 'autoDetectedOldHint')} ${formatDateDDMMYYYY(
            lastVisitDate,
            language
          )})`
        : translate(language, 'autoDetectedNewHint')}
    </p>
    {effectiveVisitType !== detectedVisitType && (
      <p className="text-xs font-medium text-app-warning">
        {translate(language, 'manualVisitTypeChangedNote')}
      </p>
    )}
  </div>
);
