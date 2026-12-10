import { bn, type TranslationDictionary, type TranslationKey } from './bn';
import { en } from './en';
import type { AppLanguage } from '../types';

export const LOCALES: Record<AppLanguage, TranslationDictionary> = {
  bn,
  en,
};

export function translate(language: AppLanguage, key: TranslationKey): string {
  return LOCALES[language]?.[key] ?? bn[key];
}

export type { TranslationKey, TranslationDictionary };
