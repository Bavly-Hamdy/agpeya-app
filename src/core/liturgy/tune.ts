import type { LiturgyDay } from './types';

/** نوع الطقس/اللحن اللي بيتقال في اليوم. */
export type TuneId = 'annual' | 'kiahk' | 'festal' | 'fasting' | 'holyWeek' | 'palm';

/** سبب اختيار اللحن — بيُعرض للمستخدم تحت اللحن عشان يبان على أي أساس اتحدد. */
export type TuneRuleId =
  | 'holyWeek'
  | 'palmSunday'
  | 'crossFeast'
  | 'lordlyFeast'
  | 'nineveh'
  | 'greatLent'
  | 'lentWeekend'
  | 'nativityParamoun'
  | 'kiahk'
  | 'festalPeriod'
  | 'sunday'
  | 'monthDay29'
  | 'ordinary';

export interface TuneResult {
  tune: TuneId;
  rule: TuneRuleId;
}

const FEAST_TYPES = new Set(['feast', 'majorFeast', 'minorFeast', 'lordlyFeast']);

/**
 * اللحن مبني على قواعد «ملخص نظم طقوس وألحان صلوات الكنيسة القبطية على مدار العام»
 * (الأنبا تكلا): https://st-takla.org/Coptic-Faith-Creed-Dogma/Coptic-Rite-n-Ritual-Taks-Al-Kanisa/Orthodox-Rites-n-Rituals-001-Tokoos-Summery.html
 *
 * ده استنتاج من القواعد، مش جدول منشور لكل يوم، فبيتعرض في الواجهة على إنه استنتاج.
 * ترتيب الأولويات منصوص في الدالة، وكل حالة بترجّع سببها.
 */
export function resolveTune(day: LiturgyDay, weekday: number): TuneResult {
  const names = day.ce.map(([name]) => name);
  const has = (name: string) => names.includes(name);
  const month = day.c[1];
  const date = day.c[0];
  const isSunday = weekday === 0;
  const isWeekend = weekday === 0 || weekday === 6;
  const hasFeast = day.ce.some(([, type]) => FEAST_TYPES.has(type));

  // ١) أسبوع الآلام كله بلحن أدريبي (حزايني).
  if (day.cy === 'holyWeek') return { tune: 'holyWeek', rule: 'holyWeek' };

  // ٢) أحد الشعانين وأعياد الصليب.
  if (has('Palm Sunday')) return { tune: 'palm', rule: 'palmSunday' };
  if (has('Feast of the Cross') || has('Appearance of the Cross')) {
    return { tune: 'palm', rule: 'crossFeast' };
  }

  // ٣) الأعياد السيدية الكبيرة والصغيرة.
  if (hasFeast) return { tune: 'festal', rule: 'lordlyFeast' };

  // ٤) الأصوام: يونان، والصوم الكبير (السبت والأحد فيه بالطقس السنوي).
  if (day.cy === 'jonah') return { tune: 'fasting', rule: 'nineveh' };
  if (day.cy === 'greatLent') {
    return isWeekend ? { tune: 'annual', rule: 'lentWeekend' } : { tune: 'fasting', rule: 'greatLent' };
  }

  // ٥) برامون الميلاد بالطقس السنوي، وشهر كيهك قبله باللحن الكيهكي.
  if (has('Nativity Paramoun')) return { tune: 'annual', rule: 'nativityParamoun' };
  if (month === 4 && date <= 27) return { tune: 'kiahk', rule: 'kiahk' };

  // ٦) فترات الطقس الفرايحي.
  if (day.cy === 'holyFifty') return { tune: 'festal', rule: 'festalPeriod' };
  if (month === 1 && date <= 16) return { tune: 'festal', rule: 'festalPeriod' };
  if (month === 4 && date >= 28) return { tune: 'festal', rule: 'festalPeriod' };
  if (month === 5 && date <= 6) return { tune: 'festal', rule: 'festalPeriod' };
  if (month === 5 && date >= 11 && date <= 13) return { tune: 'festal', rule: 'festalPeriod' };

  // ٧) الأحد فرايحي في غير المواسم اللي فوق.
  if (isSunday) return { tune: 'festal', rule: 'sunday' };

  // ٨) تذكار ٢٩ كل شهر قبطي، ما عدا طوبة وأمشير.
  if (date === 29 && month !== 5 && month !== 6) return { tune: 'festal', rule: 'monthDay29' };

  return { tune: 'annual', rule: 'ordinary' };
}
