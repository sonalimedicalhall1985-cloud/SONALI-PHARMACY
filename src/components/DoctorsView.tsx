import React, { useState } from 'react';
import { Plus, Stethoscope } from 'lucide-react';
import { translate } from '../locales';
import type { AppLanguage, DoctorRecord, UserRole, WeeklySchedule } from '../types';
import { softDeleteDoctor } from '../services/firestoreService';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';
import { DoctorFormPanel, WEEKDAYS } from './DoctorFormPanel';
import { DoctorsTable } from './DoctorsTable';

interface DoctorsViewProps {
  language: AppLanguage;
  actualRole: UserRole;
  doctors: DoctorRecord[];
}

export const DoctorsView: React.FC<DoctorsViewProps> = ({
  language,
  actualRole,
  doctors,
}) => {
  const isOwner = actualRole === 'owner';
  const [showForm, setShowForm] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<DoctorRecord | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DoctorRecord | null>(null);

  const formatActiveDays = (schedule: WeeklySchedule) =>
    WEEKDAYS.filter((d) => schedule[d])
      .map((d) => translate(language, `day_${d}` as const))
      .join(', ');

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-app-text">{translate(language, 'doctorsTitle')}</h1>
          <p className="text-base text-app-muted">{translate(language, 'doctorsSubtitle')}</p>
        </div>
        {isOwner && !showForm && (
          <button type="button" onClick={() => { setEditingDoctor(null); setNotice(null); setShowForm(true); }}
            className="min-h-12 px-5 rounded-[12px] bg-app-accent hover:opacity-95 text-app-on-accent text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap cursor-pointer">
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>{translate(language, 'addDoctorBtn')}</span>
          </button>
        )}
      </div>

      {notice && <p role="status" className="text-sm font-semibold text-app-success">{notice}</p>}

      {isOwner && showForm && (
        <DoctorFormPanel
          key={editingDoctor?.id ?? 'new'}
          language={language}
          actualRole={actualRole}
          doctors={doctors}
          editingDoctor={editingDoctor}
          onClose={() => { setShowForm(false); setEditingDoctor(null); }}
          onSaved={() => { setShowForm(false); setEditingDoctor(null); setNotice(translate(language, 'doctorSavedSuccess')); }}
        />
      )}

      {doctors.length === 0 ? (
        <div className="app-card p-6 sm:p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-[14px] bg-app-accent-soft text-app-accent mx-auto flex items-center justify-center">
            <Stethoscope className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-semibold text-app-text">{translate(language, 'noDoctorsAvailableTitle')}</p>
            <p className="text-sm text-app-muted">{translate(language, 'noDoctorsAvailableDesc')}</p>
          </div>
          {isOwner && !showForm && (
            <button type="button" onClick={() => { setEditingDoctor(null); setNotice(null); setShowForm(true); }}
              className="min-h-12 px-5 rounded-[12px] bg-app-accent hover:opacity-95 text-app-on-accent text-sm font-semibold cursor-pointer">
              {translate(language, 'addDoctorBtn')}
            </button>
          )}
        </div>
      ) : (
        <DoctorsTable
          language={language}
          doctors={doctors}
          isOwner={isOwner}
          formatActiveDays={formatActiveDays}
          onEdit={(docItem) => { setEditingDoctor(docItem); setNotice(null); setShowForm(true); }}
          onDelete={setDeleteTarget}
        />
      )}

      <ConfirmDeleteModal
        language={language}
        open={Boolean(deleteTarget)}
        message={translate(language, 'confirmDeleteDoctorMsg')}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await softDeleteDoctor({ doctor: deleteTarget, actorRole: actualRole });
          setDeleteTarget(null);
          setNotice(translate(language, 'doctorDeletedSuccess'));
        }}
      />
    </div>
  );
};
