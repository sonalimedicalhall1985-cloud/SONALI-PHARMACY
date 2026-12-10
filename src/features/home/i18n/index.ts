import type { AppLanguage } from '../../../types';
import { homeBn, type HomeLocaleKey } from './bn';
import { homeEn } from './en';

export function tHome(language: AppLanguage, key: HomeLocaleKey): string {
  return language === 'en' ? homeEn[key] : homeBn[key];
}
