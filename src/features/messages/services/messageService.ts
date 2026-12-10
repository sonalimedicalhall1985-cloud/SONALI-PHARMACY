import {
  auth,
  buildFirestoreErrorInfo,
  collection,
  db,
  doc,
  handleFirestoreError,
  limit,
  onSnapshot,
  OperationType,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
} from '../../../firebase';
import type { UserRole } from '../../../types';
import { normalizeEmail } from '../../../utils/roles';
import { DEFAULT_TEMPLATES_BN } from '../i18n/bn';
import { DEFAULT_TEMPLATES_EN } from '../i18n/en';
import type {
  MessageChannel,
  MessageLogRecord,
  MessageRefType,
  MessageTemplateConfig,
  MessageTemplateKey,
} from '../types';
import {
  enqueueOfflineMessageLog,
  loadOfflineMessageQueue,
  removeOfflineMessageLog,
} from './messageOfflineQueue';

export const DEFAULT_MESSAGE_TEMPLATE_CONFIG: MessageTemplateConfig = {
  bn: DEFAULT_TEMPLATES_BN,
  en: DEFAULT_TEMPLATES_EN,
};

function makeMsgDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function subscribeMessageTemplates(
  enabled: boolean,
  onData: (config: MessageTemplateConfig) => void
): () => void {
  if (!enabled) {
    onData(DEFAULT_MESSAGE_TEMPLATE_CONFIG);
    return () => {};
  }
  const path = 'messageTemplates/defaultConfig';
  return onSnapshot(
    doc(db, 'messageTemplates', 'defaultConfig'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_MESSAGE_TEMPLATE_CONFIG);
        return;
      }
      const raw = snap.data() as Partial<MessageTemplateConfig>;
      onData({
        bn: { ...DEFAULT_TEMPLATES_BN, ...(raw.bn ?? {}) },
        en: { ...DEFAULT_TEMPLATES_EN, ...(raw.en ?? {}) },
        updatedBy: raw.updatedBy,
        updatedAtIso: raw.updatedAtIso,
      });
    },
    (error) => {
      console.error(
        'Message Templates Listener Error:',
        JSON.stringify(buildFirestoreErrorInfo(error, OperationType.GET, path))
      );
      onData(DEFAULT_MESSAGE_TEMPLATE_CONFIG);
    }
  );
}

export function subscribeMessageLogs(
  enabled: boolean,
  onData: (logs: MessageLogRecord[]) => void
): () => void {
  if (!enabled) {
    onData([]);
    return () => {};
  }
  const path = 'messageLogs';
  return onSnapshot(
    query(collection(db, path), limit(200)),
    (snap) => {
      const rows: MessageLogRecord[] = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<MessageLogRecord, 'id'>) }))
        .sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''))
        .slice(0, 200);
      onData(rows);
    },
    (error) => {
      console.error(
        'Message Logs Listener Error:',
        JSON.stringify(buildFirestoreErrorInfo(error, OperationType.LIST, path))
      );
    }
  );
}

export async function saveMessageTemplates(params: {
  config: MessageTemplateConfig;
  actorRole: UserRole;
}): Promise<void> {
  const user = auth.currentUser;
  const actorEmail = normalizeEmail(user?.email);
  if (!user || !actorEmail) throw new Error('Authentication required');

  const nowIso = new Date().toISOString();
  try {
    await setDoc(doc(db, 'messageTemplates', 'defaultConfig'), {
      bn: params.config.bn,
      en: params.config.en,
      updatedBy: actorEmail,
      updatedAtIso: nowIso,
      updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, 'auditLogs', makeMsgDocId('aud_tpl')), {
      action: 'settings_update',
      actorUid: user.uid,
      actorEmail,
      actorRole: params.actorRole,
      targetId: 'messageTemplates/defaultConfig',
      details: 'Updated SMS/WhatsApp bn/en message templates',
      clientTimestampIso: nowIso,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'messageTemplates/defaultConfig');
  }
}

export async function logMessageSend(params: {
  channel: MessageChannel;
  templateKey: MessageTemplateKey | 'reorder';
  patientId?: string;
  patientName: string;
  phone: string;
  messagePreview: string;
  refType: MessageRefType;
  refId: string;
  actorRole: UserRole;
  logIdOverride?: string;
}): Promise<{ queuedOffline: boolean }> {
  const user = auth.currentUser;
  const actorEmail = normalizeEmail(user?.email);
  if (!user || !actorEmail) throw new Error('Authentication required');

  const logId = params.logIdOverride || makeMsgDocId('msg');
  const nowIso = new Date().toISOString();
  const cleanName = params.patientName.trim().slice(0, 120) || 'Patient';
  const cleanPhone = params.phone.trim().slice(0, 24);
  const cleanPreview = params.messagePreview.trim().slice(0, 500);
  const cleanRefId = params.refId.trim().slice(0, 128) || 'manual';

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    enqueueOfflineMessageLog({
      id: logId,
      channel: params.channel,
      templateKey: params.templateKey,
      patientId: params.patientId,
      patientName: cleanName,
      phone: cleanPhone,
      messagePreview: cleanPreview,
      refType: params.refType,
      refId: cleanRefId,
      queuedAtIso: nowIso,
    });
    return { queuedOffline: true };
  }

  try {
    const logRef = doc(db, 'messageLogs', logId);
    await runTransaction(db, async (tx) => {
      const existing = await tx.get(logRef);
      if (existing.exists()) return;

      tx.set(logRef, {
        channel: params.channel,
        templateKey: params.templateKey,
        ...(params.patientId && params.patientId !== 'walk_in' ? { patientId: params.patientId } : {}),
        patientName: cleanName,
        phone: cleanPhone,
        messagePreview: cleanPreview,
        refType: params.refType,
        refId: cleanRefId,
        sentByEmail: actorEmail,
        sentByRole: params.actorRole,
        createdAtIso: nowIso,
        createdAt: serverTimestamp(),
      });

      tx.set(doc(db, 'auditLogs', makeMsgDocId('aud_msg')), {
        action: 'message_send',
        actorUid: user.uid,
        actorEmail,
        actorRole: params.actorRole,
        targetId: cleanRefId,
        details: `${params.channel.toUpperCase()} (${params.templateKey}) to ${cleanName} (${cleanPhone})`.slice(0, 500),
        clientTimestampIso: nowIso,
        createdAt: serverTimestamp(),
      });
    });
    return { queuedOffline: false };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `messageLogs/${logId}`);
  }
}

export async function flushOfflineMessageLogs(actorRole: UserRole): Promise<number> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 0;
  const queued = loadOfflineMessageQueue();
  if (queued.length === 0) return 0;

  let flushed = 0;
  for (const item of queued) {
    try {
      await logMessageSend({
        channel: item.channel,
        templateKey: item.templateKey,
        patientId: item.patientId,
        patientName: item.patientName,
        phone: item.phone,
        messagePreview: item.messagePreview,
        refType: item.refType,
        refId: item.refId,
        actorRole,
        logIdOverride: item.id,
      });
      removeOfflineMessageLog(item.id);
      flushed += 1;
    } catch {
      break;
    }
  }
  return flushed;
}
