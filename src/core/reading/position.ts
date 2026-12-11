import type { Hour, LanguageCode, Section } from '../agpeya/schema';
import { resolveSectionTitle } from '../agpeya/presentation';
import type { HourProgress } from './store';

/** يقيّد رقم القسم داخل حدود الساعة. */
export function clampSectionIndex(index: number, sectionCount: number): number {
  if (!Number.isFinite(index)) return 0;
  const last = Math.max(0, sectionCount - 1);
  return Math.min(last, Math.max(0, Math.floor(index)));
}

/** نسبة التقدّم 0..1 حسب رقم القسم. */
export function progressRatio(sectionIndex: number, sectionCount: number): number {
  if (sectionCount <= 0) return 0;
  const index = clampSectionIndex(sectionIndex, sectionCount);
  return Math.min(1, (index + 1) / sectionCount);
}

export function sectionAt(hour: Hour, index: number): Section | undefined {
  return hour.sections[clampSectionIndex(index, hour.sections.length)];
}

export function nextSectionIndex(index: number, sectionCount: number): number {
  return clampSectionIndex(index + 1, sectionCount);
}

export function previousSectionIndex(index: number, sectionCount: number): number {
  return clampSectionIndex(index - 1, sectionCount);
}

export function isLastSection(index: number, sectionCount: number): boolean {
  return clampSectionIndex(index, sectionCount) >= sectionCount - 1;
}

/** عنوان القسم كما يُحفظ مع آخر موضع، لعرضه في الشاشة الرئيسية. */
export function sectionTitleAt(hour: Hour, index: number, lang: LanguageCode): string | null {
  const section = sectionAt(hour, index);
  if (!section) return null;
  const title = resolveSectionTitle(section, lang);
  return title.length > 0 ? title : null;
}

/** رقم القسم الذي يُفتح عند العودة لساعة محفوظة. */
export function resolveRestoreIndex(progress: HourProgress | undefined, sectionCount: number): number {
  if (!progress) return 0;
  return clampSectionIndex(progress.sectionIndex, sectionCount);
}
