import type { AppLanguage, WeekdayKey } from '../types';

const BANGLA_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'] as const;

export function toLocaleDigits(value: string | number, language: AppLanguage): string {
  const raw = String(value);
  if (language === 'en') return raw;
  return raw.replace(/\d/g, (digit) => BANGLA_DIGITS[Number(digit)] ?? digit);
}

/**
 * Formats integer/decimal numbers cleanly using Indian/Bangladeshi comma grouping (e.g. 1,400 / ১,৪০০)
 */
export function formatGroupedNumber(amount: number, language: AppLanguage): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(safe);
  return toLocaleDigits(formatted, language);
}

/**
 * Formats currency strictly as ৳১,৪০০ (Bangla) or ৳1,400 (English)
 */
export function formatCurrency(amount: number, language: AppLanguage): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const absFormatted = formatGroupedNumber(Math.abs(safe), language);
  return safe < 0 ? `-৳${absFormatted}` : `৳${absFormatted}`;
}

/**
 * Formats date strictly as DD/MM/YYYY with localized digits
 */
export function formatDateDDMMYYYY(dateInput: Date | string, language: AppLanguage): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '--/--/----';

  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = String(date.getFullYear());
  return toLocaleDigits(`${day}/${month}/${year}`, language);
}

/**
 * Formats time strictly in 12-hour format with localized AM/PM or পূর্বাহ্ণ/অপরাহ্ণ
 */
export function formatTime12Hour(dateInput: Date | string, language: AppLanguage): string {
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(date.getTime())) return '--:--';

  const hours24 = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, '0');
  const hours12 = hours24 % 12 || 12;
  const hourStr = String(hours12).padStart(2, '0');

  if (language === 'bn') {
    const period = hours24 < 12 ? 'পূর্বাহ্ণ' : hours24 < 18 ? 'অপরাহ্ণ' : 'রাত';
    return `${toLocaleDigits(`${hourStr}:${minutes}`, 'bn')} ${period}`;
  }

  const period = hours24 >= 12 ? 'PM' : 'AM';
  return `${hourStr}:${minutes} ${period}`;
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getWeekdayKeyFromIsoDate(isoDate: string): WeekdayKey {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return 'sat';
  }
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  const map: WeekdayKey[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return map[date.getDay()] ?? 'sat';
}

/**
 * Prevents leading zeros on integer fields (age, consultation fee, stock threshold)
 */
export function sanitizeIntegerInput(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  return String(Number(digits));
}

export function getGreetingTranslationKey(dateInput: Date = new Date()) {
  const hour = dateInput.getHours();
  if (hour >= 5 && hour < 12) return 'greetingMorning' as const;
  if (hour >= 12 && hour < 16) return 'greetingAfternoon' as const;
  if (hour >= 16 && hour < 18) return 'greetingLateAfternoon' as const;
  if (hour >= 18 && hour < 22) return 'greetingEvening' as const;
  return 'greetingNight' as const;
}

export function getLastNDaysIsoDates(daysCount = 7): string[] {
  const result: string[] = [];
  const base = new Date();
  for (let i = daysCount - 1; i >= 0; i -= 1) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() - i);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    result.push(`${y}-${m}-${day}`);
  }
  return result;
}

export function formatShortDateDDMM(isoDate: string, language: AppLanguage): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  return toLocaleDigits(`${parts[2]}/${parts[1]}`, language);
}
