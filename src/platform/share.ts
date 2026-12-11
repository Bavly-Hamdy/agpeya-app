/**
 * مشاركة آية كصورة: الرسم بالكانفس بنفس ورق التطبيق وخطوطه، والتصدير PNG.
 *
 * ملاحظة مهمة: تشكيل العربي في الكانفس بيعتمد على المتصفح نفسه (Chrome و
 * WebView بيشكّلوا صح). عشان كده الصورة بتتعرض للمستخدم قبل ما تتحفظ،
 * والفحص في المشروع بيقرأ بكسلات الصورة نفسها مش بيثق في نتيجة الرسم.
 *
 * النص مش بيتقص عند حد ثابت: بيتقاس بنفس محرك الرسم، وبيتصغّر لحد ما يدخل
 * في المساحة المتاحة، ولو لسه طويل بيتكمّل اللي بيدخل وبيتعلّم بالثلاث نقط.
 */
import type { LanguageCode } from '../core/agpeya/schema';

export interface VerseImageInput {
  text: string;
  language: LanguageCode;
  /** ترويسة الصورة الصغيرة زي «آية اليوم». */
  header: string;
  /** عنوان القسم زي «المزمور الخامس». */
  sectionTitle: string;
  /** خانة القراءة زي «مزمور العشية». */
  slotLabel: string;
  /** مرجع المزمور زي «مزامير ٥: ١-١٢». */
  reference: string;
}

const WIDTH = 1080;
const HEIGHT = 1350;
const PAD = 110;
const PAPER = '#fbfaf6';
const INK = '#171613';
const INK_SOFT = '#4d4a43';
const RULE = '#d9d4c7';
const ACCENT = '#973a2c';

const VERSE_SIZE = { ar: 62, en: 56 } as const;
/** أصغر حجم مقبول للنص قبل ما نلجأ للاختصار. */
const MIN_VERSE_SIZE = { ar: 40, en: 36 } as const;
const VERSE_LINE = { ar: 1.85, en: 1.55 } as const;

const FOOTER_RULE = HEIGHT - 230;
const REGION_TOP = 250;
const REGION_BOTTOM = FOOTER_RULE - 70;
const ELLIPSIS = '…';

/** دالة قياس بعرض النص بخط معيّن؛ في المتصفح هي `ctx.measureText`. */
export type Measurer = (text: string, font: string) => number;

/** بيقطع كلمة أطول من السطر نفسه بالحرف، بدل ما تخرج بره الإطار. */
function splitLongWord(word: string, maxWidth: number, measure: (value: string) => number): string[] {
  const chunks: string[] = [];
  let rest = word;
  while (rest.length > 1 && measure(rest) > maxWidth) {
    let cut = rest.length - 1;
    while (cut > 1 && measure(rest.slice(0, cut)) > maxWidth) cut -= 1;
    chunks.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  if (rest) chunks.push(rest);
  return chunks;
}

function wrapLines(text: string, maxWidth: number, measure: (value: string) => number): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    if (measure(word) > maxWidth) {
      if (current) {
        lines.push(current);
        current = '';
      }
      lines.push(...splitLongWord(word, maxWidth, measure));
      continue;
    }
    const candidate = current ? `${current} ${word}` : word;
    if (!current || measure(candidate) <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export interface VerseLayout {
  fontSize: number;
  lineHeight: number;
  lines: string[];
  /** true لو النص أطول من المساحة حتى بأصغر حجم. */
  truncated: boolean;
}

/**
 * تخطيط نص الآية جوه المساحة المتاحة: بيجرّب من أكبر حجم لأصغره، وأول حجم
 * يدخل بأسطره كلها هو اللي بيتاخد.
 */
export function layoutVerse(input: {
  text: string;
  language: LanguageCode;
  maxWidth: number;
  regionHeight: number;
  measure: Measurer;
}): VerseLayout {
  const { text, language, maxWidth, regionHeight, measure } = input;
  const family = language === 'ar' ? '"Amiri"' : '"EB Garamond"';
  const largest = VERSE_SIZE[language];
  const smallest = MIN_VERSE_SIZE[language];

  let last: VerseLayout | null = null;
  for (let size = largest; size >= smallest; size -= 2) {
    const font = `${size}px ${family}`;
    const lines = wrapLines(text, maxWidth, (value) => measure(value, font));
    const lineHeight = Math.round(size * VERSE_LINE[language]);
    last = { fontSize: size, lineHeight, lines, truncated: false };
    if (lines.length * lineHeight <= regionHeight) return last;
  }

  const fallback = last ?? { fontSize: smallest, lineHeight: Math.round(smallest * VERSE_LINE[language]), lines: [], truncated: false };
  const fits = Math.max(1, Math.floor(regionHeight / fallback.lineHeight));
  if (fallback.lines.length <= fits) return fallback;

  const lines = fallback.lines.slice(0, fits);
  const lastLine = lines[lines.length - 1] ?? '';
  const trimmed = lastLine.replace(/\s+\S*$/, '').replace(/[\s،,.؛;:]+$/, '');
  lines[lines.length - 1] = `${trimmed}${ELLIPSIS}`;
  return { ...fallback, lines, truncated: true };
}

async function ensureFonts(specs: string[], sample: string): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  await Promise.all(specs.map((spec) => document.fonts.load(spec, sample).catch(() => undefined)));
}

export async function renderVerseImage(input: VerseImageInput): Promise<Blob> {
  const arabic = input.language === 'ar';
  const uiFont = (size: number) => `${size}px "IBM Plex Sans Arabic"`;
  const verseFont = (size: number) => `${size}px ${arabic ? '"Amiri"' : '"EB Garamond"'}`;
  await ensureFonts([verseFont(VERSE_SIZE[arabic ? 'ar' : 'en']), uiFont(30), uiFont(34), uiFont(28)], input.text);

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas-2d-unavailable');

  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.direction = arabic ? 'rtl' : 'ltr';
  ctx.textAlign = arabic ? 'right' : 'left';
  const edge = arabic ? WIDTH - PAD : PAD;
  const inner = WIDTH - PAD * 2;
  const spacing = ctx as CanvasRenderingContext2D & { letterSpacing?: string };

  // ترويسة صغيرة: اسم الخانة اللي جه منها المزمور.
  ctx.fillStyle = INK_SOFT;
  ctx.font = uiFont(30);
  if ('letterSpacing' in ctx) spacing.letterSpacing = '1px';
  ctx.fillText(input.header, edge, 150);
  // الترويسة بس هي اللي بتاخد تباعد حروف؛ النص والتذييل بلا زيادة.
  if ('letterSpacing' in ctx) spacing.letterSpacing = '0px';

  // خط الرُّبريك القصير تحت الترويسة، زي علامة القسم في القارئ.
  ctx.fillStyle = ACCENT;
  ctx.fillRect(arabic ? WIDTH - PAD - 72 : PAD, 178, 72, 3);

  // نص الآية: بيتقاس بنفس محرك الرسم، وبيتصغّر لحد ما يدخل في المساحة.
  const layout = layoutVerse({
    text: input.text,
    language: input.language,
    maxWidth: inner,
    regionHeight: REGION_BOTTOM - REGION_TOP,
    measure: (value, font) => {
      ctx.font = font;
      return ctx.measureText(value).width;
    },
  });

  ctx.fillStyle = INK;
  ctx.font = verseFont(layout.fontSize);
  const blockHeight = layout.lines.length * layout.lineHeight;
  // في وسط المساحة بين خط الترويسة وخط التذييل، عشان الفراغ يتوزّع على الجانبين.
  const centred = REGION_TOP + Math.max(0, REGION_BOTTOM - REGION_TOP - blockHeight) / 2;
  const top = Math.min(REGION_BOTTOM - blockHeight, Math.max(REGION_TOP, centred)) + Math.round(layout.lineHeight * 0.78);
  layout.lines.forEach((line, index) => {
    ctx.fillText(line, edge, top + index * layout.lineHeight);
  });

  // تذييل: خط شعري، ثم القسم وخانة القراءة، ثم المرجع.
  ctx.fillStyle = RULE;
  ctx.fillRect(PAD, FOOTER_RULE, inner, 1);

  const footer = [input.sectionTitle, input.slotLabel].filter((part) => part.trim().length > 0).join(' · ');
  const footerSize = [34, 30, 26].find((size) => {
    ctx.font = uiFont(size);
    return ctx.measureText(footer).width <= inner;
  }) ?? 26;

  ctx.fillStyle = INK;
  ctx.font = uiFont(footerSize);
  ctx.fillText(footer, edge, FOOTER_RULE + 64);

  ctx.fillStyle = INK_SOFT;
  ctx.font = uiFont(28);
  ctx.fillText(input.reference, edge, FOOTER_RULE + 116);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('image-encode-failed'));
    }, 'image/png');
  });
}

export function canShareFiles(blob: Blob): boolean {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.canShare !== 'function') return false;
    const file = new File([blob], 'verse.png', { type: 'image/png' });
    return navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** بيشارك الصورة لو النظام بيقبل مشاركة ملفات، وإلا بينزّلها. */
export async function shareImage(
  blob: Blob,
  filename: string,
  title: string,
): Promise<'shared' | 'downloaded' | 'failed'> {
  if (canShareFiles(blob)) {
    try {
      const file = new File([blob], filename, { type: 'image/png' });
      await navigator.share({ files: [file], title });
      return 'shared';
    } catch (error) {
      // إلغاء المستخدم مش خطأ: بنرجع من غير ما ننزّل حاجة.
      if (error instanceof DOMException && error.name === 'AbortError') return 'failed';
    }
  }
  try {
    downloadBlob(blob, filename);
    return 'downloaded';
  } catch {
    return 'failed';
  }
}
