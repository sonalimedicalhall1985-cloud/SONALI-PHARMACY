import type { MessageTemplateMap } from '../types';
import type { MessagesLocaleKey } from './bn';

export const DEFAULT_TEMPLATES_EN: MessageTemplateMap = {
  serial_confirm:
    '{center}: Dear {name}, your serial #{serial} with {doctor} is confirmed for {date} {time}.',
  visit_reminder:
    '{center}: Reminder for {name} — serial #{serial} with {doctor} is tomorrow ({date}). Please arrive on time.',
  report_ready:
    '{center}: Dear {name}, your "{test}" lab report is ready for collection.',
  due_reminder:
    '{center}: Dear {name}, friendly reminder for your outstanding balance of ৳{due} from {date}. Thank you.',
};

export const messagesEn: Record<MessagesLocaleKey, string> = {
  msgCenterTitle: 'SMS & WhatsApp',
  msgCenterSubtitle: 'Suggestions, templates & send history',
  tabSuggested: 'Suggested',
  tabTemplates: 'Templates',
  tabLog: 'Send Log',
  sugVisitHeader: "Tomorrow's Serials",
  sugReportHeader: 'Ready Reports',
  sugDueHeader: 'Old Dues',
  sugEmpty: 'All caught up — no pending suggestions right now.',
  sendWaShort: 'WA',
  sendSmsShort: 'SMS',
  sendWaFull: 'WhatsApp',
  sendSmsFull: 'SMS',
  sentLoggedToast: 'Message send logged',
  queuedOfflineToast: 'Logged offline — will sync online',
  noValidPhoneHint: 'Valid +880 mobile needed',
  tplSerialLabel: 'Serial Confirmation',
  tplVisitLabel: 'Visit Reminder',
  tplReportLabel: 'Report Ready',
  tplDueLabel: 'Due Reminder',
  tplVarsHint: 'Tokens: {name}, {serial}, {date}, {time}, {doctor}, {test}, {due}, {center}',
  saveTemplatesBtn: 'Save Templates',
  savingLabel: 'Saving...',
  templatesSavedToast: 'Templates saved successfully.',
  resetDefaultBtn: 'Reset Defaults',
  pendingSyncLabel: 'Offline logs pending',
  syncNowBtn: 'Sync Now',
  logEmpty: 'No messages logged yet.',
  ref_patient: 'Patient',
  ref_serial: 'Serial',
  ref_report: 'Report',
  ref_due: 'Due',
  ref_reorder: 'Reorder',
} as const;
