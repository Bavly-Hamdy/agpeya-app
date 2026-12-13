/**
 * طبقة الوصول للبيانات.
 *
 * البيانات مقسّمة إلى ملف لكل ساعة (hours/*.json) حتى لا تُقرأ ولا تُتحقَّق من
 * ٨ ساعات عند فتح التطبيق. كل ملف ساعة هو مستند AgpeyaData كامل (meta + ساعة
 * واحدة) فيمرّ على نفس `parseAgpeyaData` الموجود في الـ schema بدون تعديل عليه.
 */
import catalogJson from './catalog.json';
import { displayDigits } from '../i18n/strings';
export { clockMinutes, nowMinutes } from './clock';
import { HOUR_IDS, parseAgpeyaData } from './schema';
import type { AgpeyaData, Hour, HourCoverage, HourId, LanguageCode } from './schema';

export type {
  AgpeyaData,
  AgpeyaMeta,
  Hour,
  HourCoverage,
  HourId,
  LanguageCode,
  Paragraph,
  ParagraphType,
  RightsStatus,
  ScriptureReference,
  Section,
  SectionKind,
} from './schema';
export { HOUR_IDS, parseAgpeyaData };

export interface LocalizedText {
  ar: string | null;
  en: string | null;
}

/** ملخّص ساعة للشاشة الرئيسية، بدون نصوص الصلوات. */
export interface HourSummary {
  id: HourId;
  order: number;
  name: LocalizedText;
  time: LocalizedText;
  theme: LocalizedText;
  sectionCount: number;
  paragraphCount: number;
}

export interface Catalog {
  meta: AgpeyaData['meta'];
  hours: HourSummary[];
}

const catalog = catalogJson as unknown as Catalog;

export const meta: AgpeyaData['meta'] = catalog.meta;

/** الساعات الثماني مرتبة بترتيب الأجبية. */
export const hours: HourSummary[] = [...catalog.hours].sort((a, b) => a.order - b.order);

export function getHourSummary(id: HourId): HourSummary | undefined {
  return hours.find((hour) => hour.id === id);
}

export function isHourId(value: unknown): value is HourId {
  return typeof value === 'string' && (HOUR_IDS as readonly string[]).includes(value);
}

/**
 * كل ساعة تُحمَّل عند الطلب فقط: Metro يفكّ `import()` الثابت إلى وحدة منفصلة،
 * فملف الساعة لا يُقرأ إلا عند فتحها.
 */
const HOUR_LOADERS: Record<HourId, () => Promise<unknown>> = {
  prime: () => import('./hours/prime.json'),
  terce: () => import('./hours/terce.json'),
  sext: () => import('./hours/sext.json'),
  none: () => import('./hours/none.json'),
  vespers: () => import('./hours/vespers.json'),
  compline: () => import('./hours/compline.json'),
  midnight1: () => import('./hours/midnight1.json'),
  midnight2: () => import('./hours/midnight2.json'),
  midnight3: () => import('./hours/midnight3.json'),
  veil: () => import('./hours/veil.json'),
  other: () => import('./hours/other.json'),
};

const hourCache = new Map<HourId, Hour>();

function unwrapModule(module: unknown): unknown {
  if (module !== null && typeof module === 'object' && 'default' in module) {
    return (module as { default: unknown }).default;
  }
  return module;
}

/** يحمّل ساعة ويتحقق منها بالـ validator. يرمي خطأً يحمل كل المشاكل إن كانت البيانات لا تطابق. */
export async function loadHour(id: HourId): Promise<Hour> {
  const cached = hourCache.get(id);
  if (cached) return cached;

  const raw = unwrapModule(await HOUR_LOADERS[id]());
  const parsed = parseAgpeyaData(raw);
  const hour = parsed.hours[0];
  if (!hour) throw new Error(`Hour "${id}" is missing from its data file.`);

  hourCache.set(id, hour);
  return hour;
}

/** نص بلغة معيّنة مع الرجوع للغة الأخرى إن كانت فارغة، وأرقامه بلغة الواجهة. */
export function localizedText(value: LocalizedText | null | undefined, lang: LanguageCode): string {
  if (!value) return '';
  const primary = value[lang];
  if (primary !== null && primary.trim().length > 0) return displayDigits(primary, lang);
  const fallback = lang === 'ar' ? value.en : value.ar;
  return displayDigits(fallback ?? '', lang);
}

export function hourCoverage(id: HourId): HourCoverage | undefined {
  return meta.coverage[id];
}

export function totalParagraphs(): number {
  return hours.reduce((sum, hour) => sum + hour.paragraphCount, 0);
}
