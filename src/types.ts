export type UserRole = 'owner' | 'reception' | 'lab' | 'accounts' | 'doctor';

export type AppLanguage = 'bn' | 'en';

export type ThemeId =
  | 'medical-teal'
  | 'clean-white-green'
  | 'royal-blue'
  | 'warm-sand-emerald'
  | 'midnight-gold';

export type ThemeMode = ThemeId;

export type PrimaryTabId = 'home' | 'new-patient' | 'billing' | 'reports' | 'more';

export type ActiveRouteId =
  | PrimaryTabId
  | 'patients'
  | 'appointments'
  | 'doctors'
  | 'stock'
  | 'sms-whatsapp'
  | 'staff-roles'
  | 'audit-log'
  | 'settings'
  | 'module-info';

export type MoreModuleId =
  | 'patients'
  | 'appointments'
  | 'tests'
  | 'doctors'
  | 'samples'
  | 'cash-accounts'
  | 'stock'
  | 'staff-roles'
  | 'camps'
  | 'blood-donors'
  | 'sms-whatsapp'
  | 'archive'
  | 'audit-log'
  | 'settings';

export type GenderOption = 'male' | 'female' | 'other';

export type WeekdayKey = 'sat' | 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri';

export type WeeklySchedule = Record<WeekdayKey, boolean>;

export type AppointmentStatus =
  | 'booked'
  | 'checked_in'
  | 'called'
  | 'skipped'
  | 'done'
  | 'cancelled';

export interface StaffAccessRecord {
  id: string; // normalized lowercase email
  email: string;
  name: string;
  role: UserRole;
  active: boolean;
  uid?: string;
  preferredTheme?: ThemeId;
  assignedBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CenterSettings {
  centerName: string;
  address: string;
  helplinePhone: string;
  lowStockThreshold: number;
  updatedBy?: string;
  updatedAt?: unknown;
}

export type AuditActionType =
  | 'login'
  | 'role_assign'
  | 'role_toggle'
  | 'settings_update'
  | 'patient_edit'
  | 'bill_create'
  | 'bill_cancel'
  | 'bill_return'
  | 'due_collect'
  | 'fee_change'
  | 'soft_delete'
  | 'report_unlock'
  | 'visit_type_override'
  | 'advance_payment'
  | 'kit_stock_in'
  | 'kit_stock_out'
  | 'kit_test_deduct'
  | 'report_status'
  | 'message_send';

export type PatientVisitType = 'new' | 'old';

export interface AuditLogEntry {
  id: string;
  action: AuditActionType;
  actorUid: string;
  actorEmail: string;
  actorRole: UserRole;
  targetId: string;
  details: string;
  createdAt?: unknown;
  clientTimestampIso: string;
}

export interface DoctorRecord {
  id: string;
  name: string;
  bmdcNumber: string;
  speciality: string;
  fee: number; // Legacy & mirrors newPatientFee
  newPatientFee?: number;
  oldPatientFee?: number;
  chamberTime?: string;
  chamberRoom: string;
  weeklySchedule: WeeklySchedule;
  holidays: string[]; // YYYY-MM-DD dates
  isDeleted: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PatientRecord {
  id: string;
  patientCode: string; // SDC-1001, SDC-1002...
  name: string;
  phone: string; // 01[3-9]XXXXXXXX
  age: number;
  gender: GenderOption;
  address: string;
  symptoms: string;
  notes: string;
  totalDuePaisa?: number;
  isDeleted: boolean;
  createdAtIso: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AppointmentRecord {
  id: string;
  patientId: string;
  patientCode: string;
  patientName: string;
  patientPhone: string;
  doctorId: string;
  doctorName: string;
  doctorSpeciality?: string;
  chamberRoom: string;
  chamberTime?: string;
  consultationFee: number;
  patientVisitType?: PatientVisitType;
  detectedVisitType?: PatientVisitType;
  appointmentDate: string; // YYYY-MM-DD
  serialNumber: number;
  checkedIn: boolean;
  status: AppointmentStatus;
  calledAtIso?: string;
  isDeleted: boolean;
  createdAtIso?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  patientId: string;
  totalAmount: number;
  paidAmount: number;
  dueAmount: number;
  createdDate: string; // YYYY-MM-DD
  status: 'paid' | 'partial' | 'due' | 'returned' | 'cancelled';
  isDeleted: boolean;
}

export type LabReportStatus =
  | 'pending'
  | 'sample_collected'
  | 'processing'
  | 'ready'
  | 'completed'
  | 'approved';

export interface LabReportRecord {
  id: string;
  patientId: string;
  patientCode?: string;
  patientName?: string;
  patientPhone?: string;
  invoiceId: string;
  invoiceNumber?: string;
  testItemId?: string;
  testName: string;
  status: LabReportStatus;
  kitsDeducted?: boolean;
  deductionWarnings?: string[];
  resultSummary?: string;
  createdDate: string; // YYYY-MM-DD
  createdAtIso?: string;
  isDeleted: boolean;
}

export interface DailyTrendPoint {
  isoDate: string;
  amount: number;
}

export interface PendingWorkItem {
  id: string;
  kind: 'queue' | 'report' | 'due';
  title: string;
  subtitle: string;
  metaText: string;
  targetRoute: ActiveRouteId;
  tone: 'accent' | 'warning' | 'danger';
}

export interface DashboardMetrics {
  totalPatients: number;
  todayAppointments: number;
  todayCheckedIn: number;
  todaySales: number;
  totalDue: number;
  todayInvoices: number;
  pendingLabReports: number;
  approvedLabReports: number;
  activeStaffCount: number;
  recentAuditCount: number;
  dailySales7d: DailyTrendPoint[];
}

export interface BillingHandoffContext {
  patient: PatientRecord;
  appointment: AppointmentRecord;
}
