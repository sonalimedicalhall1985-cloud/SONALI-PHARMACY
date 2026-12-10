import type { AppLanguage } from '../../../types';
import { messagesBn, type MessagesLocaleKey } from './bn';
import { messagesEn } from './en';

export function tMsg(lang: AppLanguage, key: MessagesLocaleKey): string {
  return lang === 'bn' ? messagesBn[key] : messagesEn[key];
}

export const tMessages = tMsg;
