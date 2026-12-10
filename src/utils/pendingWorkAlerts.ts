import { translate } from '../locales';
import type {
  AppLanguage,
  AppointmentRecord,
  InvoiceRecord,
  LabReportRecord,
  PendingWorkItem,
} from '../types';
import { formatCurrency, formatGroupedNumber, getTodayIsoDate } from './formatters';

export function buildPendingWorkAlerts(params: {
  language: AppLanguage;
  appointments: ReadonlyArray<AppointmentRecord>;
  labReports: ReadonlyArray<LabReportRecord>;
  invoices: ReadonlyArray<InvoiceRecord>;
}): PendingWorkItem[] {
  const { language, appointments, labReports, invoices } = params;
  const todayIso = getTodayIsoDate();
  const list: PendingWorkItem[] = [];

  appointments
    .filter(
      (a) =>
        !a.isDeleted &&
        a.appointmentDate === todayIso &&
        (a.status === 'booked' || a.status === 'checked_in')
    )
    .sort((a, b) => a.serialNumber - b.serialNumber)
    .slice(0, 4)
    .forEach((appt) => {
      list.push({
        id: `q_${appt.id}`,
        kind: 'queue',
        title: appt.patientName,
        subtitle: `${appt.doctorName} · ${translate(language, 'serialPrefix')} #${formatGroupedNumber(
          appt.serialNumber,
          language
        )}`,
        metaText: translate(language, `status_${appt.status}` as const),
        targetRoute: 'appointments',
        tone: appt.checkedIn ? 'accent' : 'warning',
      });
    });

  labReports
    .filter((r) => !r.isDeleted && (r.status === 'pending' || r.status === 'sample_collected'))
    .slice(0, 3)
    .forEach((rep) => {
      list.push({
        id: `lab_${rep.id}`,
        kind: 'report',
        title: rep.testName,
        subtitle: translate(language, 'pendingLabWork'),
        metaText: translate(language, 'pendingLabWork'),
        targetRoute: 'reports',
        tone: 'warning',
      });
    });

  invoices
    .filter((inv) => !inv.isDeleted && inv.status !== 'cancelled' && Number(inv.dueAmount) > 0)
    .slice(0, 3)
    .forEach((inv) => {
      list.push({
        id: `due_${inv.id}`,
        kind: 'due',
        title: inv.invoiceNumber,
        subtitle: translate(language, 'pendingDueBills'),
        metaText: formatCurrency(inv.dueAmount, language),
        targetRoute: 'billing',
        tone: 'danger',
      });
    });

  return list;
}
