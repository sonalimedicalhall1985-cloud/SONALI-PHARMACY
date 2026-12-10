import React, { useMemo, useState } from 'react';
import { translate } from '../locales';
import type { ActiveRouteId, AppLanguage, AppointmentRecord, BillingHandoffContext, CenterSettings, DoctorRecord, GenderOption, PatientRecord, PatientVisitType, UserRole } from '../types';
import { detectPatientVisitType, findNextAvailableDate, getDoctorFees, isDoctorAvailableOnDate } from '../utils/doctorSchedule';
import { getTodayIsoDate } from '../utils/formatters';
import { registerPatientAndBookSerial } from '../services/firestoreService';
import { DoctorBookingCard } from './DoctorBookingCard';
import { PatientIntakeFields, type IntakeFormErrors } from './PatientIntakeFields';
import { ThermalSlipModal } from './ThermalSlipModal';

interface NewPatientViewProps {
  language: AppLanguage;
  actualRole: UserRole;
  patients: PatientRecord[];
  doctors: DoctorRecord[];
  appointments: AppointmentRecord[];
  settings: CenterSettings;
  onNavigate: (route: ActiveRouteId) => void;
  onBillingHandoff: (handoff: BillingHandoffContext) => void;
}

export const NewPatientView: React.FC<NewPatientViewProps> = ({
  language, actualRole, patients, doctors, appointments, settings, onNavigate, onBillingHandoff,
}) => {
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [appointmentDate, setAppointmentDate] = useState(getTodayIsoDate);
  const [manualVisitType, setManualVisitType] = useState<PatientVisitType | null>(null);
  const [phone, setPhone] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [gender, setGender] = useState<GenderOption | ''>('');
  const [address, setAddress] = useState('');
  const [existingPatient, setExistingPatient] = useState<PatientRecord | null>(null);
  const [errors, setErrors] = useState<IntakeFormErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const [savedSlip, setSavedSlip] = useState<BillingHandoffContext | null>(null);

  const selectedDoctor = useMemo(() => doctors.find((d) => d.id === selectedDoctorId) ?? null, [doctors, selectedDoctorId]);

  const matchedByPhone = useMemo(() => {
    const clean = phone.trim();
    if (clean.length !== 11 || (existingPatient && existingPatient.phone === clean)) return null;
    return patients.find((p) => !p.isDeleted && p.phone === clean) ?? null;
  }, [phone, patients, existingPatient]);

  const visitDetection = useMemo(() => detectPatientVisitType({
    patientId: existingPatient?.id,
    doctorId: selectedDoctorId,
    appointments,
    referenceDateIso: appointmentDate,
  }), [existingPatient?.id, selectedDoctorId, appointments, appointmentDate]);

  const effectiveVisitType: PatientVisitType = manualVisitType ?? visitDetection.detectedType;

  const handleSelectDoctor = (doctorId: string) => {
    setSelectedDoctorId(doctorId);
    setManualVisitType(null);
    if (errors.doctor) setErrors((p) => ({ ...p, doctor: undefined }));
    const docItem = doctors.find((d) => d.id === doctorId);
    if (docItem) setAppointmentDate(findNextAvailableDate(docItem, getTodayIsoDate()) ?? getTodayIsoDate());
  };

  const resetFormCompletely = () => {
    setSelectedDoctorId('');
    setAppointmentDate(getTodayIsoDate());
    setManualVisitType(null);
    setPhone('');
    setName('');
    setAge('');
    setGender('');
    setAddress('');
    setExistingPatient(null);
    setErrors({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    const cleanPhone = phone.trim();
    const cleanName = name.trim();
    const cleanAge = age.trim();
    const numericAge = Number(cleanAge);
    const nextErrors: IntakeFormErrors = {};

    if (!selectedDoctor) nextErrors.doctor = translate(language, 'errDoctorRequired');
    else if (!isDoctorAvailableOnDate(selectedDoctor, appointmentDate)) nextErrors.doctor = translate(language, 'errDoctorOffDay');
    if (!cleanPhone) nextErrors.phone = translate(language, 'errMobileRequired');
    else if (!/^01[3-9]\d{8}$/.test(cleanPhone)) nextErrors.phone = translate(language, 'errMobileInvalid');
    if (!cleanName) nextErrors.name = translate(language, 'errPatientNameRequired');
    if (cleanAge === '') nextErrors.age = translate(language, 'errAgeRequired');
    else if (!Number.isFinite(numericAge) || numericAge < 0 || numericAge > 150) nextErrors.age = translate(language, 'errAgeInvalid');
    if (!gender) nextErrors.gender = translate(language, 'errGenderRequired');

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setErrors({});
    setIsSaving(true);
    try {
      const { newFee, oldFee } = getDoctorFees(selectedDoctor!);
      const consultationFee = effectiveVisitType === 'old' ? oldFee : newFee;
      const saved = await registerPatientAndBookSerial({
        existingPatient,
        phone: cleanPhone,
        name: cleanName,
        age: numericAge,
        gender: gender as GenderOption,
        address,
        symptoms: existingPatient?.symptoms ?? '',
        notes: existingPatient?.notes ?? '',
        doctor: selectedDoctor!,
        appointmentDate,
        consultationFee,
        patientVisitType: effectiveVisitType,
        detectedVisitType: visitDetection.detectedType,
        actorRole: actualRole,
      });
      resetFormCompletely();
      setSavedSlip(saved);
    } catch (err) {
      setErrors({ doctor: err instanceof Error ? err.message : translate(language, 'authErrorGeneric') });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-0.5">
        <h1 className="text-xl sm:text-2xl font-bold text-app-text">{translate(language, 'regTitle')}</h1>
        <p className="text-sm text-app-muted">{translate(language, 'regSubtitle')}</p>
      </div>

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-4">
        <DoctorBookingCard
          language={language}
          actualRole={actualRole}
          doctors={doctors}
          appointments={appointments}
          selectedDoctorId={selectedDoctorId}
          appointmentDate={appointmentDate}
          effectiveVisitType={effectiveVisitType}
          detectedVisitType={visitDetection.detectedType}
          lastVisitDate={visitDetection.lastVisitDate}
          doctorError={errors.doctor}
          onSelectDoctor={handleSelectDoctor}
          onChangeDate={(iso) => {
            setAppointmentDate(iso);
            if (errors.doctor) setErrors((p) => ({ ...p, doctor: undefined }));
          }}
          onChangeVisitType={setManualVisitType}
          onNavigateDoctors={() => onNavigate('doctors')}
        />

        <section className="app-card p-5 sm:p-6 space-y-4">
          <PatientIntakeFields
            language={language}
            phone={phone}
            name={name}
            age={age}
            gender={gender}
            address={address}
            existingPatient={existingPatient}
            matchedByPhone={matchedByPhone}
            errors={errors}
            onPhoneChange={(digitsOnly) => {
              setPhone(digitsOnly);
              if (existingPatient && existingPatient.phone !== digitsOnly) {
                setExistingPatient(null);
                setManualVisitType(null);
              }
              if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
            }}
            onNameChange={(val) => {
              setName(val);
              if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
            }}
            onAgeChange={(val) => {
              setAge(val);
              if (errors.age) setErrors((p) => ({ ...p, age: undefined }));
            }}
            onGenderChange={(g) => {
              setGender(g);
              if (errors.gender) setErrors((p) => ({ ...p, gender: undefined }));
            }}
            onAddressChange={setAddress}
            onPrefillExisting={(patient) => {
              setExistingPatient(patient);
              setManualVisitType(null);
              setPhone(patient.phone);
              setName(patient.name);
              setAge(String(patient.age));
              setGender(patient.gender);
              setAddress(patient.address || '');
              setErrors((p) => ({ ...p, phone: undefined, name: undefined, age: undefined, gender: undefined }));
            }}
            onClearExisting={() => {
              setExistingPatient(null);
              setManualVisitType(null);
              setName('');
              setAge('');
              setGender('');
              setAddress('');
            }}
          />

          {doctors.length > 0 && (
            <div className="pt-1">
              <button type="submit" disabled={isSaving}
                className="w-full sm:w-auto min-h-12 px-6 rounded-[12px] bg-app-accent hover:opacity-95 disabled:opacity-60 disabled:cursor-not-allowed text-app-on-accent text-base font-semibold cursor-pointer">
                {isSaving ? translate(language, 'savingRecord') : translate(language, 'saveAndContinueBilling')}
              </button>
            </div>
          )}
        </section>
      </form>

      <ThermalSlipModal
        language={language}
        appointment={savedSlip?.appointment ?? null}
        settings={settings}
        onClose={() => setSavedSlip(null)}
        onContinueToBilling={() => {
          if (!savedSlip) return;
          const handoff = savedSlip;
          setSavedSlip(null);
          onBillingHandoff(handoff);
        }}
      />
    </div>
  );
};
