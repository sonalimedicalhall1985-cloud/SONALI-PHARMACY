import type { MessageChannel, MessageRefType, MessageTemplateKey } from '../types';

const MSG_OFFLINE_KEY = 'sonali_dc_msg_offline_queue_v1';

export interface OfflineMessageLogEntry {
  id: string;
  channel: MessageChannel;
  templateKey: MessageTemplateKey | 'reorder';
  patientId?: string;
  patientName: string;
  phone: string;
  messagePreview: string;
  refType: MessageRefType;
  refId: string;
  queuedAtIso: string;
}

export function loadOfflineMessageQueue(): OfflineMessageLogEntry[] {
  try {
    const raw = localStorage.getItem(MSG_OFFLINE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OfflineMessageLogEntry[]) : [];
  } catch {
    return [];
  }
}

export function enqueueOfflineMessageLog(entry: OfflineMessageLogEntry): OfflineMessageLogEntry[] {
  const next = [...loadOfflineMessageQueue(), entry];
  try {
    localStorage.setItem(MSG_OFFLINE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function removeOfflineMessageLog(id: string): OfflineMessageLogEntry[] {
  const next = loadOfflineMessageQueue().filter((item) => item.id !== id);
  try {
    localStorage.setItem(MSG_OFFLINE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
  return next;
}
