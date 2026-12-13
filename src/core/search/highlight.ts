/**
 * تظليل كلمة البحث جوه نص الفقرة. التطابق بيتحسب على الشكل المطبَّع (من غير
 * تشكيل، وبتوحيد الهمزات والتاء المربوطة)، فالكلمة بتتظلل حتى لو المستخدم
 * كتبها بشكل مختلف عن المكتوب في النص.
 */
import { loose, tokenize } from './normalize';

export interface HighlightPart {
  text: string;
  hit: boolean;
}

export function highlightParts(text: string, query: string): HighlightPart[] {
  const wanted = new Set<string>();
  for (const token of tokenize(query)) {
    wanted.add(token);
    const variant = loose(token);
    if (variant.length >= 3) wanted.add(variant);
  }
  if (!wanted.size) return [{ text, hit: false }];

  const parts: HighlightPart[] = [];
  for (const chunk of text.split(/(\s+)/)) {
    if (!chunk.trim()) {
      parts.push({ text: chunk, hit: false });
      continue;
    }
    const tokens = tokenize(chunk);
    const hit = tokens.some((token) => {
      const flat = loose(token);
      if (wanted.has(token) || wanted.has(flat)) return true;
      // العربية بتزوّد حروف على آخر الكلمة (ارحم / ارحمني)، فبنقبل إن كلمة
      // البحث تبقى بداية الكلمة أو العكس، بشرط ٣ حروف على الأقل.
      for (const want of wanted) {
        if (want.length >= 3 && (token.startsWith(want) || flat.startsWith(want))) return true;
        if (token.length >= 3 && want.startsWith(token)) return true;
      }
      return false;
    });
    parts.push({ text: chunk, hit });
  }
  return parts;
}
