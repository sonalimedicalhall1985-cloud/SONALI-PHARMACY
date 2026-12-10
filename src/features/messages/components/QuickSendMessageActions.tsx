import React from 'react';
import { MessageCircle, MessageSquare } from 'lucide-react';
import type { AppLanguage, UserRole } from '../../../types';
import { tMessages } from '../i18n';
import { DEFAULT_MESSAGE_TEMPLATE_CONFIG, logMessageSend } from '../services/messageService';
import type {
  MessageChannel,
  MessageRefType,
  MessageTemplateConfig,
  MessageTemplateKey,
  MessageTemplateVars,
} from '../types';
import { buildSmsUrl, buildWhatsAppUrl, renderMessageTemplate } from '../utils/messageLinks';

interface QuickSendMessageActionsProps {
  language: AppLanguage;
  actorRole: UserRole;
  templateKey: MessageTemplateKey;
  templates?: MessageTemplateConfig;
  vars: MessageTemplateVars;
  patientId?: string;
  patientName: string;
  phone: string;
  refType: MessageRefType;
  refId: string;
  compact?: boolean;
  onLogged?: (msg: string) => void;
}

export const QuickSendMessageActions: React.FC<QuickSendMessageActionsProps> = ({
  language,
  actorRole,
  templateKey,
  templates,
  vars,
  patientId,
  patientName,
  phone,
  refType,
  refId,
  compact = true,
  onLogged,
}) => {
  const activeTemplates = templates ?? DEFAULT_MESSAGE_TEMPLATE_CONFIG;
  const rawTemplate = activeTemplates[language][templateKey];
  const rendered = renderMessageTemplate(rawTemplate, vars);
  const waUrl = buildWhatsAppUrl(phone, rendered);
  const smsUrl = buildSmsUrl(phone, rendered);

  const handleLog = (channel: MessageChannel) => {
    void logMessageSend({
      channel,
      templateKey,
      patientId,
      patientName,
      phone,
      messagePreview: rendered,
      refType,
      refId,
      actorRole,
    }).then((res) => {
      onLogged?.(
        tMessages(language, res.queuedOffline ? 'queuedOfflineToast' : 'sentLoggedToast')
      );
    }).catch(() => {
      // Errors are logged via handleFirestoreError
    });
  };

  if (!waUrl || !smsUrl) {
    return (
      <span className="text-[11px] font-medium text-app-muted whitespace-nowrap">
        {tMessages(language, 'noValidPhoneHint')}
      </span>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 shrink-0">
      <a
        href={waUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => handleLog('whatsapp')}
        aria-label={`${tMessages(language, 'sendWaFull')} (${patientName})`}
        className="min-h-11 px-2.5 rounded-[10px] border border-app-border bg-app-success-soft text-app-success text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap hover:opacity-90"
      >
        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
        <span>{tMessages(language, compact ? 'sendWaShort' : 'sendWaFull')}</span>
      </a>
      <a
        href={smsUrl}
        onClick={() => handleLog('sms')}
        aria-label={`${tMessages(language, 'sendSmsFull')} (${patientName})`}
        className="min-h-11 px-2.5 rounded-[10px] border border-app-border bg-app-accent-soft text-app-accent text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap hover:opacity-90"
      >
        <MessageSquare className="w-3.5 h-3.5 shrink-0" />
        <span>{tMessages(language, compact ? 'sendSmsShort' : 'sendSmsFull')}</span>
      </a>
    </div>
  );
};
