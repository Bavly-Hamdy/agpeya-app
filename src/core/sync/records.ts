/**
 * جسر التخزين: بيحوّل بيانات التطبيق المحفوظة على الجهاز لسجلات مزامنة والعكس.
 *
 * كل مفتاح في `localStorage` بيتحوّل لخريطة سجلات صغيرة (مفتاح ← قيمة + وقت)،
 * عشان الدمج يحصل سجل بسجل مش ملف بملف. التحويل هنا صافي: بياخد النص المحفوظ
 * وبيرجّع خريطة، ومبيلمسش لا `window` ولا الشبكة — الاختبارات بتشتغل عليه
 * مباشرة.
 */
import type { RecordMap } from './merge';

/**
 * المفاتيح اللي بتتزامن. أي مفتاح مش في القايمة دي بيفضل على الجهاز (زي الثيم
 * وحجم الخط وآخر نسخة احتياطية).
 */
export const SYNC_KEYS = [
  'agpeya.fastlog.v1',
  'agpeya.fastgoal.v1',
  'agpeya.marks.v1',
  'agpeya.tasbeha.v1',
  'agpeya.reading.v1',
  'agpeya.plan.v1',
  'agpeya.psalms.v1',
  'agpeya.memorize.v1',
  'agpeya.dayread.v1',
  'agpeya.hourFavorites.v1',
] as const;

export type SyncKey = (typeof SYNC_KEYS)[number];

/**
 * المفاتيح اللي قيمتها «محتوى» كتبه المستخدم بنفسه (ملاحظة أو اسم إشارة).
 * دي بس اللي بنحفظ فيها نسختين لو جهازين عدّلوها في نفس اللحظة، لأن ضياع
 * ملاحظة أسوأ من سطر زيادة.
 */
export function isContentKey(key: SyncKey): boolean {
  return key === 'agpeya.marks.v1';
}

/** استخراج معرّف السجل والقيمة من عنصر واحد حسب شكل كل مفتاح. */
function entriesOf(key: SyncKey, value: unknown): Array<[string, unknown]> {
  if (value === null || typeof value !== 'object') return [];
  const source = value as Record<string, unknown>;

  switch (key) {
    case 'agpeya.fastlog.v1': {
      // { days: string[] }
      const days = source.days;
      return Array.isArray(days) ? days.map((day) => [String(day), true] as [string, true]) : [];
    }
    case 'agpeya.fastgoal.v1': {
      // { goals: Record<string, number> }
      const goals = source.goals;
      if (!goals || typeof goals !== 'object') return [];
      return Object.entries(goals as Record<string, unknown>).map(([k, v]) => [k, v] as [string, unknown]);
    }
    case 'agpeya.hourFavorites.v1': {
      // string[] — مفضلة الساعات: كل ساعة سجل لوحده.
      const list = source.hours ?? source;
      if (!Array.isArray(list)) return [];
      return list.filter((id): id is string => typeof id === 'string').map((id) => [id, true] as [string, true]);
    }
    case 'agpeya.marks.v1': {
      // Mark[] — كل إشارة ليها id و updatedAt
      const marks = source.marks ?? source;
      if (!Array.isArray(marks)) return [];
      return marks
        .filter((mark): mark is Record<string, unknown> => !!mark && typeof mark === 'object')
        .map((mark) => [String(mark.id), mark] as [string, unknown]);
    }
    case 'agpeya.tasbeha.v1': {
      // { count, cycles, target, days: Record<string, number> }
      const out: Array<[string, unknown]> = [];
      const days = source.days;
      if (days && typeof days === 'object') {
        for (const [day, count] of Object.entries(days as Record<string, unknown>)) out.push([`day:${day}`, count]);
      }
      for (const field of ['count', 'cycles', 'target']) {
        if (source[field] !== undefined) out.push([field, source[field]]);
      }
      return out;
    }
    case 'agpeya.reading.v1': {
      // { lastHourId, progress: Record<HourId, {...}>, events: [...] }
      const out: Array<[string, unknown]> = [];
      const progress = source.progress;
      if (progress && typeof progress === 'object') {
        for (const [hourId, value] of Object.entries(progress as Record<string, unknown>)) out.push([`hour:${hourId}`, value]);
      }
      if (source.lastHourId !== undefined && source.lastHourId !== null) out.push(['lastHourId', source.lastHourId]);
      return out;
    }
    case 'agpeya.plan.v1':
    case 'agpeya.psalms.v1':
    case 'agpeya.memorize.v1':
    case 'agpeya.dayread.v1': {
      // الخطة والحفظ وقراءة اليوم: كل عنصر في الجذر سجل لوحده، وأي مصفوفة
      // بتتحوّل لخريطة بمفتاح ثابت عشان تفضل قابلة للدمج.
      const out: Array<[string, unknown]> = [];
      for (const [field, value] of Object.entries(source)) {
        if (Array.isArray(value)) out.push([field, value]);
        else if (value !== null && typeof value === 'object') out.push([field, value]);
        else out.push([field, value]);
      }
      return out;
    }
    default:
      return [];
  }
}

/** وقت السجل: من العنصر نفسه لو فيه `updatedAt`، وإلا الوقت الافتراضي. */
function timeOf(entry: unknown, fallback: number): number {
  if (entry && typeof entry === 'object') {
    const raw = (entry as Record<string, unknown>).updatedAt;
    if (typeof raw === 'string') {
      const parsed = Date.parse(raw);
      if (!Number.isNaN(parsed)) return parsed;
    }
  }
  return fallback;
}

/**
 * بيحوّل قيمة محفوظة في `localStorage` لخريطة سجلات.
 *
 * الوقت الافتراضي صفر مش «دلوقتي»: السجل اللي مالوش وقت بيتختم في
 * `meta.stampLocal` لما نعرف هل المستخدم عدّله ولا لأ. لو ختمناه بدلوقتي هنا،
 * كل مزامنة كانت هتخلي المحلي أحدث من السيرفر من غير أي تعديل حقيقي.
 */
export function toRecords(key: SyncKey, raw: string | null): RecordMap {
  if (!raw) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  const map: RecordMap = {};
  for (const [id, value] of entriesOf(key, parsed)) {
    map[id] = { v: value, t: timeOf(value, 0) };
  }
  return map;
}

/** بيحوّل خريطة السجلات لشكل التطبيق اللي بيتحفظ في `localStorage`. */
export function fromRecords(key: SyncKey, map: RecordMap, previous: string | null): string {
  let base: Record<string, unknown> = {};
  if (previous) {
    try {
      const parsed = JSON.parse(previous);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) base = parsed as Record<string, unknown>;
    } catch {
      base = {};
    }
  }

  const live = Object.entries(map).filter(([, record]) => !record.d && !record.dup);

  switch (key) {
    case 'agpeya.fastlog.v1': {
      const days = live.filter(([, record]) => record.v === true).map(([id]) => id).sort();
      return JSON.stringify({ ...base, days });
    }
    case 'agpeya.fastgoal.v1': {
      const goals: Record<string, unknown> = {};
      for (const [id, record] of live) goals[id] = record.v;
      return JSON.stringify({ ...base, goals });
    }
    case 'agpeya.hourFavorites.v1': {
      const hours = live.filter(([, record]) => record.v === true).map(([id]) => id);
      return JSON.stringify(hours);
    }
    case 'agpeya.marks.v1': {
      /*
       * الإشارات بتتحفظ في التطبيق كمصفوفة على الجذر مش `{ marks: [...] }`،
       * و`parseMarks` بيرفض أي شكل تاني. الكتابة بالشكل الغلط كانت بتخلي
       * الإشارات اللي بتنزل من السيرفر تختفي عند أول تحميل للمخزن.
       */
      return JSON.stringify(live.map(([, record]) => record.v));
    }
    case 'agpeya.tasbeha.v1': {
      const next: Record<string, unknown> = { ...base };
      const days: Record<string, unknown> = {};
      for (const [id, record] of live) {
        if (id.startsWith('day:')) days[id.slice(4)] = record.v;
        else next[id] = record.v;
      }
      next.days = days;
      return JSON.stringify(next);
    }
    case 'agpeya.reading.v1': {
      const next: Record<string, unknown> = { ...base };
      const progress: Record<string, unknown> = {};
      for (const [id, record] of live) {
        if (id.startsWith('hour:')) progress[id.slice(5)] = record.v;
        else next[id] = record.v;
      }
      next.progress = progress;
      return JSON.stringify(next);
    }
    default: {
      const next: Record<string, unknown> = { ...base };
      for (const [id, record] of live) next[id] = record.v;
      return JSON.stringify(next);
    }
  }
}
