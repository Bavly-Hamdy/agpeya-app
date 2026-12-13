/**
 * «المفضلة عندي» في شاشة الصلوات: الساعات اللي بافلي بيصلّيها أكتر، مرتّبة
 * بالترتيب اللي هو عايزه. الترتيب ده بيخصّ قسم المفضلة بس — قايمة الصلوات
 * نفسها بتفضل بترتيب الأجبية الأرثوذكسية والقطمارس زي ما هي.
 */
export const HOUR_FAVORITES_KEY = 'agpeya.hourFavorites.v1';

/** أقصى عدد للساعات المفضلة، عشان القسم يفضل سطرين مش قايمة طويلة. */
export const FAVORITES_LIMIT = 6;

/** بيرجّع ليستة نضيفة: أرقام صحيحة، من غير تكرار، وبس الساعات المعروفة. */
export function parseFavorites(raw: string | null, valid: readonly string[]): string[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of parsed) {
    if (typeof item !== 'string') continue;
    if (!valid.includes(item)) continue;
    if (seen.has(item)) continue;
    seen.add(item);
    out.push(item);
    if (out.length >= FAVORITES_LIMIT) break;
  }
  return out;
}

/** بيضيف الساعة لو مش موجودة، ويشيلها لو موجودة. */
export function toggleFavorite(list: readonly string[], id: string, valid: readonly string[]): string[] {
  if (!valid.includes(id)) return [...list];
  if (list.includes(id)) return list.filter((item) => item !== id);
  if (list.length >= FAVORITES_LIMIT) return [...list];
  return [...list, id];
}

/** بيحرّك الساعة خطوة لفوق أو لتحت في ترتيب المفضلة. */
export function moveFavorite(list: readonly string[], id: string, direction: -1 | 1): string[] {
  const index = list.indexOf(id);
  if (index < 0) return [...list];
  const target = index + direction;
  if (target < 0 || target >= list.length) return [...list];
  const next = [...list];
  next[index] = next[target];
  next[target] = id;
  return next;
}
