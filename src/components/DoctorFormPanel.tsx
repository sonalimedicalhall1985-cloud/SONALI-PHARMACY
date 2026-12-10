import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { translate } from '../locales';
import type { AppLanguage, DoctorRecord, UserRole, WeeklySchedule } from '../types';
import { getDoctorFees } from '../utils/doctorSchedule';
import { sanitizeIntegerInput } from '../utils/formatters';
import { saveDoctorRecord } from '../services/firestoreService';
import { DoctorScheduleInputs, WEEKDAYS } from './DoctorScheduleInputs';

export { WEEKDAYS };

const DEFAULT_SCHEDULE: WeeklySchedule = {
  sat: true, sun: true, mon: true, tue: true, wed: true, thu: true, fri: false,
};

interface DoctorFormPanelProps {
  language: AppLanguage;
  actualRole: UserRole;
  doctors: DoctorRecord[];
  editingDoctor: DoctorRecord | null;
  onClose: () => void;
  onSaved: () => void;
}

interface DoctorFormErrors {
  name?: string;
  bmdcNumber?: string;
  speciality?: string;
  newFee?: string;
  oldFee?: string;
  chamberRoom?: string;
  feeChangeReason?: string;
}

export const DoctorFormPanel: React.FC<DoctorFormPanelProps> = ({
  language, actualRole, doctors, editingDoctor, onClose, onSaved,
}) => {
  const initialFees = editingDoctor ? getDoctorFees(editingDoctor) : null;
  const [name, setName] = useState(editingDoctor?.name ?? '');
  const [bmdcNumber, setBmdcNumber] = useState(editingDoctor?.bmdcNumber ?? '');
  const [speciality, setSpeciality] = useState(editingDoctor?.speciality ?? '');
  const [newFee, setNewFee] = useState(initialFees ? String(initialFees.newFee) : '');
  const [oldFee, setOldFee] = useState(initialFees ? String(initialFees.oldFee) : '');
  const [chamberRoom, setChamberRoom] = useState(editingDoctor?.chamberRoom ?? '');
  const [chamberTime, setChamberTime] = useState(editingDoctor?.chamberTime ?? '');
  const [weeklySchedule, setWeeklySchedule] = useState<WeeklySchedule>(
    editingDoctor ? { ...editingDoctor.weeklySchedule } : { ...DEFAULT_SCHEDULE }
  );
  const [holidays, setHolidays] = useState<string[]>(editingDoctor ? [...editingDoctor.holidays] : []);
  const [feeChangeReason, setFeeChangeReason] = useState('');
  const [errors, setErrors] = useState<DoctorFormErrors>({});
  const [isSaving, setIsSaving] = useState(false);

  const isFeeChanged = Boolean(
    editingDoctor && initialFees &&
      ((newFee.trim() !== '' && Number(newFee) !== initialFees.newFee) ||
       (oldFee.trim() !== '' && Number(oldFee) !== initialFees.oldFee))
  );

  const clashingDoctors = useMemo(() => {
    const cleanRoom = chamberRoom.trim().toLowerCase();
    if (!cleanRoom) return [];
    return doctors.filter((other) => {
      if (other.isDeleted) return false;
      if (editingDoctor && other.id === editingDoctor.id) return false;
      if (other.chamberRoom.trim().toLowerCase() !== cleanRoom) return false;
      return WEEKDAYS.some((day) => weeklySchedule[day] && other.weeklySchedule[day]);
    });
  }, [chamberRoom, weeklySchedule, doctors, editingDoctor]);

  const inputCls = (err?: string) =>
    `w-full min-h-12 px-3.5 rounded-[12px] border bg-app-bg text-sm text-app-text focus:outline-none focus:ring-2 focus:ring-app-accent ${
      err ? 'border-app-danger' : 'border-app-border'
    }`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (actualRole !== 'owner' || isSaving) return;

    const cleanNew = Number(newFee.trim());
    const cleanOld = oldFee.trim() === '' ? cleanNew : Number(oldFee.trim());
    const nextErrors: DoctorFormErrors = {};

    if (!name.trim()) nextErrors.name = translate(language, 'errDoctorNameReq');
    if (!bmdcNumber.trim()) nextErrors.bmdcNumber = translate(language, 'errBmdcReq');
    if (!speciality.trim()) nextErrors.speciality = translate(language, 'errSpecialityReq');
    if (newFee.trim() === '' || !Number.isFinite(cleanNew) || cleanNew < 0) nextErrors.newFee = translate(language, 'errFeeInvalid');
    if (!Number.isFinite(cleanOld) || cleanOld < 0) nextErrors.oldFee = translate(language, 'errFeeInvalid');
    if (!chamberRoom.trim()) nextErrors.chamberRoom = translate(language, 'errChamberReq');
    if (isFeeChanged && !feeChangeReason.trim()) nextErrors.feeChangeReason = translate(language, 'errFeeReasonRequired');

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSaving(true);
    try {
      await saveDoctorRecord({
        existingDoctor: editingDoctor, name, bmdcNumber, speciality,
        newPatientFee: cleanNew, oldPatientFee: cleanOld, chamberTime, chamberRoom,
        weeklySchedule, holidays, feeChangeReason, actorRole: actualRole,
      });
      onSaved();
    } catch (err) {
      setErrors({ name: err instanceof Error ? err.message : translate(language, 'authErrorGeneric') });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void handleSubmit(e)} noValidate className="app-card p-5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-app-text">
          {editingDoctor ? translate(language, 'editDoctorTitle') : translate(language, 'addDoctorTitle')}
        </h2>
        <button type="button" onClick={onClose} aria-label={translate(language, 'close')}
          className="min-h-12 min-w-12 rounded-[12px] flex items-center justify-center text-app-muted hover:bg-app-subtle cursor-pointer">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <label htmlFor="doc-name" className="block text-sm font-medium text-app-text">{translate(language, 'doctorNameLabel')} *</label>
          <input id="doc-name" type="text" value={name} onChange={(e) => setName(e.target.value)}
            placeholder={translate(language, 'doctorNamePlaceholder')} className={inputCls(errors.name)} />
          {errors.name && <p className="text-xs font-medium text-app-danger">{errors.name}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="doc-bmdc" className="block text-sm font-medium text-app-text">{translate(language, 'doctorBmdcLabel')} *</label>
          <input id="doc-bmdc" type="text" value={bmdcNumber} onChange={(e) => setBmdcNumber(e.target.value)}
            placeholder={translate(language, 'doctorBmdcPlaceholder')} className={`${inputCls(errors.bmdcNumber)} font-mono`} />
          {errors.bmdcNumber && <p className="text-xs font-medium text-app-danger">{errors.bmdcNumber}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="doc-spec" className="block text-sm font-medium text-app-text">{translate(language, 'doctorSpecialityLabel')} *</label>
          <input id="doc-spec" type="text" value={speciality} onChange={(e) => setSpeciality(e.target.value)}
            placeholder={translate(language, 'doctorSpecialityPlaceholder')} className={inputCls(errors.speciality)} />
          {errors.speciality && <p className="text-xs font-medium text-app-danger">{errors.speciality}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="doc-new-fee" className="block text-sm font-medium text-app-text">{translate(language, 'doctorNewPatientFeeLabel')} *</label>
          <input id="doc-new-fee" type="text" inputMode="numeric" value={newFee}
            onChange={(e) => setNewFee(sanitizeIntegerInput(e.target.value))} className={`${inputCls(errors.newFee)} font-mono tabular-nums`} />
          {errors.newFee && <p className="text-xs font-medium text-app-danger">{errors.newFee}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="doc-old-fee" className="block text-sm font-medium text-app-text">{translate(language, 'doctorOldPatientFeeLabel')} *</label>
          <input id="doc-old-fee" type="text" inputMode="numeric" value={oldFee}
            onChange={(e) => setOldFee(sanitizeIntegerInput(e.target.value))} className={`${inputCls(errors.oldFee)} font-mono tabular-nums`} />
          {errors.oldFee && <p className="text-xs font-medium text-app-danger">{errors.oldFee}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="doc-room" className="block text-sm font-medium text-app-text">{translate(language, 'doctorChamberInputLabel')} *</label>
          <input id="doc-room" type="text" value={chamberRoom} onChange={(e) => setChamberRoom(e.target.value)}
            placeholder={translate(language, 'doctorChamberPlaceholder')} className={inputCls(errors.chamberRoom)} />
          {errors.chamberRoom && <p className="text-xs font-medium text-app-danger">{errors.chamberRoom}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="doc-time" className="block text-sm font-medium text-app-text">{translate(language, 'doctorChamberTimeLabel')}</label>
          <input id="doc-time" type="text" value={chamberTime} onChange={(e) => setChamberTime(e.target.value)}
            placeholder={translate(language, 'doctorChamberTimePlaceholder')} className={inputCls()} />
        </div>

        {isFeeChanged && (
          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="doc-fee-reason" className="block text-sm font-medium text-app-danger">{translate(language, 'feeChangeReasonLabel')} *</label>
            <input id="doc-fee-reason" type="text" value={feeChangeReason} onChange={(e) => setFeeChangeReason(e.target.value)}
              placeholder={translate(language, 'feeChangeReasonPlaceholder')} className={inputCls(errors.feeChangeReason || 'warn')} />
            {errors.feeChangeReason && <p className="text-xs font-medium text-app-danger">{errors.feeChangeReason}</p>}
          </div>
        )}
      </div>

      <DoctorScheduleInputs
        language={language}
        weeklySchedule={weeklySchedule}
        holidays={holidays}
        clashingDoctors={clashingDoctors}
        onToggleDay={(day) => setWeeklySchedule((p) => ({ ...p, [day]: !p[day] }))}
        onAddHoliday={(iso) => setHolidays((p) => (p.includes(iso) ? p : [...p, iso].sort()))}
        onRemoveHoliday={(iso) => setHolidays((p) => p.filter((x) => x !== iso))}
      />

      <div className="flex flex-wrap gap-3 pt-1">
        <button type="submit" disabled={isSaving}
          className="min-h-12 px-6 rounded-[12px] bg-app-accent hover:opacity-95 disabled:opacity-60 text-app-on-accent text-sm font-semibold cursor-pointer">
          {isSaving ? translate(language, 'staffSaving') : translate(language, 'staffSaveButton')}
        </button>
        <button type="button" onClick={onClose}
          className="min-h-12 px-4 rounded-[12px] border border-app-border bg-app-bg text-sm font-medium text-app-text hover:bg-app-subtle cursor-pointer">
          {translate(language, 'cancelAction')}
        </button>
      </div>
    </form>
  );
};
