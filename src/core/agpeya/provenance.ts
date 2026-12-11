import raw from './provenance.json';
import type { LanguageCode } from './schema';

/**
 * حالة التحقق لكل ساعة: من أنهي مصدر، أنهي طبعة، أنهي صفحة، واتحققت امتى.
 * البيانات في provenance.json وبيحدّثها scripts/verify-page.mjs لما المستخدم
 * يبعت صورة صفحة من طبعته المطبوعة.
 */

export type VerificationStatus = 'page-verified' | 'page-verified-partial' | 'web-source';

export interface HourProvenance {
  hourId: string;
  name: { ar: string; en: string };
  status: VerificationStatus;
  source: { name: string; edition: string; url: string | null };
  page: number | null;
  checkedAt: string;
  evidence: string[] | null;
  sectionsVerified: number[];
  note: { ar: string; en: string };
}

interface ProvenanceFile {
  schemaVersion: string;
  hours: Record<string, HourProvenance>;
}

const file = raw as unknown as ProvenanceFile;

export const provenance = file.hours;

export function provenanceFor(hourId: string): HourProvenance | null {
  return file.hours[hourId] ?? null;
}

/** نص الحالة بلغة الواجهة، من غير ما نعتمد على مفاتيح i18n لكل حالة. */
export function verificationLabel(status: VerificationStatus, language: LanguageCode): string {
  if (status === 'page-verified') return language === 'ar' ? 'متحقق من الصفحة' : 'Verified against the page';
  if (status === 'page-verified-partial') {
    return language === 'ar' ? 'متحقق جزئيًا من الصفحة' : 'Partly verified against the page';
  }
  return language === 'ar' ? 'من نسخة الويب فقط' : 'Web edition only';
}

/** ملخّص صادق لعدد الساعات في كل حالة. */
export function provenanceSummary(language: LanguageCode): string {
  const all = Object.values(file.hours);
  const full = all.filter((h) => h.status === 'page-verified').length;
  const partial = all.filter((h) => h.status === 'page-verified-partial').length;
  const web = all.filter((h) => h.status === 'web-source').length;
  if (language === 'ar') {
    return `من ${all.length} ساعات: ${full} متحققة بالكامل من صفحة مطبوعة، ${partial} متحققة جزئيًا، ${web} من نسخة الويب فقط.`;
  }
  return `Of ${all.length} hours: ${full} fully verified against a printed page, ${partial} partly verified, ${web} from the web edition only.`;
}
