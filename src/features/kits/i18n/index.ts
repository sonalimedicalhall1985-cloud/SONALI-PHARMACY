import type { AppLanguage } from '../../../types';
import { kitsBn, type KitsLocaleKey } from './bn';
import { kitsEn } from './en';

export function tKits(lang: AppLanguage, key: KitsLocaleKey): string {
  return lang === 'bn' ? kitsBn[key] : kitsEn[key];
}
