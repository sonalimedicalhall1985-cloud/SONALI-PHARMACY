import React, { useState } from 'react';
import { ArrowLeft, Trash2 } from 'lucide-react';
import { translate } from '../locales';
import type {
  AppLanguage,
  AppointmentRecord,
  GenderOption,
  PatientRecord,
  UserRole,
} from '../types';
import {
  formatCurrency,
  formatDateDDMMYYYY,
  formatGroupedNumber,
  getTodayIsoDate,
  sanitizeIntegerInput,
} from '../utils/formatters';
import { softDeletePatient, updatePatientProfile } from '../services/firestoreService';
import { QuickSendMessageActions } from '../features/messages/components/QuickSendMessageActions';
import type { MessageTemplateConfig } from '../features/messages/types';
import { ConfirmDeleteModal } from './ConfirmDeleteModal';

interface PatientDetailViewProps {
  language: AppLanguage;
  actualRole: UserRole;
  centerName: string;
  messageTemplates?: MessageTemplateConfig;
  patient: PatientRecord;
  visits: AppointmentRecord[];
  canModifyPatients: boolean;
  onBack: () => void;
  onDeleted: () => void;
}

export const PatientDetailView: React.FC<PatientDetailViewProps> = ({
  language, actualRole, centerName, messageTemplates, patient, visits,
  canModifyPatients, onBack, onDeleted,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(patient.name);
  const [editPhone, setEditPhone] = useState(patient.phone);
  const [editAge, setEditAge] = useState(String(patient.age));
  const [editGender, setEditGender] = useState<GenderOption>(patient.gender);
  const [editAddress, setEditAddress] = useState(patient.address || '');
  const [editSymptoms, setEditSymptoms] = useState(patient.symptoms || '');
  const [editNotes, setEditNotes] = useState(patient.notes || '');
  const [errors, setErrors] = useState<{ name?: string; phone?: string; age?: string }>({});
  const [isSaving, setIsSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const latestVisit = visits[0];
  const beginEdit = () => {
    setEditName(patient.name);
    setEditPhone(patient.phone);
    setEditAge(String(patient.age));
    setEditGender(patient.gender);
    setEditAddress(patient.address || '');
    setEditSymptoms(patient.symptoms || '');
    setEditNotes(patient.notes || '');
    setErrors({});
    setIsEditing(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canModifyPatients || isSaving) return;
    const cleanPhone = editPhone.trim();
    const cleanName = editName.trim();
    const numericAge = Number(editAge.trim());
    const nextErrors: { name?: string; phone?: string; age?: string } = {};
    if (!cleanName) nextErrors.name = translate(language, 'errPatientNameRequired');
    if (!/^01[3-9]\d{8}$/.test(cleanPhone)) nextErrors.phone = translate(language, 'errMobileInvalid');
    if (editAge.trim() === '' || !Number.isFinite(numericAge) || numericAge < 0 || numericAge > 150) {
      nextErrors.age = translate(language, 'errAgeInvalid');
    }
    if (Object.keys(nextErrors).length > 0) { setErrors(nextErrors); return; }

    setErrors({});
    setIsSaving(true);
    try {
      await updatePatientProfile({
        patient, name: cleanName, phone: cleanPhone, age: numericAge, gender: editGender,
        address: editAddress, symptoms: editSymptoms, notes: editNotes, actorRole: actualRole,
      });
      setIsEditing(false);
      setNotice(translate(language, 'patientUpdatedSuccess'));
    } catch (err) {
      setErrors({ name: err instanceof Error ? err.message : translate(language, 'authErrorGeneric') });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={onBack}
          className="min-h-11 px-3.5 rounded-[12px] border border-app-border bg-app-card text-sm font-medium text-app-text hover:bg-app-subtle inline-flex items-center gap-2 cursor-pointer">
          <ArrowLeft className="w-4 h-4" />
          <span>{translate(language, 'backToListBtn')}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {!isEditing && (
            <QuickSendMessageActions
              language={language}
              actorRole={actualRole}
              templateKey="serial_confirm"
              templates={messageTemplates}
              vars={{
                name: patient.name,
                serial: latestVisit ? latestVisit.serialNumber : '-',
                date: latestVisit ? formatDateDDMMYYYY(latestVisit.appointmentDate, language) : formatDateDDMMYYYY(getTodayIsoDate(), language),
                time: latestVisit?.chamberTime || '',
                doctor: latestVisit?.doctorName || centerName,
                center: centerName,
              }}
              patientId={patient.id}
              patientName={patient.name}
              phone={patient.phone}
              refType="patient"
              refId={patient.id}
              onLogged={setNotice}
            />
          )}
          {canModifyPatients && !isEditing && (
            <>
              <button type="button" onClick={beginEdit}
                className="min-h-11 px-4 rounded-[12px] bg-app-accent hover:opacity-95 text-app-on-accent text-xs font-semibold cursor-pointer">
                {translate(language, 'editPatientBtn')}
              </button>
              <button type="button" onClick={() => setDeleteOpen(true)} aria-label={translate(language, 'deleteAction')}
                className="min-h-11 min-w-11 rounded-[12px] border border-app-border bg-app-card text-app-danger hover:bg-app-danger-soft flex items-center justify-center cursor-pointer">
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {notice && <p role="status" className="text-xs font-semibold text-app-success">{notice}</p>}

      <section className="app-card p-5 space-y-4">
        <div>
          <p className="text-xs font-mono font-bold text-app-accent">
            {patient.patientCode} · {translate(language, 'registeredOnLabel')}: {formatDateDDMMYYYY(patient.createdAtIso, language)}
          </p>
          <h1 className="text-xl font-bold text-app-text">{patient.name}</h1>
        </div>

        {isEditing ? (
          <form onSubmit={(e) => void handleSaveEdit(e)} noValidate className="space-y-3 pt-2 border-t border-app-border">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs text-app-muted mb-1">{translate(language, 'patientNameLabel')}</label>
                <input type="text" value={editName} onChange={(e) => setEditName(e.target.value)}
                  className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm text-app-text" />
                {errors.name && <p className="text-xs text-app-danger">{errors.name}</p>}
              </div>
              <div>
                <label className="block text-xs text-app-muted mb-1">{translate(language, 'patientMobileLabel')}</label>
                <input type="tel" maxLength={11} value={editPhone} onChange={(e) => setEditPhone(e.target.value.replace(/\D/g, '').slice(0, 11))}
                  className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm font-mono text-app-text" />
                {errors.phone && <p className="text-xs text-app-danger">{errors.phone}</p>}
              </div>
              <div>
                <label className="block text-xs text-app-muted mb-1">{translate(language, 'patientAgeLabel')}</label>
                <input type="text" inputMode="numeric" value={editAge} onChange={(e) => setEditAge(sanitizeIntegerInput(e.target.value))}
                  className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm font-mono text-app-text" />
                {errors.age && <p className="text-xs text-app-danger">{errors.age}</p>}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <select value={editGender} onChange={(e) => setEditGender(e.target.value as GenderOption)}
                className="min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm text-app-text">
                <option value="male">{translate(language, 'gender_male')}</option>
                <option value="female">{translate(language, 'gender_female')}</option>
                <option value="other">{translate(language, 'gender_other')}</option>
              </select>
              <input type="text" value={editAddress} placeholder={translate(language, 'patientAddressLabel')} onChange={(e) => setEditAddress(e.target.value)}
                className="min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm text-app-text" />
              <input type="text" value={editSymptoms} placeholder={translate(language, 'patientSymptomsLabel')} onChange={(e) => setEditSymptoms(e.target.value)}
                className="min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm text-app-text" />
            </div>
            <input type="text" value={editNotes} placeholder={translate(language, 'patientNotesLabel')} onChange={(e) => setEditNotes(e.target.value)}
              className="w-full min-h-11 px-3 rounded-[10px] border border-app-border bg-app-bg text-sm text-app-text" />
            <div className="flex gap-2">
              <button type="submit" disabled={isSaving} className="min-h-11 px-4 rounded-[10px] bg-app-accent text-app-on-accent text-xs font-semibold cursor-pointer">
                {translate(language, 'saveChangesBtn')}
              </button>
              <button type="button" onClick={() => setIsEditing(false)} className="min-h-11 px-4 rounded-[10px] border border-app-border bg-app-bg text-xs text-app-text cursor-pointer">
                {translate(language, 'cancelAction')}
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-app-border text-sm">
            <div><p className="text-xs text-app-muted">{translate(language, 'patientMobileLabel')}</p><p className="font-mono font-semibold text-app-text">{patient.phone}</p></div>
            <div><p className="text-xs text-app-muted">{translate(language, 'patientAgeLabel')}</p><p className="font-mono font-semibold text-app-text">{formatGroupedNumber(patient.age, language)} · {translate(language, `gender_${patient.gender}` as const)}</p></div>
            <div><p className="text-xs text-app-muted">{translate(language, 'patientAddressLabel')}</p><p className="text-app-text">{patient.address || '-'}</p></div>
            <div><p className="text-xs text-app-muted">{translate(language, 'patientSymptomsLabel')}</p><p className="text-app-text">{patient.symptoms || patient.notes || '-'}</p></div>
          </div>
        )}
      </section>

      <section className="app-card overflow-hidden">
        <div className="px-4 py-3 border-b border-app-border"><h2 className="text-sm font-bold text-app-text">{translate(language, 'visitHistoryTitle')}</h2></div>
        {visits.length === 0 ? (
          <p className="p-5 text-sm text-app-muted">{translate(language, 'noVisitsYet')}</p>
        ) : (
          <div className="divide-y divide-app-border">
            {visits.map((v) => (
              <div key={v.id} className="p-3.5 flex items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-semibold text-app-text">{v.doctorName} · {v.chamberRoom}</p>
                  <p className="font-mono text-app-muted">{formatDateDDMMYYYY(v.appointmentDate, language)} · #{formatGroupedNumber(v.serialNumber, language)}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold text-app-text">{formatCurrency(v.consultationFee, language)}</p>
                  <p className="text-app-accent">{translate(language, `status_${v.status}` as const)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <ConfirmDeleteModal language={language} open={deleteOpen} message={translate(language, 'confirmDeletePatientMsg')}
        onCancel={() => setDeleteOpen(false)}
        onConfirm={async () => {
          await softDeletePatient({ patient, actorRole: actualRole });
          setDeleteOpen(false);
          onDeleted();
        }} />
    </div>
  );
};
