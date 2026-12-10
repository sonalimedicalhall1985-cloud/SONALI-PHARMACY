import type { MessageTemplateMap } from '../types';

export const DEFAULT_TEMPLATES_BN: MessageTemplateMap = {
  serial_confirm:
    '{center}: প্রিয় {name}, {doctor}-এর জন্য আপনার সিরিয়াল #{serial} নিশ্চিত হয়েছে ({date} {time})।',
  visit_reminder:
    '{center}: প্রিয় {name}, আগামীকাল ({date}) {doctor}-এর সিরিয়াল #{serial}। সময়মতো উপস্থিত থাকুন।',
  report_ready:
    '{center}: প্রিয় {name}, আপনার "{test}" ল্যাব রিপোর্ট প্রস্তুত হয়েছে। সংগ্রহের জন্য কেন্দ্র থেকে যোগাযোগ করুন।',
  due_reminder:
    '{center}: প্রিয় {name}, আপনার বকেয়া ৳{due} (তারিখ {date}) পরিশোধের অনুরোধ রইল। ধন্যবাদ।',
};

export const messagesBn = {
  msgCenterTitle: 'এসএমএস ও হোয়াটসঅ্যাপ',
  msgCenterSubtitle: 'প্রস্তাবিত রিমাইন্ডার, টেমপ্লেট ও পাঠানোর লগ',
  tabSuggested: 'প্রস্তাবিত',
  tabTemplates: 'টেমপ্লেট',
  tabLog: 'পাঠানো লগ',
  sugVisitHeader: 'আগামীকালের সিরিয়াল',
  sugReportHeader: 'প্রস্তুত রিপোর্ট',
  sugDueHeader: 'পুরাতন বাকি',
  sugEmpty: 'এই মুহূর্তে কোনো প্রস্তাবিত মেসেজ নেই।',
  sendWaShort: 'WA',
  sendSmsShort: 'SMS',
  sendWaFull: 'হোয়াটসঅ্যাপ',
  sendSmsFull: 'এসএমএস',
  sentLoggedToast: 'মেসেজ লগ সংরক্ষিত হয়েছে',
  queuedOfflineToast: 'অফলাইনে লগ সংরক্ষিত — অনলাইনে সিঙ্ক হবে',
  noValidPhoneHint: 'সঠিক +880 মোবাইল নম্বর নেই',
  tplSerialLabel: 'সিরিয়াল কনফার্মেশন',
  tplVisitLabel: 'ভিজিট রিমাইন্ডার',
  tplReportLabel: 'রিপোর্ট প্রস্তুত',
  tplDueLabel: 'বকেয়া রিমাইন্ডার',
  tplVarsHint: 'ব্যবহারযোগ্য টোকেন: {name}, {serial}, {date}, {time}, {doctor}, {test}, {due}, {center}',
  saveTemplatesBtn: 'টেমপ্লেট সংরক্ষণ',
  savingLabel: 'সংরক্ষণ হচ্ছে...',
  templatesSavedToast: 'টেমপ্লেট সংরক্ষিত হয়েছে।',
  resetDefaultBtn: 'ডিফল্ট ফিরিয়ে আনুন',
  pendingSyncLabel: 'অফলাইন লগ বাকি',
  syncNowBtn: 'সিঙ্ক করুন',
  logEmpty: 'এখনো কোনো মেসেজ পাঠানো হয়নি।',
  ref_patient: 'রোগী',
  ref_serial: 'সিরিয়াল',
  ref_report: 'রিপোর্ট',
  ref_due: 'বকেয়া',
  ref_reorder: 'রিঅর্ডার',
} as const;

export type MessagesLocaleKey = keyof typeof messagesBn;
