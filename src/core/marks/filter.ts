import { normalizeArabic, tokenize } from '../search/normalize';

/** كل النصوص اللي البحث بيدوّر فيها لعلامة واحدة. */
export interface MarkSearchFields {
  /** اسم الإشارة لو صاحبها سمّاها. */
  name: string;
  quote: string;
  note: string;
  hourName: string;
  sectionTitle: string;
}

/**
 * البحث في التحديدات والملاحظات. بيستخدم نفس تطبيع البحث بتاع التطبيق،
 * فـ«الرحمه» بتلاقي «الرَّحْمَة»، و«صلاه» بتلاقي «صلاة».
 */
export function markMatches(query: string, fields: MarkSearchFields): boolean {
  const normalizedQuery = normalizeArabic(query);
  if (normalizedQuery.trim().length === 0) return true;

  const haystack = normalizeArabic(
    [fields.name, fields.quote, fields.note, fields.hourName, fields.sectionTitle].filter(Boolean).join(' '),
  );
  const tokens = tokenize(normalizedQuery);
  // استعلام كله كلمات وظيفية («في»، «من») مالوش جذر، فبنطابقه كنص عادي.
  if (tokens.length === 0) return haystack.includes(normalizedQuery.trim());

  const words = tokenize(haystack);
  return tokens.every((token) => words.some((word) => word.startsWith(token)));
}

/** بيفلتر القايمة بالبحث، وبيستخدم نفس الترتيب اللي جاي من الشاشة. */
export function filterMarks<T>(items: T[], query: string, fields: (item: T) => MarkSearchFields): T[] {
  if (normalizeArabic(query).trim().length === 0) return items;
  return items.filter((item) => markMatches(query, fields(item)));
}
