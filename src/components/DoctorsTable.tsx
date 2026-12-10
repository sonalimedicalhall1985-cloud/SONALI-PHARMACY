import React from 'react';
import { Trash2 } from 'lucide-react';
import { translate } from '../locales';
import type { AppLanguage, DoctorRecord, WeeklySchedule } from '../types';
import { getDoctorFees } from '../utils/doctorSchedule';
import { formatCurrency } from '../utils/formatters';

interface DoctorsTableProps {
  language: AppLanguage;
  doctors: DoctorRecord[];
  isOwner: boolean;
  formatActiveDays: (schedule: WeeklySchedule) => string;
  onEdit: (docItem: DoctorRecord) => void;
  onDelete: (docItem: DoctorRecord) => void;
}

export const DoctorsTable: React.FC<DoctorsTableProps> = ({
  language,
  doctors,
  isOwner,
  formatActiveDays,
  onEdit,
  onDelete,
}) => (
  <div className="app-card overflow-hidden">
    <div className="hidden md:block overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-app-border text-xs font-semibold text-app-muted">
            <th className="py-3 px-5">{translate(language, 'doctorNameLabel')}</th>
            <th className="py-3 px-5">{translate(language, 'doctorChamberInputLabel')}</th>
            <th className="py-3 px-5">{translate(language, 'doctorFeeLabel')}</th>
            <th className="py-3 px-5">{translate(language, 'doctorWeeklyScheduleLabel')}</th>
            {isOwner && <th className="py-3 px-5 text-right">{translate(language, 'editAction')}</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-app-border text-sm">
          {doctors.map((docItem) => {
            const { newFee, oldFee } = getDoctorFees(docItem);
            return (
              <tr key={docItem.id}>
                <td className="py-3.5 px-5">
                  <p className="font-semibold text-app-text">{docItem.name}</p>
                  <p className="text-xs text-app-muted">
                    {docItem.speciality} · {translate(language, 'doctorBmdcLabel')}: {docItem.bmdcNumber}
                  </p>
                </td>
                <td className="py-3.5 px-5 text-app-text">
                  <p>{docItem.chamberRoom}</p>
                  {docItem.chamberTime && <p className="text-xs text-app-muted">{docItem.chamberTime}</p>}
                </td>
                <td className="py-3.5 px-5 font-mono text-xs text-app-text space-y-0.5">
                  <p className="font-semibold">{translate(language, 'newFeeShort')}: {formatCurrency(newFee, language)}</p>
                  <p className="text-app-muted">{translate(language, 'oldFeeShort')}: {formatCurrency(oldFee, language)}</p>
                </td>
                <td className="py-3.5 px-5 text-xs text-app-muted">{formatActiveDays(docItem.weeklySchedule)}</td>
                {isOwner && (
                  <td className="py-3.5 px-5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <button type="button" onClick={() => onEdit(docItem)}
                        className="min-h-11 px-3 rounded-[12px] border border-app-border bg-app-bg text-xs font-semibold text-app-text hover:bg-app-subtle cursor-pointer">
                        {translate(language, 'editAction')}
                      </button>
                      <button type="button" onClick={() => onDelete(docItem)} aria-label={translate(language, 'deleteAction')}
                        className="min-h-11 min-w-11 rounded-[12px] border border-app-border bg-app-bg text-app-danger hover:bg-app-danger-soft flex items-center justify-center cursor-pointer">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>

    <div className="md:hidden divide-y divide-app-border">
      {doctors.map((docItem) => {
        const { newFee, oldFee } = getDoctorFees(docItem);
        return (
          <div key={docItem.id} className="p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-0.5">
                <p className="text-base font-bold text-app-text">{docItem.name}</p>
                <p className="text-xs text-app-muted">
                  {docItem.speciality} · {docItem.chamberRoom}
                  {docItem.chamberTime ? ` · ${docItem.chamberTime}` : ''}
                </p>
                <p className="text-xs font-mono text-app-muted">
                  {translate(language, 'doctorBmdcLabel')}: {docItem.bmdcNumber}
                </p>
              </div>
              <div className="text-right font-mono text-xs shrink-0">
                <p className="font-bold text-app-text">{translate(language, 'newFeeShort')}: {formatCurrency(newFee, language)}</p>
                <p className="text-app-muted">{translate(language, 'oldFeeShort')}: {formatCurrency(oldFee, language)}</p>
              </div>
            </div>
            <p className="text-xs text-app-muted">{formatActiveDays(docItem.weeklySchedule)}</p>
            {isOwner && (
              <div className="grid grid-cols-2 gap-2">
                <button type="button" onClick={() => onEdit(docItem)}
                  className="min-h-11 rounded-[12px] border border-app-border bg-app-bg text-sm font-medium text-app-text hover:bg-app-subtle cursor-pointer">
                  {translate(language, 'editAction')}
                </button>
                <button type="button" onClick={() => onDelete(docItem)}
                  className="min-h-11 rounded-[12px] border border-app-danger/40 bg-app-danger-soft text-sm font-medium text-app-danger cursor-pointer">
                  {translate(language, 'deleteAction')}
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  </div>
);
