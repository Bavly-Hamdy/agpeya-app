/**
 * الأصوام الموسمية: قايمة واحدة في مكان واحد.
 *
 * أي شاشة أو حساب محتاج يعرف «إيه الصوم الموسمي» بيقرا من هنا. زمان كانت
 * القايمة مكتوبة في مكانين، وأي تعديل في واحد منهم كان بيسيب التاني غلط.
 *
 * الأصوام الأسبوعية (الأربع والجمعة) مش هنا: مالهاش بداية ونهاية، وبتتكرر.
 */
export const SEASONAL_FASTS: readonly string[] = [
  'Advent Fast',
  'Nativity Paramoun',
  'Theophany Paramoun',
  'Fast of Nineveh',
  'Great Lent',
  'Good Friday',
  "Apostles' Fast",
  'St. Mary Fast',
];

/**
 * «الجمعة العظيمة» جوّه الصوم الكبير مش صوم لوحده: بنحسبها من أيام الصوم
 * الكبير عشان الصوم يطلع سلسلة واحدة (٥٥ يوم) مش قطعتين.
 */
export function seasonKey(name: string): string {
  return name === 'Good Friday' ? 'Great Lent' : name;
}

/** هل الاسم ده صوم موسمي؟ */
export function isSeasonalFast(name: string | null | undefined): name is string {
  return typeof name === 'string' && SEASONAL_FASTS.includes(name);
}

/** أنواع المناسبات اللي بتتحسب «عيد» في التطبيق (إفطار صوم أو مناسبة). */
export const FEAST_TYPES: ReadonlySet<string> = new Set([
  'feast',
  'majorFeast',
  'lordlyFeast',
  'minorFeast',
]);

/** هل اليوم ده فيه عيد؟ */
export function isFeastDay(day: { ce?: [string, string][] }): boolean {
  return (day.ce ?? []).some(([, type]) => FEAST_TYPES.has(type));
}
