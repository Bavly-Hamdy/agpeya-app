/**
 * ملف PDF بسيط من صور: كل صفحة صورة JPEG بحجم A4.
 *
 * ليه صور مش نص؟ العربي في PDF محتاج تضمين خط وتشكيل حروف، وده يا إما مكتبة
 * كبيرة يا إما نص مقطّع. الرسم على canvas في المتصفح بيطلّع العربي صح، والصفحة
 * بتتحوّل صورة JPEG جوّه PDF عادي بيفتح في أي قارئ ويطبَع. مفيش مكتبة جديدة
 * ومفيش حاجة بتطلع من الجهاز.
 */

/** مقاس A4 بالنقط (1/72 بوصة) — اللي قارئات PDF بتتوقعه. */
export const A4_WIDTH_PT = 595.28;
export const A4_HEIGHT_PT = 841.89;

export interface PdfImagePage {
  /** بايتات JPEG زي ما هي. */
  jpeg: Uint8Array;
  /** مقاس الصورة بالبكسل — بيتحول لنقط A4 عند العرض. */
  pixelWidth: number;
  pixelHeight: number;
}

const encoder = new TextEncoder();

/** بيبني بايتات PDF من صفحات صور. بيرجع Uint8Array جاهز للكتابة كملف. */
export function imagesToPdf(pages: readonly PdfImagePage[]): Uint8Array {
  const chunks: Uint8Array[] = [];
  let length = 0;
  const push = (part: string | Uint8Array) => {
    const bytes = typeof part === 'string' ? encoder.encode(part) : part;
    chunks.push(bytes);
    length += bytes.length;
  };

  /** موضع كل كائن بالبايت، عشان جدول xref. الفهرس 1-based. */
  const offsets: number[] = [];
  const beginObject = (number: number) => {
    offsets[number] = length;
    push(`${number} 0 obj\n`);
  };

  push('%PDF-1.4\n');
  // بايتات عالية عشان الملف يتحسب ثنائي مش نص.
  push(new Uint8Array([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const pageCount = Math.max(1, pages.length);
  const pageObjects = pages.map((_, index) => 3 + index * 3);

  beginObject(1);
  push('<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');
  beginObject(2);
  push(`<< /Type /Pages /Kids [${pageObjects.map((n) => `${n} 0 R`).join(' ')}] /Count ${pageCount} >>\nendobj\n`);

  pages.forEach((page, index) => {
    const pageNumber = 3 + index * 3;
    const contentNumber = pageNumber + 1;
    const imageNumber = pageNumber + 2;

    beginObject(pageNumber);
    push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_WIDTH_PT} ${A4_HEIGHT_PT}] ` +
        `/Resources << /XObject << /Im0 ${imageNumber} 0 R >> >> /Contents ${contentNumber} 0 R >>\nendobj\n`,
    );

    const content = `q\n${A4_WIDTH_PT} 0 0 ${A4_HEIGHT_PT} 0 0 cm\n/Im0 Do\nQ\n`;
    beginObject(contentNumber);
    push(`<< /Length ${content.length} >>\nstream\n${content}endstream\nendobj\n`);

    beginObject(imageNumber);
    push(
      `<< /Type /XObject /Subtype /Image /Width ${page.pixelWidth} /Height ${page.pixelHeight} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>\nstream\n`,
    );
    push(page.jpeg);
    push('\nendstream\nendobj\n');
  });

  const objectCount = 2 + pageCount * 3;
  const xrefStart = length;
  push(`xref\n0 ${objectCount + 1}\n`);
  push('0000000000 65535 f \n');
  for (let number = 1; number <= objectCount; number += 1) {
    push(`${String(offsets[number] ?? 0).padStart(10, '0')} 00000 n \n`);
  }
  push(`trailer\n<< /Size ${objectCount + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`);

  const out = new Uint8Array(length);
  let cursor = 0;
  for (const chunk of chunks) {
    out.set(chunk, cursor);
    cursor += chunk.length;
  }
  return out;
}
