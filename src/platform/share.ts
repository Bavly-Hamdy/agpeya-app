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
  /** اسم التطبيق اللي بيتكتب في قدم الصورة، عشان الصورة تسافر ومعاها أصلها. */
  appName: string;
}

const WIDTH = 1080;
const HEIGHT = 1350;

/* لوحة الهوية: عنّابي غامق، ذهب عتيق، عاج دافئ — نفس غلاف التطبيق. */
const OXBLOOD = '#5b1622';
const OXBLOOD_DEEP = '#430f19';
const GOLD = '#d9c08a';
const GOLD_BRIGHT = '#e8cf98';
const GOLD_DIM = 'rgba(217, 192, 138, 0.45)';
const IVORY = '#f8eed8';

/** إطار الصورة: إطاران ذهبيان مزدوجان زي لوحة الغلاف. */
const FRAME_OUT = 34;
const FRAME_IN = 58;
/** أقصى عرض لنص الآية، بعيد عن الإطار. */
const TEXT_INSET = 168;

const VERSE_SIZE = { ar: 62, en: 60 } as const;
/** أصغر حجم مقبول للنص قبل ما نلجأ للاختصار. */
const MIN_VERSE_SIZE = { ar: 42, en: 38 } as const;
const VERSE_LINE = { ar: 1.95, en: 1.5 } as const;

const VERSE_TOP = 318;
const VERSE_BOTTOM = 1000;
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
 * تخطيط نص الآية جوه المساحة المتاحة: بيجرّب من أكبر حجم لأصره، وأول حجم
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

  const fallback =
    last ?? { fontSize: smallest, lineHeight: Math.round(smallest * VERSE_LINE[language]), lines: [], truncated: false };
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

/** صليب قبطي مرسوم بنفس هندسة أيقونة التطبيق: ذراعان، دائرة قلب، ونقطة في كل طرف. */
function drawCross(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  color: string,
  lineWidth: number,
): void {
  const arm = size / 2;
  const dot = size * 0.045;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - arm);
  ctx.lineTo(cx, cy + arm);
  ctx.moveTo(cx - arm, cy);
  ctx.lineTo(cx + arm, cy);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.105, 0, Math.PI * 2);
  ctx.stroke();
  for (const [dx, dy] of [
    [0, -arm],
    [0, arm],
    [-arm, 0],
    [arm, 0],
  ] as const) {
    ctx.beginPath();
    ctx.arc(cx + dx, cy + dy, dot, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** إطار اللوحة: خطّان ذهبيان متوازيان وأربع زوايا مقوّسة. */
function drawFrame(ctx: CanvasRenderingContext2D): void {
  ctx.save();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.strokeRect(FRAME_OUT, FRAME_OUT, WIDTH - FRAME_OUT * 2, HEIGHT - FRAME_OUT * 2);

  ctx.strokeStyle = GOLD_DIM;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(FRAME_IN, FRAME_IN, WIDTH - FRAME_IN * 2, HEIGHT - FRAME_IN * 2);

  // زوايا مقوّسة جوه الإطار الداخلي، زي حواف المخطوط.
  const inset = FRAME_IN + 22;
  const arm = 46;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  const corners: Array<[number, number, number, number]> = [
    [inset, inset, 1, 1],
    [WIDTH - inset, inset, -1, 1],
    [inset, HEIGHT - inset, 1, -1],
    [WIDTH - inset, HEIGHT - inset, -1, -1],
  ];
  for (const [x, y, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(x + arm * sx, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + arm * sy);
    ctx.stroke();
  }
  ctx.restore();
}

/** فاصل ذهبي: خط رفيع بقصبة في نصه، زي فواصل المخطوط. */
function drawDivider(ctx: CanvasRenderingContext2D, cx: number, cy: number, width: number): void {
  const half = width / 2;
  ctx.save();
  ctx.strokeStyle = GOLD_DIM;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(cx - half, cy);
  ctx.lineTo(cx - 16, cy);
  ctx.moveTo(cx + 16, cy);
  ctx.lineTo(cx + half, cy);
  ctx.stroke();

  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy - 9);
  ctx.lineTo(cx + 9, cy);
  ctx.lineTo(cx, cy + 9);
  ctx.lineTo(cx - 9, cy);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

export async function renderVerseImage(input: VerseImageInput): Promise<Blob> {
  const arabic = input.language === 'ar';
  const uiFont = (size: number) => `${size}px "IBM Plex Sans Arabic"`;
  const displayFont = (size: number) => `${size}px "Aref Ruqaa", "Amiri"`;
  // الآية بخط المتن (أميري): نَسخ واضح، نقط الحروف بتفضل مميّزة في أي حجم،
  // وخط العرض (Aref Ruqaa) محفوظ للترويسة واسم التطبيق بس.
  const verseFont = (size: number) => `${size}px ${arabic ? '"Amiri"' : '"EB Garamond"'}`;
  await ensureFonts(
    [verseFont(VERSE_SIZE[arabic ? 'ar' : 'en']), uiFont(30), uiFont(34), displayFont(34), displayFont(44)],
    input.text,
  );

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas-2d-unavailable');

  // الأرضية العنّابية
  ctx.fillStyle = OXBLOOD;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  // تدرّج خفيف يغمّق الحواف، فالصورة تبان لوحة مش مستطيل لون واحد.
  const wash = ctx.createRadialGradient(WIDTH / 2, HEIGHT * 0.4, 80, WIDTH / 2, HEIGHT * 0.4, HEIGHT * 0.85);
  wash.addColorStop(0, 'rgba(255, 226, 176, 0.035)');
  wash.addColorStop(0.55, 'rgba(67, 15, 25, 0.35)');
  wash.addColorStop(1, OXBLOOD_DEEP);
  ctx.fillStyle = wash;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  drawFrame(ctx);

  ctx.direction = arabic ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  const spacing = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  const centre = WIDTH / 2;

  // الصليب في الصدر
  drawCross(ctx, centre, 176, 104, GOLD, 3.2);

  // ترويسة صغيرة تحت الصليب
  ctx.fillStyle = GOLD;
  ctx.font = uiFont(31);
  if ('letterSpacing' in ctx) spacing.letterSpacing = arabic ? '0px' : '3px';
  ctx.fillText(input.header, centre, 288);
  if ('letterSpacing' in ctx) spacing.letterSpacing = '0px';

  // نص الآية
  const layout = layoutVerse({
    text: input.text,
    language: input.language,
    maxWidth: WIDTH - TEXT_INSET * 2,
    regionHeight: VERSE_BOTTOM - VERSE_TOP,
    measure: (value, font) => {
      ctx.font = font;
      return ctx.measureText(value).width;
    },
  });

  // صعود وهبوط الخط بالقياس الحقيقي: خط العرض طويل، والتقدير بيقص التشكيل.
  ctx.font = verseFont(layout.fontSize);
  const probe = ctx.measureText(layout.lines.join(' ') || input.text);
  const ascent = Math.ceil(probe.actualBoundingBoxAscent || layout.fontSize * 0.9);
  const descent = Math.ceil(probe.actualBoundingBoxDescent || layout.fontSize * 0.4);
  const blockHeight = ascent + descent + (layout.lines.length - 1) * layout.lineHeight;
  const centredTop = VERSE_TOP + Math.max(0, VERSE_BOTTOM - VERSE_TOP - blockHeight) / 2;
  const firstBaseline = Math.min(VERSE_BOTTOM - blockHeight, Math.max(VERSE_TOP, centredTop)) + ascent;

  ctx.fillStyle = IVORY;
  layout.lines.forEach((line, index) => {
    ctx.fillText(line, centre, firstBaseline + index * layout.lineHeight);
  });

  const verseEnd = firstBaseline + (layout.lines.length - 1) * layout.lineHeight + descent;
  const braidY = Math.min(verseEnd + 86, 1102);

  drawDivider(ctx, centre, braidY, 320);

  // المرجع: عنوان القسم زي ما التطبيق بيكتبه («المزمور المائة والثاني عشر»)،
  // لأن الرقم المجرّد في خط صغير بيتقري غلط (٢ و٣ بيتشابهوا).
  ctx.fillStyle = GOLD_BRIGHT;
  const refSize =
    [36, 33, 30, 27].find((size) => {
      ctx.font = verseFont(size);
      return ctx.measureText(input.reference).width <= WIDTH - TEXT_INSET * 2;
    }) ?? 27;
  ctx.font = verseFont(refSize);
  ctx.fillText(input.reference, centre, braidY + 70);

  // اسم التطبيق في القدم، عشان الصورة تسافر ومعاها أصلها: صليب صغير وبعده
  // الاسم، والاتنين متوسّطين كوحدة واحدة.
  ctx.font = displayFont(44);
  const nameWidth = ctx.measureText(input.appName).width;
  const gap = 26;
  const unitWidth = 34 + gap + nameWidth;
  const unitLeft = centre - unitWidth / 2;
  drawCross(ctx, unitLeft + 17, 1240, 34, GOLD_DIM, 2.2);
  ctx.fillStyle = GOLD;
  ctx.textAlign = 'left';
  ctx.fillText(input.appName, unitLeft + 34 + gap, 1256);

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
