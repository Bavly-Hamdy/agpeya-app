/**
 * ذاكرة المزامنة: آخر وقت وآخر قيمة معروفين لكل سجل.
 *
 * ليه محتاجينها: أغلب بياناتنا محفوظة كقوائم بلا وقت (أيام الصوم، الأهداف).
 * لو ختمنا كل سجل بوقت «دلوقتي» عند كل مزامنة، أي تعديل محلي هيبان دايمًا
 * أحدث من السيرفر — حتى لو السيرفر هو اللي عدّل. فالختم بيحصل مرة واحدة وقت
 * التعديل الحقيقي: بنقارن القيمة الحالية بآخر قيمة شافها السيرفر، ولو مختلفة
 * يبقى المستخدم عدّلها دلوقتي، وبنختمها بوقت دلوقتي.
 */
import type { RecordMap } from './merge';

export const SYNC_META_KEY = 'agpeya.sync.v1';

export interface KeyMeta {
  /** وقت آخر تعديل معروف لكل سجل. */
  times: Record<string, number>;
  /** آخر قيمة اتزامنت لكل سجل (نص) — للمقارنة بس. */
  values: Record<string, string>;
}

export type SyncMeta = Record<string, KeyMeta>;

const EMPTY_KEY_META: KeyMeta = { times: {}, values: {} };

export function parseMeta(raw: string | null): SyncMeta {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: SyncMeta = {};
    for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!value || typeof value !== 'object') continue;
      const item = value as Record<string, unknown>;
      const times: Record<string, number> = {};
      const values: Record<string, string> = {};
      if (item.times && typeof item.times === 'object') {
        for (const [id, t] of Object.entries(item.times as Record<string, unknown>)) {
          if (typeof t === 'number') times[id] = t;
        }
      }
      if (item.values && typeof item.values === 'object') {
        for (const [id, v] of Object.entries(item.values as Record<string, unknown>)) {
          if (typeof v === 'string') values[id] = v;
        }
      }
      out[key] = { times, values };
    }
    return out;
  } catch {
    return {};
  }
}

export function serializeMeta(meta: SyncMeta): string {
  return JSON.stringify(meta);
}

function valueKey(record: { v: unknown; d?: boolean }): string {
  return JSON.stringify([record.v ?? null, Boolean(record.d)]);
}

/**
 * بيختم السجلات اللي المستخدم عدّلها من آخر مزامنة. السجل اللي جاله وقت من
 * مصدره (زي `updatedAt` بتاع الإشارة) بيسيبه زي ما هو.
 */
export function stampLocal(
  key: string,
  map: RecordMap,
  meta: SyncMeta,
  now: number,
  remote: RecordMap = {},
): RecordMap {
  const known = meta[key];
  /*
   * أول مزامنة للمفتاح ده على الجهاز ده: مفيش قيمة معروفة نقارن بيها، فكل
   * السجلات المحلية كانت بتتحسب «اتعدّلت دلوقتي» وتاخد وقت أكبر من أي حاجة
   * على السيرفر. ده كان بيمسح شغل جهاز تاني: جهاز ب أول مزامنة عنده عدّاد
   * تسبيح ٥ كان بيقلب عدّاد السيرفر ١٠٠ إلى ٥.
   *
   * الصح إن السيرفر يكسب: بنسيب الوقت صفر، فالدمج بيعتبر نسخة السيرفر أحدث
   * لو موجودة، ولو مش موجودة السجل بيترفع زي ما هو. أول دورة ناجحة
   * `rememberMeta` بتسجّل القيم، وبعد كده أي تعديل حقيقي بياخد وقته.
   */
  const firstSyncForKey = !known || Object.keys(known.values).length === 0;
  const source = known ?? EMPTY_KEY_META;
  const out: RecordMap = {};
  for (const [id, record] of Object.entries(map)) {
    if (record.t > 0) {
      out[id] = record;
      continue;
    }
    if (firstSyncForKey) {
      /*
       * السجل موجود على السيرفر؟ السيرفر يكسب (وقت صفر = أقدم من أي وقت حقيقي).
       * مش موجود؟ يبقى ده سجل الجهاز ده، وبياخد وقت حقيقي — لو ساب صفر كان
       * هيترفع بوقت صفر، وجهاز تاني أول مزامنة كان هيعتبر نفسه أحدث منه
       * بغلط ويكتب فوقه.
       */
      out[id] = { ...record, t: remote[id] ? 0 : Math.max(now, 1) };
      continue;
    }
    const previousValue = source.values[id];
    const previousTime = source.times[id] ?? 0;
    const changed = previousValue !== valueKey(record);
    out[id] = { ...record, t: changed ? Math.max(now, previousTime + 1) : previousTime };
  }
  return out;
}

/** بيتذكّر شكل السجلات بعد ما اتزامنت — للمقارنة في المرة الجاية. */
export function rememberMeta(key: string, map: RecordMap, meta: SyncMeta): SyncMeta {
  const times: Record<string, number> = {};
  const values: Record<string, string> = {};
  for (const [id, record] of Object.entries(map)) {
    times[id] = record.t;
    values[id] = valueKey(record);
  }
  return { ...meta, [key]: { times, values } };
}
