/**
 * عدد الأيام بالعربي السليم: «يوم واحد»، «يومين»، «٣ أيام»، «٢٢ يوم».
 * مكان واحد، عشان كل شاشة ما تخترعش صيغة.
 */
import { formatNumber } from './strings';
import type { LanguageCode } from '../agpeya/schema';

export interface DaysTranslator {
  (key: 'yearDaysZero' | 'yearDaysOne' | 'yearDaysTwo' | 'yearDaysFew' | 'yearDaysMany', vars?: { n: string }): string;
}

export function daysLabel(count: number, language: LanguageCode, t: DaysTranslator): string {
  const n = formatNumber(count, language);
  if (count === 0) return t('yearDaysZero');
  if (count === 1) return t('yearDaysOne');
  if (language !== 'ar') return t('yearDaysFew', { n });
  if (count === 2) return t('yearDaysTwo');
  if (count <= 10) return t('yearDaysFew', { n });
  return t('yearDaysMany', { n });
}
