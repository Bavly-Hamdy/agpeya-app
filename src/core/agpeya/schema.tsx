/**
 * agpeya.schema.tsx
 * -----------------------------------------------------------------------------
 * أنواع (Types) ومُحقِّق (validator) لبيانات الأجبية القبطية الأرثوذكسية.
 *
 * المبدأ: هذا الملف لا يحتوي أي نص صلاة. هو الوصف البنيوي فقط، والبيانات نفسها
 * في ملف JSON منفصل (agpeya.data.json). الفصل مقصود: النصوص يمكن استبدالها أو
 * تصحيحها أو استبدالها بنسخة مرخّصة دون أن يتغيّر أي شيء في التطبيق.
 *
 * This file contains types and validation only - no prayer text. The content
 * lives in agpeya.data.json. Swapping the content must never require changing
 * the app code, so the schema is intentionally independent of the text.
 *
 * schemaVersion: 1.0.0
 * -----------------------------------------------------------------------------
 */

/* ========================================================================== *
 * 1. Primitive unions
 * ========================================================================== */

/** لغات المحتوى المدعومة في هذه النسخة. */
export type LanguageCode = 'ar' | 'en';

export const LANGUAGE_CODES: readonly LanguageCode[] = ['ar', 'en'] as const;

/** أنواع الفقرات داخل القسم. */
export type ParagraphType =
  /** صلاة أو طلبة نثرية. */
  | 'prayer'
  /** آية أو مقطع من مزمور. */
  | 'psalm'
  /** ختام مزمور: «المجد للآب...» أو «المجد لك يا محب البشر». */
  | 'doxology'
  /** سطر إرشادي للقارئ (rubric) لا يُقرأ كصلاة. */
  | 'rubric'
  /** هلليلويا في نهاية المزمور. */
  | 'alleluia';

export const PARAGRAPH_TYPES: readonly ParagraphType[] = [
  'prayer',
  'psalm',
  'doxology',
  'rubric',
  'alleluia',
] as const;

/** أنواع الأقسام: البنية الحقيقية لكل ساعة. */
export type SectionKind =
  | 'introduction'
  | 'lords_prayer'
  | 'thanksgiving'
  | 'psalm_intro'
  | 'psalm'
  | 'epistle'
  | 'faith_of_church'
  | 'gospel'
  | 'litanies'
  | 'gloria'
  | 'trisagion'
  | 'hail'
  | 'creed_intro'
  | 'creed'
  | 'kyrie_41'
  | 'holy_holy_holy'
  | 'absolution'
  | 'conclusion'
  | 'opening_prayer'
  | 'watch_intro'
  /** فاصل يوضّح من أي ساعة أُخذت المزامير التالية (يظهر في صلاة الستار). */
  | 'divider'
  | 'prayer';

export const SECTION_KINDS: readonly SectionKind[] = [
  'introduction',
  'lords_prayer',
  'thanksgiving',
  'psalm_intro',
  'psalm',
  'epistle',
  'faith_of_church',
  'gospel',
  'litanies',
  'gloria',
  'trisagion',
  'hail',
  'creed_intro',
  'creed',
  'kyrie_41',
  'holy_holy_holy',
  'absolution',
  'conclusion',
  'opening_prayer',
  'watch_intro',
  'divider',
  'prayer',
] as const;

/** معرّفات الساعات الثماني. */
export type HourId =
  | 'prime'
  | 'terce'
  | 'sext'
  | 'none'
  | 'vespers'
  | 'compline'
  | 'veil'
  | 'midnight1'
  | 'midnight2'
  | 'midnight3'
  /** صلوات أخرى: قسم مستقل مش ساعة، لكن بيمرّ على نفس المخطط والتحقق. */
  | 'other';

export const HOUR_IDS: readonly HourId[] = [
  'prime',
  'terce',
  'sext',
  'none',
  'vespers',
  'compline',
  'veil',
  'midnight1',
  'midnight2',
  'midnight3',
  'other',
] as const;

/** حالة الحقوق. في هذه النسخة القيمة دائمًا 'unverified'. */
export type RightsStatus = 'unverified' | 'cleared' | 'public_domain';

/* ========================================================================== *
 * 2. Content nodes
 * ========================================================================== */

/** نص بلغتين. أي جانب قد يكون null إذا لم يكن متاحًا من المصدر. */
export interface Localized {
  ar: string | null;
  en: string | null;
}

/** مرجع كتابي مثل «Matt 5:1-16» / «متى ٥: ١ - ١٦». */
export interface ScriptureReference {
  ar: string | null;
  en: string | null;
}

/**
 * فقرة واحدة. كل فقرة تحمل النص العربي والإنجليزي لنفس الوحدة،
 * و`missing` يوضّح أي جانب غير متاح.
 */
export interface Paragraph {
  type: ParagraphType;
  /** النص العربي، أو null إذا لم يكن متاحًا من المصدر. */
  ar: string | null;
  /** النص الإنجليزي، أو null. */
  en: string | null;
  /** النص القبطي إن وُجد (يظهر عادة في ختام المزامير). */
  coptic?: string;
  /** النص القبطي نفسه بالحروف العربية (القبطي المعرب)، من المصدر. */
  copticAr?: string;
  /**
   * بعض الطبعات بتطبع السطر القبطي قبل النص العربي مش بعده (زي مقدمة كل ساعة).
   * الافتراضي إنه بعد النص، وده بيقلبه.
   */
  copticBefore?: boolean;
  /**
   * القبطي المعرب ده مشتق من القبطي بترتيب الحروف، مش منقول من كتاب مطبوع
   * بالحروف العربية. بيتعلّم كده في البيانات عشان مايتنسبش لمصدر مش موجود.
   */
  copticArDerived?: boolean;
  /** سطر إرشادي من المحرر («ثم يصلي:»)، لا نص يُصلّى. */
  rubric?: boolean;
  /** اللغات الناقصة في هذه الفقرة. */
  missing?: LanguageCode[];
  /**
   * 'verse' (الافتراضي): التقسيم متطابق بين اللغتين.
   * 'block': التقسيم مختلف بين المصدرين فوُضع النص ككتلة واحدة.
   */
  alignment?: 'verse' | 'block';
  /** معرّف المصدر لهذه الفقرة تحديدًا (قد يختلف عن مصدر القسم). */
  sourceId?: string;
  /** ملاحظة تحريرية على الفقرة. */
  note?: string;
}

/** قسم واحد من أقسام الساعة. */
export interface Section {
  /** معرّف ثابت وفريد داخل الملف، مثال: "prime-05". */
  id: string;
  kind: SectionKind;
  title: Localized;
  /** رقم المزمور إن كان القسم مزمورًا. */
  psalmNumber?: number;
  /** مرجع الإنجيل أو الرسالة إن وُجد. */
  reference?: ScriptureReference;
  /** معرّف المصدر الأساسي لنص هذا القسم. */
  sourceId: string;
  /** 'supplied' عندما يكون عنوان القسم مُستكملًا من عناوين المصادر التقليدية لا منقولا مع النص. */
  titleSource?: 'source' | 'supplied';
  /** ملاحظة تحريرية على القسم. */
  note?: string;
  paragraphs: Paragraph[];
}

/** ساعة كاملة. */
export interface Hour {
  id: HourId;
  /** ترتيب الساعة في الأجبية (1 = باكر ... 8 = الستار). */
  order: number;
  name: Localized;
  /** وقت الصلاة كما هو معتاد. */
  time: Localized;
  /** تذكار الساعة (وصف تحريري، ليس نصًا منقولًا). */
  theme: Localized;
  sections: Section[];
}

/* ========================================================================== *
 * 3. Metadata
 * ========================================================================== */

export interface LanguageDescriptor {
  code: LanguageCode;
  name: string;
  direction: 'rtl' | 'ltr';
}

export interface SourceRights {
  status: RightsStatus;
  note: string;
}

/** مصدر نصي، مع الطبعة وحالة الحقوق وتاريخ الوصول. */
export interface ContentSource {
  id: string;
  name: string;
  url: string;
  /** وصف الطبعة/النسخة. */
  edition: string;
  languages: LanguageCode[];
  /** دور المصدر في بناء الملف. */
  role: string;
  rights: SourceRights;
  /** تاريخ الوصول بصيغة YYYY-MM-DD. */
  accessedAt: string;
}

export interface RightsBlock {
  status: RightsStatus;
  appliesToLanguages: LanguageCode[];
  /** الصلوات القديمة نفسها ملك عام. */
  ancientPrayersPublicDomain: boolean;
  /** حقوق النسخة المحرَّرة (تحرير/تفريغ/ترجمة) غير متحقق منها. */
  editionRightsUnverified: boolean;
  /** النشر العام داخل تطبيق يحتاج مراجعة قبلها. */
  publicDistributionRequiresReview: boolean;
  reviewNote: string;
  summary: string;
}

export interface HourCoverage {
  sections: number;
  paragraphs: number;
  bilingualParagraphs: number;
  missingArabic: number;
  missingEnglish: number;
}

export interface CrossCheck {
  method: string;
  arabicSimilarityByHour: Record<string, number>;
  note: string;
}

export interface AgpeyaMeta {
  id: string;
  title: Localized;
  schemaVersion: string;
  contentVersion: string;
  generatedAt: string;
  languages: LanguageDescriptor[];
  defaultLanguage: LanguageCode;
  rights: RightsBlock;
  sources: ContentSource[];
  coverage: Record<string, HourCoverage>;
  crossCheck: CrossCheck;
  notes: string[];
}

/** الجذر: البيانات الكاملة. */
export interface AgpeyaData {
  meta: AgpeyaMeta;
  hours: Hour[];
}

/* ========================================================================== *
 * 4. Validation
 * ========================================================================== */

export interface ValidationIssue {
  path: string;
  message: string;
}

export interface ValidationResult {
  ok: boolean;
  issues: ValidationIssue[];
}

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

const isStr = (v: unknown): v is string => typeof v === 'string';

const isNullableStr = (v: unknown): v is string | null => v === null || isStr(v);

function checkLocalized(value: unknown, path: string, issues: ValidationIssue[]): void {
  if (!isObj(value)) {
    issues.push({ path, message: 'expected an object with ar/en' });
    return;
  }
  if (!isNullableStr(value.ar)) issues.push({ path: `${path}.ar`, message: 'expected string or null' });
  if (!isNullableStr(value.en)) issues.push({ path: `${path}.en`, message: 'expected string or null' });
}

/**
 * يتحقق أن كائنًا ما مطابق لهذا الـ schema، ويجمع كل المشاكل بدل التوقف عند أولها.
 * لا يعدّل البيانات ولا يضيف نصوصًا.
 */
export function validateAgpeyaData(raw: unknown): ValidationResult {
  const issues: ValidationIssue[] = [];

  if (!isObj(raw)) return { ok: false, issues: [{ path: '$', message: 'root must be an object' }] };

  const meta = raw.meta;
  if (!isObj(meta)) {
    issues.push({ path: '$.meta', message: 'missing meta object' });
  } else {
    if (!isStr(meta.id)) issues.push({ path: '$.meta.id', message: 'expected string' });
    if (!isStr(meta.schemaVersion)) issues.push({ path: '$.meta.schemaVersion', message: 'expected string' });
    if (!isStr(meta.contentVersion)) issues.push({ path: '$.meta.contentVersion', message: 'expected string' });
    if (!isStr(meta.generatedAt)) issues.push({ path: '$.meta.generatedAt', message: 'expected string' });
    checkLocalized(meta.title, '$.meta.title', issues);
    if (!Array.isArray(meta.sources)) {
      issues.push({ path: '$.meta.sources', message: 'expected array' });
    } else {
      meta.sources.forEach((s, i) => {
        const p = `$.meta.sources[${i}]`;
        if (!isObj(s)) return issues.push({ path: p, message: 'expected object' });
        for (const k of ['id', 'name', 'url', 'edition', 'role', 'accessedAt']) {
          if (!isStr(s[k])) issues.push({ path: `${p}.${k}`, message: 'expected string' });
        }
        if (!isObj(s.rights) || !isStr((s.rights as Record<string, unknown>).status)) {
          issues.push({ path: `${p}.rights.status`, message: 'expected string status' });
        }
      });
    }
    if (!isObj(meta.rights)) {
      issues.push({ path: '$.meta.rights', message: 'missing rights block' });
    } else if (meta.rights.status !== 'unverified' && meta.rights.status !== 'cleared' && meta.rights.status !== 'public_domain') {
      issues.push({ path: '$.meta.rights.status', message: 'unexpected rights status' });
    }
    if (!Array.isArray(meta.notes)) issues.push({ path: '$.meta.notes', message: 'expected array of strings' });
  }

  const hours = raw.hours;
  if (!Array.isArray(hours)) {
    issues.push({ path: '$.hours', message: 'expected array' });
    return { ok: issues.length === 0, issues };
  }

  const seenHourIds = new Set<string>();
  const seenSectionIds = new Set<string>();

  hours.forEach((h, hi) => {
    const hp = `$.hours[${hi}]`;
    if (!isObj(h)) return issues.push({ path: hp, message: 'expected object' });

    if (!isStr(h.id) || !(HOUR_IDS as readonly string[]).includes(h.id)) {
      issues.push({ path: `${hp}.id`, message: `expected one of ${HOUR_IDS.join(', ')}` });
    } else if (seenHourIds.has(h.id)) {
      issues.push({ path: `${hp}.id`, message: `duplicate hour id "${h.id}"` });
    } else {
      seenHourIds.add(h.id);
    }

    if (typeof h.order !== 'number') issues.push({ path: `${hp}.order`, message: 'expected number' });
    checkLocalized(h.name, `${hp}.name`, issues);
    checkLocalized(h.time, `${hp}.time`, issues);
    checkLocalized(h.theme, `${hp}.theme`, issues);

    if (!Array.isArray(h.sections) || h.sections.length === 0) {
      issues.push({ path: `${hp}.sections`, message: 'expected a non-empty array' });
      return;
    }

    h.sections.forEach((s, si) => {
      const sp = `${hp}.sections[${si}]`;
      if (!isObj(s)) return issues.push({ path: sp, message: 'expected object' });

      if (!isStr(s.id)) {
        issues.push({ path: `${sp}.id`, message: 'expected string' });
      } else if (seenSectionIds.has(s.id)) {
        issues.push({ path: `${sp}.id`, message: `duplicate section id "${s.id}"` });
      } else {
        seenSectionIds.add(s.id);
      }

      if (!isStr(s.kind) || !(SECTION_KINDS as readonly string[]).includes(s.kind)) {
        issues.push({ path: `${sp}.kind`, message: `expected one of ${SECTION_KINDS.join(', ')}` });
      }
      checkLocalized(s.title, `${sp}.title`, issues);
      if (!isStr(s.sourceId)) issues.push({ path: `${sp}.sourceId`, message: 'expected string' });
      if (s.psalmNumber !== undefined && typeof s.psalmNumber !== 'number') {
        issues.push({ path: `${sp}.psalmNumber`, message: 'expected number' });
      }
      if (s.reference !== undefined) checkLocalized(s.reference, `${sp}.reference`, issues);

      if (!Array.isArray(s.paragraphs) || s.paragraphs.length === 0) {
        issues.push({ path: `${sp}.paragraphs`, message: 'expected a non-empty array' });
        return;
      }

      s.paragraphs.forEach((p, pi) => {
        const pp = `${sp}.paragraphs[${pi}]`;
        if (!isObj(p)) return issues.push({ path: pp, message: 'expected object' });
        if (!isStr(p.type) || !(PARAGRAPH_TYPES as readonly string[]).includes(p.type)) {
          issues.push({ path: `${pp}.type`, message: `expected one of ${PARAGRAPH_TYPES.join(', ')}` });
        }
        if (!isNullableStr(p.ar)) issues.push({ path: `${pp}.ar`, message: 'expected string or null' });
        if (!isNullableStr(p.en)) issues.push({ path: `${pp}.en`, message: 'expected string or null' });
        if (p.ar === null && p.en === null) {
          issues.push({ path: pp, message: 'paragraph has no text in either language' });
        }
        if (p.missing !== undefined) {
          if (!Array.isArray(p.missing) || p.missing.some((m) => m !== 'ar' && m !== 'en')) {
            issues.push({ path: `${pp}.missing`, message: "expected array of 'ar' | 'en'" });
          }
        }
        if (p.coptic !== undefined && !isStr(p.coptic)) {
          issues.push({ path: `${pp}.coptic`, message: 'expected string' });
        }
        if (p.alignment !== undefined && p.alignment !== 'verse' && p.alignment !== 'block') {
          issues.push({ path: `${pp}.alignment`, message: "expected 'verse' | 'block'" });
        }
      });
    });
  });

  return { ok: issues.length === 0, issues };
}

/**
 * يحوّل بيانات خام إلى AgpeyaData بعد التحقق منها.
 * يرمي خطأً يحمل كل المشاكل إن كانت البيانات غير مطابقة.
 */
export function parseAgpeyaData(raw: unknown): AgpeyaData {
  const result = validateAgpeyaData(raw);
  if (!result.ok) {
    const detail = result.issues
      .slice(0, 20)
      .map((i) => `- ${i.path}: ${i.message}`)
      .join('\n');
    throw new Error(
      `Agpeya data does not match schema v1.0.0 (${result.issues.length} issue(s)):\n${detail}`,
    );
  }
  return raw as AgpeyaData;
}

/* ========================================================================== *
 * 5. Small helpers (no content, no side effects)
 * ========================================================================== */

/** يعيد نص الفقرة باللغة المطلوبة، أو null. */
export function paragraphText(p: Paragraph, lang: LanguageCode): string | null {
  return lang === 'ar' ? p.ar : p.en;
}

/** يعيد عنوان القسم باللغة المطلوبة، مع الرجوع للغة الأخرى إن كانت فارغة. */
export function sectionTitle(s: Section, lang: LanguageCode): string {
  const primary = s.title[lang];
  if (primary) return primary;
  const other: LanguageCode = lang === 'ar' ? 'en' : 'ar';
  return s.title[other] ?? '';
}

/** يعيد ساعة بمعرّفها. */
export function getHour(data: AgpeyaData, id: HourId): Hour | undefined {
  return data.hours.find((h) => h.id === id);
}

/** هل الفقرة مكتملة باللغتين؟ */
export function isBilingual(p: Paragraph): boolean {
  return typeof p.ar === 'string' && p.ar.length > 0 && typeof p.en === 'string' && p.en.length > 0;
}

/** إجمالي الفقرات في ساعة. */
export function countParagraphs(hour: Hour): number {
  return hour.sections.reduce((n, s) => n + s.paragraphs.length, 0);
}
