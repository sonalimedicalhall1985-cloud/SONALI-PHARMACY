export type MessageTemplateKey =
  | 'serial_confirm'
  | 'visit_reminder'
  | 'report_ready'
  | 'due_reminder';

export type MessageChannel = 'whatsapp' | 'sms';

export type MessageRefType = 'patient' | 'serial' | 'report' | 'due' | 'reorder';

export type MessageTemplateMap = Record<MessageTemplateKey, string>;

export interface MessageTemplateConfig {
  bn: MessageTemplateMap;
  en: MessageTemplateMap;
  updatedBy?: string;
  updatedAtIso?: string;
}

export interface MessageLogRecord {
  id: string;
  channel: MessageChannel;
  templateKey: MessageTemplateKey | 'reorder';
  patientId?: string;
  patientName: string;
  phone: string;
  messagePreview: string;
  refType: MessageRefType;
  refId: string;
  sentByEmail: string;
  sentByRole: string;
  createdAtIso: string;
  createdAt?: unknown;
  pendingSync?: boolean;
}

export interface MessageTemplateVars {
  name?: string;
  serial?: string | number;
  date?: string;
  time?: string;
  doctor?: string;
  test?: string;
  due?: string | number;
  center?: string;
}

export interface MessageSuggestionItem {
  id: string;
  kind: 'visit_reminder' | 'report_ready' | 'due_reminder';
  refType: MessageRefType;
  refId: string;
  patientId?: string;
  patientName: string;
  phone: string;
  subtitle: string;
  vars: MessageTemplateVars;
}
