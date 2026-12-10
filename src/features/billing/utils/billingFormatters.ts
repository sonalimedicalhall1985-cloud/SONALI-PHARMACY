import {
  formatDateDDMMYYYY,
  formatTime12Hour,
  toLocaleDigits,
} from '../../../utils/formatters';
import type { AppLanguage, CenterSettings } from '../../../types';
import type { FullInvoiceRecord } from '../types';

export function formatPaisaCurrency(paisa: number, language: AppLanguage): string {
  const safePaisa = Number.isFinite(paisa) ? Math.round(paisa) : 0;
  const sign = safePaisa < 0 ? '-' : '';
  const absPaisa = Math.abs(safePaisa);
  const hasFraction = absPaisa % 100 !== 0;
  const bdt = absPaisa / 100;

  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(bdt);

  return `${sign}৳${toLocaleDigits(formatted, language)}`;
}

export function normalizeBdMobile(rawInput: string): string | null {
  const digits = rawInput.replace(/[^\d]/g, '');
  let local = digits;
  if (local.startsWith('880') && local.length === 13) {
    local = local.slice(2);
  }
  if (/^01[3-9]\d{8}$/.test(local)) {
    return local;
  }
  return null;
}

export function formatPhoneWith880(localOrRaw: string): string {
  const normalized = normalizeBdMobile(localOrRaw);
  if (!normalized) return localOrRaw;
  return `+880 ${normalized.slice(1, 5)}-${normalized.slice(5)}`;
}

export function toWhatsAppNumber(localOrRaw: string): string {
  const normalized = normalizeBdMobile(localOrRaw);
  if (!normalized) return '';
  return `88${normalized}`;
}

export function buildInvoiceShareText(
  invoice: FullInvoiceRecord,
  settings: CenterSettings,
  language: AppLanguage
): string {
  const dateLabel = formatDateDDMMYYYY(invoice.createdDate, language);
  const timeLabel = formatTime12Hour(invoice.createdAtIso, language);
  const totalTxt = formatPaisaCurrency(invoice.grandTotalPaisa, language);
  const paidTxt = formatPaisaCurrency(invoice.paidPaisa, language);
  const dueTxt = formatPaisaCurrency(invoice.duePaisa, language);

  if (language === 'bn') {
    const lines = [
      `*${settings.centerName}*`,
      settings.address,
      settings.helplinePhone ? `হেল্পলাইন: ${settings.helplinePhone}` : '',
      `ইনভয়েস: ${invoice.invoiceNumber}`,
      `রোগী/ক্রেতা: ${invoice.customerName} (${invoice.patientCode})`,
      `তারিখ: ${dateLabel} · ${timeLabel}`,
      `মোট বিল: ${totalTxt}`,
      `পরিশোধিত: ${paidTxt}`,
      invoice.duePaisa > 0 ? `বকেয়া: ${dueTxt}` : 'পরিশোধ সম্পূর্ণ হয়েছে। ধন্যবাদ।',
    ].filter(Boolean);
    return lines.join('\n');
  }

  const lines = [
    `*${settings.centerName}*`,
    settings.address,
    settings.helplinePhone ? `Helpline: ${settings.helplinePhone}` : '',
    `Invoice: ${invoice.invoiceNumber}`,
    `Customer: ${invoice.customerName} (${invoice.patientCode})`,
    `Date: ${dateLabel} · ${timeLabel}`,
    `Grand Total: ${totalTxt}`,
    `Paid: ${paidTxt}`,
    invoice.duePaisa > 0 ? `Due Balance: ${dueTxt}` : 'Paid in full. Thank you.',
  ].filter(Boolean);
  return lines.join('\n');
}

export function buildWhatsAppShareUrl(phone: string, text: string): string {
  const waNum = toWhatsAppNumber(phone);
  const encoded = encodeURIComponent(text);
  return waNum ? `https://wa.me/${waNum}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
}

export function buildSmsShareUrl(phone: string, text: string): string {
  const normalized = normalizeBdMobile(phone);
  const recipient = normalized ? `+88${normalized}` : '';
  return `sms:${recipient}?body=${encodeURIComponent(text)}`;
}
