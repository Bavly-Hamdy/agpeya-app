/**
 * محرك المزامنة: منطق صافي بلا شبكة وبلا تخزين.
 *
 * الشغل كله هنا هو سؤال واحد: عندي نسختين من نفس البيانات، واحدة على الجهاز
 * وواحدة على السيرفر — إيه اللي يطلع منهما؟ القاعدة الأساسية إن كل سجل صغير
 * (يوم صوم، إشارة، موضع قراءة…) بيتقارن لوحده، مش الملف كله. كده جهازين
 * بيعدّلوا حاجات مختلفة في نفس الوقت ما بيمسحوش شغل بعض.
 *
 * الوقت اللي بيحكم مين الأحدث هو وقت السيرفر (Firestore serverTimestamp)،
 * مش ساعة الجهاز — عشان فرق الساعات بين الأجهزة ما يقلبش النتيجة.
 */

/** سجل واحد: القيمة، وقت آخر تعديل، وهل اتشال. */
export interface SyncRecord {
  /** القيمة نفسها؛ شكلها بيختلف حسب المفتاح (بوليان، رقم، كائن…). */
  v: unknown;
  /** وقت آخر تعديل بالميللي ثانية (وقت السيرفر). */
  t: number;
  /** محذوف؟ بنسيب السجل علامة بدل ما نشيله، عشان ما يرجعش من جهاز تاني. */
  d?: boolean;
  /** لو ده سجل نسخة احتياطية من تعارض، ده مفتاح السجل الأصلي. */
  dup?: string;
}

export type RecordMap = Record<string, SyncRecord>;

export interface MergeConflict {
  /** مفتاح السجل اللي حصل فيه التعارض. */
  key: string;
  /** مين اللي فضل في المفتاح الأصلي. */
  kept: 'local' | 'remote';
  /** مفتاح النسخة التانية لو اتحفظت. */
  copyKey: string | null;
}

export interface MergeResult {
  /** الخريطة الناتجة (خريطة جديدة، المدخلات ما بتتغيّرش). */
  merged: RecordMap;
  conflicts: MergeConflict[];
  /** هل الناتج مختلف عن المحلي؟ لو لا، مفيش حاجة تترفع. */
  changed: boolean;
}

export interface MergeOptions {
  /**
   * لو جهازين عدّلوا نفس السجل وفرق الوقت أقل من كده، بنعتبره تعارض حقيقي
   * ونحفظ الاتنين بدل ما نضيّع واحد منهم.
   */
  skewMs?: number;
  /**
   * المفاتيح اللي تستاهل نحفظ فيها نسختين عند التعارض (الملاحظات والإشارات).
   * الافتراضي: مفيش — الأيام والعدادات ومواضع القراءة بتمشي بقاعدة الأحدث
   * لأن نسختين منهم بيعملوا تكرار مش منطقي.
   */
  conflictKeys?: (key: string) => boolean;
}

const DEFAULT_SKEW_MS = 60 * 1000;

function sameValue(a: SyncRecord, b: SyncRecord): boolean {
  if (Boolean(a.d) !== Boolean(b.d)) return false;
  return JSON.stringify(a.v ?? null) === JSON.stringify(b.v ?? null);
}

function copy(record: SyncRecord): SyncRecord {
  const next: SyncRecord = { v: record.v, t: record.t };
  if (record.d) next.d = true;
  if (record.dup) next.dup = record.dup;
  return next;
}

/** مفتاح النسخة الاحتياطية عند التعارض — ثابت، فالدمج المتكرر بيدي نفس النتيجة. */
export function conflictCopyKey(key: string, time: number): string {
  return `${key}~dup~${time}`;
}

/**
 * دمج خريطتين.
 *
 * - سجل في المحلي بس: بيفضل.
 * - سجل في الريموت بس: بيتضاف.
 * - نفس القيمة: بناخد الأحدث وقتًا (مفيش تعارض).
 * - قيم مختلفة: الأحدث وقتًا بيكسب. الحذف بيكسب لو وقته أحدث.
 * - قيم مختلفة وفرق الوقت أقل من `skewMs` والمفتاح من نوع «محتوى» (ملاحظة أو
 *   إشارة، بيتحدد بـ`conflictKeys`): بنحفظ الاتنين — ضياع ملاحظة كتبها المستخدم
 *   أسوأ من سطر زيادة. غير كده الأحدث بيكسب ومفيش تكرار.
 */
export function mergeRecordMaps(
  local: RecordMap,
  remote: RecordMap,
  options: MergeOptions = {},
): MergeResult {
  const skewMs = options.skewMs ?? DEFAULT_SKEW_MS;
  const conflictKeys = options.conflictKeys ?? (() => false);
  const merged: RecordMap = {};
  const conflicts: MergeConflict[] = [];

  for (const [key, record] of Object.entries(local)) merged[key] = copy(record);

  for (const [key, incoming] of Object.entries(remote)) {
    const current = merged[key];

    if (!current) {
      merged[key] = copy(incoming);
      continue;
    }

    if (sameValue(current, incoming)) {
      // نفس المحتوى: الوقت الأحدث بس هو اللي بيتغيّر، عشان العدّاد ما يفضلش يتبعت.
      merged[key] = { ...copy(incoming), t: Math.max(current.t, incoming.t) };
      continue;
    }

    if (incoming.t === current.t) {
      // نفس اللحظة بالظبط: الحذف بيكسب، وإلا بنسيب المحلي (النتيجة ثابتة ومش عشوائية).
      if (incoming.d && !current.d) merged[key] = copy(incoming);
      continue;
    }

    const incomingWins = incoming.t > current.t;
    const gap = Math.abs(incoming.t - current.t);
    const bothAlive = !current.d && !incoming.d;

    if (bothAlive && gap < skewMs && conflictKeys(key)) {
      const copyKey = conflictCopyKey(key, incoming.t);
      merged[copyKey] = { ...copy(incoming), dup: key };
      conflicts.push({ key, kept: 'local', copyKey });
      continue;
    }

    if (incomingWins) {
      merged[key] = copy(incoming);
      conflicts.push({ key, kept: 'remote', copyKey: null });
    } else {
      conflicts.push({ key, kept: 'local', copyKey: null });
    }
  }

  return { merged, conflicts, changed: !sameMap(local, merged) };
}

/** مقارنة خريطتين بالكامل — بتستخدم في «هل فيه حاجة تترفع؟». */
export function sameMap(a: RecordMap, b: RecordMap): boolean {
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  if (aKeys.length !== bKeys.length) return false;
  for (const key of aKeys) {
    const left = a[key];
    const right = b[key];
    if (!right) return false;
    if (left.t !== right.t || !sameValue(left, right)) return false;
  }
  return true;
}

/** بيحط سجل جديد بخريطة موجودة (بيرجّع خريطة جديدة). */
export function setRecord(map: RecordMap, key: string, value: unknown, time: number): RecordMap {
  return { ...map, [key]: { v: value, t: time } };
}

/** بيمسح سجل بعلامة (مش بيشيله، عشان الحذف يوصل للأجهزة التانية). */
export function deleteRecord(map: RecordMap, key: string, time: number): RecordMap {
  return { ...map, [key]: { v: null, t: time, d: true } };
}

/**
 * تنضيف علامات الحذف القديمة: بعد ما كل الأجهزة شافت الحذف، مفيش لزوم نحتفظ
 * بالعلامة للأبد. بنسيب اللي أحدث من المدة وبس.
 */
export function pruneTombstones(map: RecordMap, now: number, maxAgeMs = 180 * 24 * 60 * 60 * 1000): RecordMap {
  const next: RecordMap = {};
  for (const [key, record] of Object.entries(map)) {
    if (record.d && now - record.t > maxAgeMs) continue;
    next[key] = record;
  }
  return next;
}

/** كل السجلات الحيّة (من غير المحذوف والنسخ) كمفتاح ← قيمة. */
export function liveValues(map: RecordMap): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, record] of Object.entries(map)) {
    if (record.d || record.dup) continue;
    out[key] = record.v;
  }
  return out;
}

/** سجلات لقامة أيام (سجل الصوم مثلًا): كل يوم مفتاح، والقيمة بوليان. */
export function recordsFromDays(days: Iterable<string>, time: number): RecordMap {
  const map: RecordMap = {};
  for (const day of days) map[day] = { v: true, t: time };
  return map;
}

/** العكس: الأيام الحيّة بس، مرتّبة. */
export function daysFromRecords(map: RecordMap): string[] {
  return Object.entries(map)
    .filter(([, record]) => !record.d && !record.dup && record.v === true)
    .map(([key]) => key)
    .sort();
}
