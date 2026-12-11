/**
 * حسابات المواضع داخل نص الفقرة.
 *
 * القاعدة: كل حساب على النص المنطقي، مش على النص المعروض. علامات العزل
 * والاتجاه (U+2066/2069 وU+200E/200F) بتتحط في الواجهة حوالين الأرقام
 * والشرط، ولو حسبنا عليها الإزاحات بتتزحلق مع أي تغيير في العرض. فبنشيلها
 * هنا قبل أي حساب، وبنعرض نفس النص المنطقي، فالموضع ثابت.
 */

const INVISIBLE = /[\u200B-\u200F\u061C\u2066-\u2069\uFEFF]/g;

/** النص المنطقي: من غير علامات غير مرئية. */
export function logicalText(value: string): string {
  return value.replace(INVISIBLE, '');
}

export interface Range {
  start: number;
  end: number;
}

/** يقصّ المدى على حدود النص ويرتّب طرفيه، ويرجّع null لو ما بقاش مدى. */
export function clampRange(range: Range, length: number): Range | null {
  const start = Math.max(0, Math.min(Math.floor(Math.min(range.start, range.end)), length));
  const end = Math.max(0, Math.min(Math.floor(Math.max(range.start, range.end)), length));
  if (end - start < 1) return null;
  return { start, end };
}

/**
 * مكان التحديد بعد أي تغيير في نص الفقرة.
 *
 * الموضع لوحده مش كفاية: لو فقرة اتغيّر ترتيبها أو نصها، الإزاحات القديمة
 * بتقع على كلام تاني. فبنتأكد إن النص عند الموضع هو نفسه الاقتباس المحفوظ،
 * ولو اختلف بندوّر على الاقتباس نفسه في الفقرة، ولو مش موجود منعلّمش حاجة
 * بدل ما نعلّم كلام غلط. التحديد بيفضل في القايمة على أي حال.
 */
export function locateMark(
  text: string,
  mark: { start: number; end: number; quote?: string | null },
): Range | null {
  const quote = logicalText(mark.quote ?? '');
  const exact = clampRange(mark, text.length);
  if (exact && (!quote || text.slice(exact.start, exact.end) === quote)) return exact;
  if (quote) {
    const at = text.indexOf(quote);
    if (at >= 0) return { start: at, end: at + quote.length };
  }
  return null;
}

export interface Segment {
  text: string;
  /** معرّف التحديد لو القطعة دي متعلمة، وإلا null. */
  markId: string | null;
}

/**
 * يقسّم النص لقطع: كل قطعة إما متعلمة (بمعرّف التحديد) أو عادية.
 * لو التحديدات متداخلة أو متلاصقة بتندمج في قطعة واحدة بمعرّف أول تحديث.
 */
export function segmentByMarks(
  text: string,
  marks: readonly { id: string; start: number; end: number }[],
): Segment[] {
  const sorted = marks
    .map((mark) => ({ id: mark.id, range: clampRange(mark, text.length) }))
    .filter((item): item is { id: string; range: Range } => item.range !== null)
    .sort((a, b) => a.range.start - b.range.start);

  if (sorted.length === 0) return [{ text, markId: null }];

  const out: Segment[] = [];
  let cursor = 0;
  for (const item of sorted) {
    const start = Math.max(cursor, item.range.start);
    const end = Math.max(start, item.range.end);
    if (start > cursor) out.push({ text: text.slice(cursor, start), markId: null });
    if (end > start) {
      const last = out[out.length - 1];
      if (last && last.markId !== null && last.markId === item.id) {
        last.text += text.slice(start, end);
      } else if (last && last.markId !== null && out.length > 0 && last.markId !== item.id) {
        // تحديد ملاصق: نكمّل في قطعة جديدة عشان يفضل لكل تحديث معرّفه.
        out.push({ text: text.slice(start, end), markId: item.id });
      } else {
        out.push({ text: text.slice(start, end), markId: item.id });
      }
      cursor = end;
    }
  }
  if (cursor < text.length) out.push({ text: text.slice(cursor), markId: null });
  return out.filter((segment) => segment.text.length > 0);
}
