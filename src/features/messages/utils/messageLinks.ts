import type { AppointmentRecord, LabReportRecord } from '../../../types';
import type { FullInvoiceRecord } from '../../billing/types';
import type {
  MessageLogRecord,
  MessageSuggestionItem,
  MessageTemplateVars,
} from '../types';

export function normalizeBdPhoneE164(raw: string | null | undefined): string | null {
  const digits = (raw ?? '').replace(/\D/g, '');
  if (digits.length === 11 && /^01[3-9]\d{8}$/.test(digits)) {
    return `+88${digits}`;
  }
  if (digits.length === 13 && /^8801[3-9]\d{8}$/.test(digits)) {
    return `+${digits}`;
  }
  return null;
}

export function buildWhatsAppUrl(phone: string, text: string): string | null {
  const e164 = normalizeBdPhoneE164(phone);
  if (!e164) return null;
  const waDigits = e164.slice(1);
  return `https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`;
}

export function buildSmsUrl(phone: string, text: string): string | null {
  const e164 = normalizeBdPhoneE164(phone);
  if (!e164) return null;
  return `sms:${e164}?body=${encodeURIComponent(text)}`;
}

export function renderMessageTemplate(
  template: string,
  vars: MessageTemplateVars
): string {
  const replacements: Record<string, string> = {
    '{name}': String(vars.name ?? '').trim(),
    '{serial}': String(vars.serial ?? '').trim(),
    '{date}': String(vars.date ?? '').trim(),
    '{time}': String(vars.time ?? '').trim(),
    '{doctor}': String(vars.doctor ?? '').trim(),
    '{test}': String(vars.test ?? '').trim(),
    '{due}': String(vars.due ?? '').trim(),
    '{center}': String(vars.center ?? '').trim(),
  };

  let output = template;
  for (const [token, val] of Object.entries(replacements)) {
    output = output.split(token).join(val);
  }
  return output.replace(/\s+\n/g, '\n').trim();
}

export function addOneDayIso(isoDate: string): string {
  const ms = Date.parse(`${isoDate}T00:00:00Z`);
  if (!Number.isFinite(ms)) return isoDate;
  return new Date(ms + 86_400_000).toISOString().slice(0, 10);
}

export function buildSuggestedMessages(params: {
  todayIso: string;
  centerName: string;
  appointments: ReadonlyArray<AppointmentRecord>;
  labReports: ReadonlyArray<LabReportRecord>;
  invoices: ReadonlyArray<FullInvoiceRecord>;
  messageLogs: ReadonlyArray<MessageLogRecord>;
}): MessageSuggestionItem[] {
  const { todayIso, centerName, appointments, labReports, invoices, messageLogs } = params;
  const tomorrowIso = addOneDayIso(todayIso);

  const sentTodayKeys = new Set(
    messageLogs
      .filter((log) => (log.createdAtIso || '').slice(0, 10) === todayIso)
      .map((log) => `${log.refType}:${log.refId}`)
  );

  const suggestions: MessageSuggestionItem[] = [];

  for (const appt of appointments) {
    if (
      appt.isDeleted ||
      appt.status === 'cancelled' ||
      appt.appointmentDate !== tomorrowIso ||
      !normalizeBdPhoneE164(appt.patientPhone)
    ) {
      continue;
    }
    if (sentTodayKeys.has(`serial:${appt.id}`)) continue;
    suggestions.push({
      id: `sug_serial_${appt.id}`,
      kind: 'visit_reminder',
      refType: 'serial',
      refId: appt.id,
      patientId: appt.patientId,
      patientName: appt.patientName,
      phone: appt.patientPhone,
      subtitle: `#${appt.serialNumber} · ${appt.doctorName}`,
      vars: {
        name: appt.patientName,
        serial: appt.serialNumber,
        date: appt.appointmentDate,
        time: appt.chamberTime || '',
        doctor: appt.doctorName,
        center: centerName,
      },
    });
  }

  for (const report of labReports) {
    if (
      report.isDeleted ||
      (report.status !== 'ready' && report.status !== 'approved' && report.status !== 'completed') ||
      !normalizeBdPhoneE164(report.patientPhone)
    ) {
      continue;
    }
    if (sentTodayKeys.has(`report:${report.id}`)) continue;
    suggestions.push({
      id: `sug_rep_${report.id}`,
      kind: 'report_ready',
      refType: 'report',
      refId: report.id,
      patientId: report.patientId,
      patientName: report.patientName || report.patientCode || '-',
      phone: report.patientPhone || '',
      subtitle: `${report.testName}`,
      vars: {
        name: report.patientName || '',
        test: report.testName,
        date: report.createdDate,
        center: centerName,
      },
    });
  }

  for (const inv of invoices) {
    if (
      inv.isDeleted ||
      inv.status === 'cancelled' ||
      inv.status === 'returned' ||
      inv.duePaisa <= 0 ||
      inv.createdDate >= todayIso ||
      (inv.visitDate && inv.visitDate > todayIso) ||
      !normalizeBdPhoneE164(inv.customerPhone)
    ) {
      continue;
    }
    if (sentTodayKeys.has(`due:${inv.id}`)) continue;
    suggestions.push({
      id: `sug_due_${inv.id}`,
      kind: 'due_reminder',
      refType: 'due',
      refId: inv.id,
      patientId: inv.patientId !== 'walk_in' ? inv.patientId : undefined,
      patientName: inv.customerName,
      phone: inv.customerPhone,
      subtitle: `${inv.invoiceNumber} · ৳${inv.dueAmount}`,
      vars: {
        name: inv.customerName,
        due: inv.dueAmount,
        date: inv.createdDate,
        center: centerName,
      },
    });
  }

  return suggestions;
}
