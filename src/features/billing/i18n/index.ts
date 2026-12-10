import type { AppLanguage } from '../../../types';
import { billingBn, type BillingTranslationKey } from './bn';
import { billingEn } from './en';

export function tBill(language: AppLanguage, key: BillingTranslationKey): string {
  return language === 'bn' ? billingBn[key] : billingEn[key];
}
