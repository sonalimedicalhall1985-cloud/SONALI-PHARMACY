import type {
  AppointmentRecord,
  DoctorRecord,
  PatientVisitType,
  WeeklySchedule,
} from '../types';
import { getWeekdayKeyFromIsoDate } from './formatters';

function parseIsoDate(isoDate: string): { y: number; m: number; d: number } | null {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  const [y, m, d] = parts;
  if (m < 1 || m > 12 || d < 1 || d > 31) return null;
  return { y, m, d };
}

function formatIsoParts(y: number, m: number, d: number): string {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function addDaysIsoDate(isoDate: string, days: number): string {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return isoDate;
  const dt = new Date(parsed.y, parsed.m - 1, parsed.d + days);
  return formatIsoParts(dt.getFullYear(), dt.getMonth() + 1, dt.getDate());
}

export function addMonthsIsoDate(isoDate: string, months: number): string {
  const parsed = parseIsoDate(isoDate);
  if (!parsed) return isoDate;
  const targetZeroMonth = parsed.m - 1 + months;
  const targetYear = parsed.y + Math.floor(targetZeroMonth / 12);
  const normalizedMonth = ((targetZeroMonth % 12) + 12) % 12;
  const maxDayInMonth = new Date(targetYear, normalizedMonth + 1, 0).getDate();
  const clampedDay = Math.min(parsed.d, maxDayInMonth);
  return formatIsoParts(targetYear, normalizedMonth + 1, clampedDay);
}

export function hasAnyScheduledDay(schedule: WeeklySchedule): boolean {
  return Object.values(schedule).some(Boolean);
}

export function isDoctorAvailableOnDate(
  doctor: Pick<DoctorRecord, 'weeklySchedule' | 'holidays'>,
  isoDate: string
): boolean {
  if (!parseIsoDate(isoDate)) return false;
  const dayKey = getWeekdayKeyFromIsoDate(isoDate);
  if (!doctor.weeklySchedule[dayKey]) return false;
  return !doctor.holidays.includes(isoDate);
}

export function findNextAvailableDate(
  doctor: Pick<DoctorRecord, 'weeklySchedule' | 'holidays'>,
  fromDateIso: string,
  maxDays = 90
): string | null {
  if (!hasAnyScheduledDay(doctor.weeklySchedule)) return null;
  for (let offset = 0; offset <= maxDays; offset += 1) {
    const candidate = addDaysIsoDate(fromDateIso, offset);
    if (isDoctorAvailableOnDate(doctor, candidate)) {
      return candidate;
    }
  }
  return null;
}

export function getDoctorFees(
  doctor: Pick<DoctorRecord, 'fee' | 'newPatientFee' | 'oldPatientFee'>
): { newFee: number; oldFee: number } {
  const rawNew = typeof doctor.newPatientFee === 'number' ? doctor.newPatientFee : doctor.fee;
  const newFee = Math.max(0, Math.round(Number.isFinite(rawNew) ? rawNew : 0));
  const rawOld = typeof doctor.oldPatientFee === 'number' ? doctor.oldPatientFee : newFee;
  const oldFee = Math.max(0, Math.round(Number.isFinite(rawOld) ? rawOld : newFee));
  return { newFee, oldFee };
}

export function detectPatientVisitType(params: {
  patientId: string | null | undefined;
  doctorId: string;
  appointments: ReadonlyArray<AppointmentRecord>;
  referenceDateIso: string;
}): { detectedType: PatientVisitType; lastVisitDate: string | null } {
  if (!params.patientId || !params.doctorId) {
    return { detectedType: 'new', lastVisitDate: null };
  }

  let latestDate: string | null = null;
  for (const appt of params.appointments) {
    if (appt.isDeleted || appt.status === 'cancelled') continue;
    if (appt.patientId !== params.patientId || appt.doctorId !== params.doctorId) continue;
    if (!appt.appointmentDate || appt.appointmentDate > params.referenceDateIso) continue;
    if (!latestDate || appt.appointmentDate > latestDate) {
      latestDate = appt.appointmentDate;
    }
  }

  if (!latestDate) {
    return { detectedType: 'new', lastVisitDate: null };
  }

  const cutoffUntil = addMonthsIsoDate(latestDate, 2);
  const isOldWithinWindow = cutoffUntil >= params.referenceDateIso;
  return {
    detectedType: isOldWithinWindow ? 'old' : 'new',
    lastVisitDate: latestDate,
  };
}
