import { bnClinical } from './bnClinical';
import { bnCore } from './bnCore';

export const bn = {
  ...bnCore,
  ...bnClinical,
} as const;

export type TranslationKey = keyof typeof bn;
export type TranslationDictionary = Record<TranslationKey, string>;
