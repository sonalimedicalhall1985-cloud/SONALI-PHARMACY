import test from 'node:test';
import assert from 'node:assert/strict';
import type { AppointmentRecord, LabReportRecord } from '../../../types';
import type { FullInvoiceRecord } from '../../billing/types';
import {
  buildSmsUrl,
  buildSuggestedMessages,
  buildWhatsAppUrl,
  normalizeBdPhoneE164,
  renderMessageTemplate,
} from './messageLinks';

test('normalizeBdPhoneE164 normalizes 01x and +8801x formats', () => {
  assert.equal(normalizeBdPhoneE164('01712345678'), '+8801712345678');
  assert.equal(normalizeBdPhoneE164('+8801812-345678'), '+8801812345678');
  assert.equal(normalizeBdPhoneE164('8801912345678'), '+8801912345678');
  assert.equal(normalizeBdPhoneE164('01212345678'), null);
  assert.equal(normalizeBdPhoneE164('12345'), null);
});

test('buildWhatsAppUrl and buildSmsUrl encode message text cleanly', () => {
  const wa = buildWhatsAppUrl('01712345678', 'Hello Rahim');
  const sms = buildSmsUrl('01712345678', 'Due 500');
  assert.equal(wa, 'https://wa.me/8801712345678?text=Hello%20Rahim');
  assert.equal(sms, 'sms:+8801712345678?body=Due%20500');
  assert.equal(buildWhatsAppUrl('invalid', 'Hi'), null);
});

test('renderMessageTemplate fills all supported placeholders', () => {
  const text = renderMessageTemplate(
    'Dear {name}, serial #{serial} with {doctor} on {date}. Due ৳{due} - {center}',
    { name: 'Karim', serial: 4, doctor: 'Dr. Ali', date: '2026-12-11', due: 300, center: 'SONALI' }
  );
  assert.equal(text, 'Dear Karim, serial #4 with Dr. Ali on 2026-12-11. Due ৳300 - SONALI');
});

test('buildSuggestedMessages finds tomorrow serials, ready reports, and old dues while skipping already sent today', () => {
  const appts: AppointmentRecord[] = [
    {
      id: 'a1',
      patientId: 'p1',
      patientCode: 'SDC-1001',
      patientName: 'Sadia',
      patientPhone: '01711111111',
      doctorId: 'd1',
      doctorName: 'Dr. Hasan',
      chamberRoom: '101',
      consultationFee: 500,
      appointmentDate: '2026-12-11',
      serialNumber: 3,
      checkedIn: false,
      status: 'booked',
      isDeleted: false,
    },
  ];
  const reports: LabReportRecord[] = [
    {
      id: 'r1',
      patientId: 'p1',
      patientName: 'Sadia',
      patientPhone: '01711111111',
      invoiceId: 'inv1',
      testName: 'CBC',
      status: 'ready',
      createdDate: '2026-12-10',
      isDeleted: false,
    },
  ];
  const invoices: FullInvoiceRecord[] = [
    {
      id: 'inv_old',
      invoiceNumber: 'INV-001',
      mode: 'diagnostic',
      patientId: 'p2',
      patientCode: 'SDC-1002',
      customerName: 'Nadia',
      customerPhone: '01822222222',
      items: [],
      subtotalPaisa: 50000,
      lineDiscountTotalPaisa: 0,
      invoiceDiscountPaisa: 0,
      totalDiscountPaisa: 0,
      vatPercent: 0,
      vatPaisa: 0,
      grandTotalPaisa: 50000,
      paidPaisa: 20000,
      duePaisa: 30000,
      changePaisa: 0,
      totalAmount: 500,
      paidAmount: 200,
      dueAmount: 300,
      paymentMethods: ['cash'],
      splitPayments: [],
      createdDate: '2026-12-08',
      createdAtIso: '2026-12-08T10:00:00Z',
      createdByEmail: 'a@b.com',
      createdByRole: 'owner',
      status: 'partial',
      notes: '',
      isDeleted: false,
    },
  ];

  const initial = buildSuggestedMessages({
    todayIso: '2026-12-10',
    centerName: 'SONALI',
    appointments: appts,
    labReports: reports,
    invoices,
    messageLogs: [],
  });
  assert.equal(initial.length, 3);
  assert.deepEqual(
    initial.map((s) => s.kind),
    ['visit_reminder', 'report_ready', 'due_reminder']
  );

  const afterSendingSerial = buildSuggestedMessages({
    todayIso: '2026-12-10',
    centerName: 'SONALI',
    appointments: appts,
    labReports: reports,
    invoices,
    messageLogs: [
      {
        id: 'm1',
        channel: 'whatsapp',
        templateKey: 'visit_reminder',
        patientName: 'Sadia',
        phone: '+8801711111111',
        messagePreview: 'test',
        refType: 'serial',
        refId: 'a1',
        sentByEmail: 'a@b.com',
        sentByRole: 'reception',
        createdAtIso: '2026-12-10T09:00:00Z',
      },
    ],
  });
  assert.equal(afterSendingSerial.length, 2);
});
