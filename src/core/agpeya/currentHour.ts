/**
 * الساعة اللي وقتها الآن: آخر ساعة بدأت قبل دلوقتي، وإلا آخر ساعة في اليوم.
 *
 * نفس القاعدة اللي في كارت الرئيسية بالظبط، بس في دالة واحدة عشان الاختصار
 * على شاشة الموبايل (والودجت) يفتحوا نفس الساعة اللي الرئيسية بتقول عليها.
 */
import { clockMinutes, nowMinutes } from './clock';
import type { HourId } from './schema';
import { HOUR_IDS } from './schema';
import { getHourSummary } from './index';

export function currentHourId(now: Date = new Date()): HourId {
  const timed = HOUR_IDS.map((id) => {
    const summary = getHourSummary(id);
    const minutes = summary ? clockMinutes(summary.time) : null;
    return { id, minutes };
  }).filter((item): item is { id: HourId; minutes: number } => item.minutes !== null);

  if (timed.length === 0) return HOUR_IDS[0];
  // الترتيب لازم يكون بوقت الساعة، مش بترتيب الفهرس الطقسي: النوم (١٢ ص) آخر
  // الفهرس لكن وقتها ٠، فمن غير الترتيب ده الساعة الغلط بتتختار.
  const sorted = [...timed].sort((a, b) => a.minutes - b.minutes);
  const minutes = nowMinutes(now);
  const started = sorted.filter((item) => item.minutes <= minutes);
  return started.length > 0 ? started[started.length - 1].id : sorted[sorted.length - 1].id;
}
