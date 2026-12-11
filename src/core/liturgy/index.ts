import type { LiturgyDay } from './types';

export * from './types';
export * from './labels';
export { COPTIC_MONTHS, copticYearLength, copticYearStart, gregorianToCoptic } from './coptic';
export type { CopticDate } from './coptic';
export { resolveTune } from './tune';
export type { TuneId, TuneResult, TuneRuleId } from './tune';

/**
 * بيانات الطقس بتتحمّل بالسنة، فالتطبيق بيفتح سنة اليوم بس (chunk لوحده)
 * وبيفضل شغّال أوفلاين بعد التحميل.
 */
const YEAR_LOADERS: Record<number, () => Promise<{ default: unknown }>> = {
  2026: () => import('./data/2026.json'),
  2027: () => import('./data/2027.json'),
  2028: () => import('./data/2028.json'),
  2029: () => import('./data/2029.json'),
};

export const LITURGY_YEARS: number[] = Object.keys(YEAR_LOADERS)
  .map(Number)
  .sort((a, b) => a - b);

/** المصدر اللي اتسحبت منه البيانات — بيظهر في الواجهة عشان يبان منين جت. */
export const LITURGY_SOURCE = {
  name: 'coptic.io',
  url: 'https://coptic.io',
  fetchedAt: '2026-12-11',
} as const;

export function isoDate(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

/** كل أيام سنة كاملة من بيانات الطقس، أو null لو السنة مش متغطية. */
export async function loadLiturgyYear(year: number): Promise<LiturgyDay[] | null> {
  const loader = YEAR_LOADERS[year];
  if (!loader) return null;
  const module = await loader();
  return module.default as LiturgyDay[];
}

/** يوم الطقس المطابق لتاريخ ميلادي، أو null لو السنة مش متغطية بالبيانات. */
export async function loadLiturgyDay(date: Date): Promise<LiturgyDay | null> {
  const loader = YEAR_LOADERS[date.getFullYear()];
  if (!loader) return null;
  const module = await loader();
  const days = module.default as LiturgyDay[];
  const key = isoDate(date);
  return days.find((day) => day.d === key) ?? null;
}
