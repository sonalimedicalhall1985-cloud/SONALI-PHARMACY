import React, { useMemo, useState } from 'react';
import { Search, Users } from 'lucide-react';
import { translate } from '../locales';
import type {
  ActiveRouteId,
  AppLanguage,
  AppointmentRecord,
  PatientRecord,
  UserRole,
} from '../types';
import { formatGroupedNumber } from '../utils/formatters';
import type { MessageTemplateConfig } from '../features/messages/types';
import { PatientDetailView } from './PatientDetailView';

interface PatientsViewProps {
  language: AppLanguage;
  actualRole: UserRole;
  centerName: string;
  messageTemplates?: MessageTemplateConfig;
  patients: PatientRecord[];
  appointments: AppointmentRecord[];
  onNavigate: (route: ActiveRouteId) => void;
}

export const PatientsView: React.FC<PatientsViewProps> = ({
  language,
  actualRole,
  centerName,
  messageTemplates,
  patients,
  appointments,
  onNavigate,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const canModifyPatients = actualRole === 'owner' || actualRole === 'reception';

  const filteredPatients = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const active = patients.filter((p) => !p.isDeleted);
    if (!q) return active;
    return active.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.patientCode.toLowerCase().includes(q)
    );
  }, [patients, searchTerm]);

  const selectedPatient = useMemo(
    () => patients.find((p) => !p.isDeleted && p.id === selectedPatientId) ?? null,
    [patients, selectedPatientId]
  );

  const patientVisits = useMemo(() => {
    if (!selectedPatient) return [];
    return appointments
      .filter((a) => !a.isDeleted && a.patientId === selectedPatient.id)
      .sort((a, b) => b.appointmentDate.localeCompare(a.appointmentDate));
  }, [appointments, selectedPatient]);

  if (selectedPatient) {
    return (
      <PatientDetailView
        language={language}
        actualRole={actualRole}
        centerName={centerName}
        messageTemplates={messageTemplates}
        patient={selectedPatient}
        visits={patientVisits}
        canModifyPatients={canModifyPatients}
        onBack={() => setSelectedPatientId(null)}
        onDeleted={() => {
          setSelectedPatientId(null);
          setNotice(translate(language, 'patientDeletedSuccess'));
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-xl sm:text-2xl font-bold text-app-text">
          {translate(language, 'patientsTitle')}
        </h1>
        <p className="text-base text-app-muted">{translate(language, 'patientsSubtitle')}</p>
      </div>

      {notice && (
        <p role="status" className="text-sm font-semibold text-app-success">
          {notice}
        </p>
      )}

      <div className="relative">
        <Search className="w-4 h-4 text-app-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder={translate(language, 'patientSearchPlaceholder')}
          className="w-full min-h-12 pl-10 pr-4 rounded-[12px] border border-app-border bg-app-card text-sm text-app-text focus:outline-none focus:ring-2 focus:ring-app-accent"
        />
      </div>

      {patients.length === 0 ? (
        <div className="app-card p-6 sm:p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-[14px] bg-app-accent-soft text-app-accent mx-auto flex items-center justify-center">
            <Users className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-semibold text-app-text">
              {translate(language, 'patientsEmptyTitle')}
            </p>
            <p className="text-sm text-app-muted">{translate(language, 'patientsEmptyDesc')}</p>
          </div>
          {canModifyPatients && (
            <button
              type="button"
              onClick={() => onNavigate('new-patient')}
              className="min-h-12 px-5 rounded-[12px] bg-app-accent hover:opacity-95 text-app-on-accent text-sm font-semibold cursor-pointer"
            >
              {translate(language, 'navNewPatient')}
            </button>
          )}
        </div>
      ) : filteredPatients.length === 0 ? (
        <div className="app-card p-6 text-center text-sm text-app-muted">
          {translate(language, 'patientsNoSearchMatch')}
        </div>
      ) : (
        <div className="app-card overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-app-border text-xs font-semibold text-app-muted">
                  <th className="py-3 px-5">{translate(language, 'slipPatientIdLabel')}</th>
                  <th className="py-3 px-5">{translate(language, 'patientNameLabel')}</th>
                  <th className="py-3 px-5">{translate(language, 'patientMobileLabel')}</th>
                  <th className="py-3 px-5">{translate(language, 'patientAgeLabel')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-app-border text-sm">
                {filteredPatients.map((patient) => (
                  <tr
                    key={patient.id}
                    onClick={() => setSelectedPatientId(patient.id)}
                    className="hover:bg-app-subtle cursor-pointer"
                  >
                    <td className="py-3.5 px-5 font-mono font-bold text-app-accent">
                      {patient.patientCode}
                    </td>
                    <td className="py-3.5 px-5 font-semibold text-app-text">{patient.name}</td>
                    <td className="py-3.5 px-5 font-mono text-app-text">{patient.phone}</td>
                    <td className="py-3.5 px-5 text-app-muted">
                      {formatGroupedNumber(patient.age, language)} ·{' '}
                      {translate(language, `gender_${patient.gender}` as const)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-app-border">
            {filteredPatients.map((patient) => (
              <button
                key={patient.id}
                type="button"
                onClick={() => setSelectedPatientId(patient.id)}
                className="w-full min-h-16 p-4 text-left flex items-center justify-between gap-3 hover:bg-app-subtle cursor-pointer"
              >
                <div className="space-y-0.5 min-w-0">
                  <p className="text-base font-bold text-app-text truncate">{patient.name}</p>
                  <p className="text-xs font-mono text-app-muted">
                    {patient.patientCode} · {patient.phone}
                  </p>
                </div>
                <span className="text-xs text-app-muted shrink-0">
                  {formatGroupedNumber(patient.age, language)} ·{' '}
                  {translate(language, `gender_${patient.gender}` as const)}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
