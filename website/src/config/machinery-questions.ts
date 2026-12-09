import { translateRaw } from '../lib/i18n';
import type { Locale } from './site.config';

export function machineryQuestions(locale: Locale) {
  return translateRaw<[string, string][]>(locale, 'home.faqItems', []);
}
