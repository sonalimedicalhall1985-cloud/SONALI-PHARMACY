import type { TranslationDictionary } from './bn';
import { enClinical } from './enClinical';
import { enCore } from './enCore';

export const en: TranslationDictionary = {
  ...enCore,
  ...enClinical,
};
