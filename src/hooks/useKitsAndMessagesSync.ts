import { useEffect, useState } from 'react';
import { useOnlineStatus } from './useOnlineStatus';
import type { UserRole } from '../types';
import { subscribeLabKits } from '../features/kits/services/kitListeners';
import { flushOfflineKitQueue } from '../features/kits/services/kitService';
import type { LabKitRecord } from '../features/kits/types';
import {
  DEFAULT_MESSAGE_TEMPLATE_CONFIG,
  flushOfflineMessageLogs,
  subscribeMessageLogs,
  subscribeMessageTemplates,
} from '../features/messages/services/messageService';
import type { MessageLogRecord, MessageTemplateConfig } from '../features/messages/types';

export function useKitsAndMessagesSync(params: {
  enabled: boolean;
  actualRole: UserRole;
}) {
  const { enabled, actualRole } = params;
  const isOnline = useOnlineStatus();

  const [labKits, setLabKits] = useState<LabKitRecord[]>([]);
  const [messageTemplates, setMessageTemplates] = useState<MessageTemplateConfig>(
    DEFAULT_MESSAGE_TEMPLATE_CONFIG
  );
  const [messageLogs, setMessageLogs] = useState<MessageLogRecord[]>([]);

  useEffect(() => {
    if (!enabled) {
      setLabKits([]);
      setMessageTemplates(DEFAULT_MESSAGE_TEMPLATE_CONFIG);
      setMessageLogs([]);
      return;
    }

    const unsubKits = subscribeLabKits(true, setLabKits);
    const unsubTemplates = subscribeMessageTemplates(true, setMessageTemplates);
    const unsubLogs = subscribeMessageLogs(true, setMessageLogs);

    return () => {
      unsubKits();
      unsubTemplates();
      unsubLogs();
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !isOnline) return;
    if (actualRole === 'owner' || actualRole === 'lab') {
      void flushOfflineKitQueue(actualRole);
    }
    void flushOfflineMessageLogs(actualRole);
  }, [enabled, isOnline, actualRole]);

  return {
    labKits,
    messageTemplates,
    messageLogs,
  };
}
