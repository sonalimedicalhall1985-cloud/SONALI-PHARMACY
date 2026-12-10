import React from 'react';
import { translate } from '../locales';
import type {
  ActiveRouteId, AppLanguage, AppointmentRecord, AuditLogEntry, BillingHandoffContext,
  CenterSettings, DoctorRecord, LabReportRecord, MoreModuleId, PatientRecord,
  StaffAccessRecord, ThemeId, UserRole,
} from '../types';
import { isRouteAllowedForRole } from '../utils/roles';
import { BillingFeature } from '../features/billing/BillingFeature';
import type { FullInvoiceRecord } from '../features/billing/types';
import { HomeView } from '../features/home/HomeView';
import type { BillingEntryIntent } from '../features/home/types';
import { KitsView } from '../features/kits/components/KitsView';
import type { LabKitRecord } from '../features/kits/types';
import { MessagesView } from '../features/messages/components/MessagesView';
import type { MessageLogRecord, MessageTemplateConfig } from '../features/messages/types';
import { ReportsView } from '../features/reports/components/ReportsView';
import { AuditLogView } from './AuditLogView';
import { DoctorsView } from './DoctorsView';
import { MoreView } from './MoreView';
import { NewPatientView } from './NewPatientView';
import { PatientsView } from './PatientsView';
import { QueueView } from './QueueView';
import { SettingsView } from './SettingsView';
import { StaffRolesView } from './StaffRolesView';
import { StagePlaceholderView } from './StagePlaceholderView';

interface AppMainContentProps {
  language: AppLanguage;
  theme: ThemeId;
  activeRoute: ActiveRouteId;
  selectedModuleId: MoreModuleId | null;
  actualRole: UserRole;
  effectiveRole: UserRole;
  staffRecord: StaffAccessRecord;
  settings: CenterSettings;
  staffList: StaffAccessRecord[];
  auditLogs: AuditLogEntry[];
  doctors: DoctorRecord[];
  patients: PatientRecord[];
  appointments: AppointmentRecord[];
  invoices: FullInvoiceRecord[];
  labReports: LabReportRecord[];
  labKits: LabKitRecord[];
  messageTemplates: MessageTemplateConfig;
  messageLogs: MessageLogRecord[];
  billingHandoff: BillingHandoffContext | null;
  billingIntent: BillingEntryIntent | null;
  onSetLanguage: (lang: AppLanguage) => void;
  onSetTheme: (theme: ThemeId) => void;
  onNavigate: (route: ActiveRouteId, moduleId?: MoreModuleId) => void;
  onBillingHandoff: (handoff: BillingHandoffContext) => void;
  onClearHandoff: () => void;
  onSetBillingIntent: (intent: BillingEntryIntent | null) => void;
}

export const AppMainContent: React.FC<AppMainContentProps> = ({
  language, theme, activeRoute, selectedModuleId, actualRole, effectiveRole, staffRecord,
  settings, staffList, auditLogs, doctors, patients, appointments, invoices, labReports,
  labKits, messageTemplates, messageLogs, billingHandoff, billingIntent,
  onSetLanguage, onSetTheme, onNavigate, onBillingHandoff, onClearHandoff, onSetBillingIntent,
}) => {
  if (!isRouteAllowedForRole(effectiveRole, activeRoute)) {
    return (
      <div className="app-card p-6 space-y-4">
        <h1 className="text-lg font-bold text-app-danger">{translate(language, 'accessDeniedTitle')}</h1>
        <p className="text-base text-app-muted">{translate(language, 'accessDeniedMessage')}</p>
        <button type="button" onClick={() => onNavigate('home')}
          className="min-h-12 px-5 rounded-[12px] bg-app-accent hover:opacity-95 text-app-on-accent text-sm font-semibold cursor-pointer">
          {translate(language, 'returnHome')}
        </button>
      </div>
    );
  }

  switch (activeRoute) {
    case 'home':
      return (
        <HomeView
          language={language} actualRole={actualRole} effectiveRole={effectiveRole} staffName={staffRecord.name}
          settings={settings} patients={patients} appointments={appointments} labReports={labReports}
          labKits={labKits} staffList={staffList} auditLogs={auditLogs}
          onNavigate={({ route, billingIntent: intent }) => {
            if (intent) onSetBillingIntent(intent);
            onNavigate(route);
          }}
        />
      );
    case 'new-patient':
      return (
        <NewPatientView
          language={language} actualRole={actualRole} patients={patients} doctors={doctors}
          appointments={appointments} settings={settings} onNavigate={(r) => onNavigate(r)}
          onBillingHandoff={onBillingHandoff}
        />
      );
    case 'patients':
      return (
        <PatientsView
          language={language} actualRole={actualRole} centerName={settings.centerName}
          messageTemplates={messageTemplates} patients={patients} appointments={appointments}
          onNavigate={(r) => onNavigate(r)}
        />
      );
    case 'appointments':
      return (
        <QueueView
          language={language} actualRole={actualRole} doctors={doctors} appointments={appointments}
          settings={settings} messageTemplates={messageTemplates} onNavigate={(r) => onNavigate(r)}
        />
      );
    case 'doctors':
      return <DoctorsView language={language} actualRole={actualRole} doctors={doctors} />;
    case 'more':
      return <MoreView language={language} effectiveRole={effectiveRole} onOpenRoute={onNavigate} />;
    case 'staff-roles':
      return <StaffRolesView language={language} staffList={staffList} actorRole={actualRole} />;
    case 'audit-log':
      return <AuditLogView language={language} logs={auditLogs} onNavigate={(r) => onNavigate(r)} />;
    case 'settings':
      return (
        <SettingsView
          language={language} theme={theme} actualRole={actualRole} settings={settings}
          staffList={staffList} auditLogs={auditLogs} onSetLanguage={onSetLanguage} onSetTheme={onSetTheme}
        />
      );
    case 'billing':
      return (
        <BillingFeature
          language={language} actualRole={actualRole} patients={patients} doctors={doctors}
          appointments={appointments} labKits={labKits} messageTemplates={messageTemplates}
          settings={settings} billingHandoff={billingHandoff} initialIntent={billingIntent}
          onClearHandoff={onClearHandoff} onIntentConsumed={() => onSetBillingIntent(null)}
        />
      );
    case 'reports':
      return (
        <ReportsView
          language={language} actualRole={actualRole} centerName={settings.centerName}
          labReports={labReports} messageTemplates={messageTemplates}
        />
      );
    case 'stock':
      return (
        <KitsView
          language={language} actualRole={actualRole} effectiveRole={effectiveRole}
          centerName={settings.centerName} kits={labKits}
        />
      );
    case 'sms-whatsapp':
      return (
        <MessagesView
          language={language} actualRole={actualRole} centerName={settings.centerName}
          appointments={appointments} labReports={labReports} invoices={invoices}
          templates={messageTemplates} messageLogs={messageLogs}
        />
      );
    case 'module-info':
      return (
        <StagePlaceholderView
          language={language} activeRoute={activeRoute} selectedModuleId={selectedModuleId}
          billingHandoff={billingHandoff} onReturnHome={() => onNavigate('home')}
        />
      );
  }
};
