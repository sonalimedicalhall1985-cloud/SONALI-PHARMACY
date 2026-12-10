import type { AppLanguage } from '../../../types';
import { reportsBn, type ReportsLocaleKey } from './bn';
import { reportsEn } from './en';

export function tReports(language: AppLanguage, key: ReportsLocaleKey): string {
  return (language === 'bn' ? reportsBn : reportsEn)[key];
}
