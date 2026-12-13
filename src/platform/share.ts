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
import type { CardStyle } from '../core/settings/store';

export type { CardStyle };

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

export type VerseImageFormat = 'portrait' | 'square' | 'story';

/** المقاسات اللي المستخدم بيختار منها قبل المشاركة. */
export const VERSE_FORMATS: readonly VerseImageFormat[] = ['portrait', 'square', 'story'];

const FORMAT_SIZE: Record<VerseImageFormat, { width: number; height: number }> = {
  portrait: { width: 1080, height: 1350 },
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
};

/** أبعاد اللوحة الحالية؛ بتتظبط في أول الرسم حسب المقاس المختار. */
let W = 1080;
let H = 1350;

/* لوحة الهوية: عنّابي غامق، ذهب عتيق، عاج دافئ — نفس غلاف التطبيق. */
const OXBLOOD = '#5b1622';
const GOLD = '#d9c08a';
const GOLD_BRIGHT = '#e8cf98';
const GOLD_DIM = 'rgba(217, 192, 138, 0.45)';
const IVORY = '#f8eed8';

/** إطار الصورة: إطاران ذهبيان مزدوجان زي لوحة الغلاف. */
const FRAME_OUT = 34;
const FRAME_IN = 58;
/** أقصى عرض لنص الآية، بعيد عن الإطار. */
const TEXT_INSET = 168;

/** أنماط الكارت الثلاثة: بتختلف في خط الآية وأرضية اللوحة بس. */
export type CardStyleKey = CardStyle;

const CARD_STYLE: Record<CardStyle, { family: string; max: number; min: number; line: number }> = {
  a: { family: '"Alexandria"', max: 60, min: 42, line: 2.0 },
  b: { family: '"Scheherazade New"', max: 62, min: 44, line: 2.15 },
  c: { family: '"Cairo"', max: 62, min: 42, line: 2.05 },
};

const VERSE_SIZE = { ar: 62, en: 60 } as const;
/** أصغر حجم مقبول للنص قبل ما نلجأ للاختصار. */
const MIN_VERSE_SIZE = { ar: 42, en: 38 } as const;
const VERSE_LINE = { ar: 1.95, en: 1.5 } as const;

let VERSE_TOP = 318;
let VERSE_BOTTOM = 1000;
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
  family?: string;
  largest?: number;
  smallest?: number;
  line?: number;
}): VerseLayout {
  const { text, language, maxWidth, regionHeight, measure } = input;
  const family = input.family ?? (language === 'ar' ? '"Amiri"' : '"EB Garamond"');
  const largest = input.largest ?? VERSE_SIZE[language];
  const smallest = input.smallest ?? MIN_VERSE_SIZE[language];
  const lineRatio = input.line ?? VERSE_LINE[language];

  let last: VerseLayout | null = null;
  for (let size = largest; size >= smallest; size -= 2) {
    const font = `${size}px ${family}`;
    const lines = wrapLines(text, maxWidth, (value) => measure(value, font));
    const lineHeight = Math.round(size * lineRatio);
    last = { fontSize: size, lineHeight, lines, truncated: false };
    if (lines.length * lineHeight <= regionHeight) return last;
  }

  const fallback =
    last ?? { fontSize: smallest, lineHeight: Math.round(smallest * lineRatio), lines: [], truncated: false };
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

/** أ: أرضية غنية مسطّحة مع ضوء شعاعي ناعم وحبيبات ورق خفيفة. */
function groundLight(ctx: CanvasRenderingContext2D): void {
  // التدرّج بيترسم على كانفس صغير وبعدين يتكبّر: الرندر المباشر بيحطّ نقط
  // تدريج خفيفة على كل بكسل، فالـ PNG بيطلع ملايين البايتات بدل مية وخمسين ألف.
  const scale = 4;
  const small = document.createElement('canvas');
  small.width = Math.round(W / scale);
  small.height = Math.round(H / scale);
  const g = small.getContext('2d');
  if (g) {
    const w = small.width;
    const h = small.height;
    g.fillStyle = OXBLOOD;
    g.fillRect(0, 0, w, h);
    const light = g.createRadialGradient(w * 0.42, h * 0.3, 15, w * 0.5, h * 0.45, h * 0.95);
    light.addColorStop(0, 'rgba(255, 226, 176, 0.16)');
    light.addColorStop(0.45, 'rgba(120, 32, 44, 0.35)');
    light.addColorStop(1, 'rgba(43, 10, 16, 0.92)');
    g.fillStyle = light;
    g.fillRect(0, 0, w, h);
    ctx.drawImage(small, 0, 0, W, H);
  } else {
    ctx.fillStyle = OXBLOOD;
    ctx.fillRect(0, 0, W, H);
  }
  let seed = 20261211;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  // حبيبات ورق خفيفة: نقط قليلة وكبيرة نسبيًا، عشان الملمس يبان والـ PNG
  // ميكبرش عشر مرات من النقط الدقيقة.
  for (let i = 0; i < 1500; i += 1) {
    const x = rnd() * W;
    const y = rnd() * H;
    ctx.fillStyle = rnd() > 0.5 ? 'rgba(255, 240, 210, 0.05)' : 'rgba(30, 8, 12, 0.07)';
    ctx.fillRect(x, y, 2.6, 2.6);
  }
}

/** ب: هامش مخطوط مذهَّب: شريط أفتح بين الإطارين وقصبات على الجوانب. */
function groundMargin(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = OXBLOOD;
  ctx.fillRect(0, 0, W, H);
  const band = 108;
  ctx.fillStyle = '#6b1c29';
  ctx.fillRect(FRAME_OUT, FRAME_OUT, W - FRAME_OUT * 2, band - FRAME_OUT);
  ctx.fillRect(FRAME_OUT, H - band, W - FRAME_OUT * 2, band - FRAME_OUT);
  ctx.fillRect(FRAME_OUT, FRAME_OUT, band - FRAME_OUT, H - FRAME_OUT * 2);
  ctx.fillRect(W - band, FRAME_OUT, band - FRAME_OUT, H - FRAME_OUT * 2);

  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(band, band, W - band * 2, H - band * 2);

  const rosette = (cx: number, cy: number) => {
    ctx.save();
    ctx.strokeStyle = GOLD_BRIGHT;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 13);
    ctx.lineTo(cx + 13, cy);
    ctx.lineTo(cx, cy + 13);
    ctx.lineTo(cx - 13, cy);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = GOLD_BRIGHT;
    ctx.fill();
    ctx.restore();
  };
  const midX = W / 2;
  const midY = H / 2;
  rosette(midX, (FRAME_OUT + band) / 2);
  rosette(midX, H - (FRAME_OUT + band) / 2);
  rosette((FRAME_OUT + band) / 2, midY);
  rosette(W - (FRAME_OUT + band) / 2, midY);
}

/** ج: نمط قبطي هندسي هادئ تحت النص، بشفافية منخفضة. */
function groundPattern(ctx: CanvasRenderingContext2D): void {
  ctx.fillStyle = OXBLOOD;
  ctx.fillRect(0, 0, W, H);
  const step = 120;
  ctx.save();
  ctx.strokeStyle = 'rgba(217, 192, 138, 0.10)';
  ctx.lineWidth = 1.4;
  for (let y = -step; y < H + step; y += step) {
    for (let x = -step; x < W + step; x += step) {
      const cx = x + ((y / step) % 2 === 0 ? 0 : step / 2);
      const r = step * 0.32;
      ctx.beginPath();
      ctx.moveTo(cx, y - r);
      ctx.lineTo(cx + r, y);
      ctx.lineTo(cx, y + r);
      ctx.lineTo(cx - r, y);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx, y - r * 0.45);
      ctx.lineTo(cx, y + r * 0.45);
      ctx.moveTo(cx - r * 0.45, y);
      ctx.lineTo(cx + r * 0.45, y);
      ctx.stroke();
    }
  }
  ctx.restore();
  const vignette = ctx.createRadialGradient(W / 2, H / 2, H * 0.2, W / 2, H / 2, H * 0.8);
  vignette.addColorStop(0, 'rgba(91, 22, 34, 0.55)');
  vignette.addColorStop(1, 'rgba(67, 15, 25, 0.1)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, W, H);
}

/** إطار اللوحة: خطّان ذهبيان متوازيان وأربع زوايا مقوّسة. */
function drawFrame(ctx: CanvasRenderingContext2D, cornerInset = 80): void {
  ctx.save();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.strokeRect(FRAME_OUT, FRAME_OUT, W - FRAME_OUT * 2, H - FRAME_OUT * 2);

  ctx.strokeStyle = GOLD_DIM;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(FRAME_IN, FRAME_IN, W - FRAME_IN * 2, H - FRAME_IN * 2);

  // زوايا مقوّسة جوه الإطار الداخلي، زي حواف المخطوط.
  const inset = cornerInset;
  const arm = 46;
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  const corners: Array<[number, number, number, number]> = [
    [inset, inset, 1, 1],
    [W - inset, inset, -1, 1],
    [inset, H - inset, 1, -1],
    [W - inset, H - inset, -1, -1],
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

export async function renderVerseImage(
  input: VerseImageInput,
  style: CardStyle = 'b',
  format: VerseImageFormat = 'portrait',
): Promise<Blob> {
  const arabic = input.language === 'ar';
  const uiFont = (size: number) => `${size}px "IBM Plex Sans Arabic"`;
  const displayFont = (size: number) => `${size}px "Aref Ruqaa", "Amiri"`;
  const face = CARD_STYLE[style];
  const verseFamily = arabic ? face.family : '"EB Garamond"';
  const verseFont = (size: number) => `${size}px ${verseFamily}`;
  await ensureFonts(
    [verseFont(face.max), uiFont(30), uiFont(34), displayFont(34), displayFont(44)],
    input.text,
  );

  // الأبعاد بتتظبط بعد انتظار الخطوط: من هنا لآخر الرسم مفيش انتظار،
  // فمفيش رندر تاني بيلخبط مقاس اللوحة في النص.
  const size = FORMAT_SIZE[format];
  W = size.width;
  H = size.height;
  VERSE_TOP = Math.round(H * 0.235);
  VERSE_BOTTOM = Math.round(H * 0.735);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas-2d-unavailable');

  // الأرضية بتختلف بين الأنماط الثلاثة، والباقي ثابت.
  if (style === 'b') groundMargin(ctx);
  else if (style === 'c') groundPattern(ctx);
  else groundLight(ctx);

  drawFrame(ctx, style === 'b' ? 138 : 80);

  ctx.direction = arabic ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  const spacing = ctx as CanvasRenderingContext2D & { letterSpacing?: string };
  const centre = W / 2;

  // الصليب في الصدر
  drawCross(ctx, centre, Math.round(H * 0.13), 104, GOLD, 3.2);

  // ترويسة صغيرة تحت الصليب
  ctx.fillStyle = GOLD;
  ctx.font = uiFont(31);
  if ('letterSpacing' in ctx) spacing.letterSpacing = arabic ? '0px' : '3px';
  ctx.fillText(input.header, centre, Math.round(H * 0.213));
  if ('letterSpacing' in ctx) spacing.letterSpacing = '0px';

  // نص الآية
  const layout = layoutVerse({
    text: input.text,
    language: input.language,
    maxWidth: W - TEXT_INSET * 2,
    regionHeight: VERSE_BOTTOM - VERSE_TOP,
    measure: (value, font) => {
      ctx.font = font;
      return ctx.measureText(value).width;
    },
    family: verseFamily,
    largest: face.max,
    // المربع أضيق من الطويل، فبنسيب الخط يصغّر أكتر بدل ما النص يتقص.
    smallest: format === 'square' ? Math.max(28, face.min - 12) : face.min,
    line: face.line,
  });

  // صعود وهبوط الخط بالقياس الحقيقي: خط العرض طويل، والتقدير بيقص التشكيل.
  ctx.font = verseFont(layout.fontSize);
  const probe = ctx.measureText(layout.lines.join(' ') || input.text);
  const ascent = Math.ceil(probe.actualBoundingBoxAscent || layout.fontSize * 0.9);
  const descent = Math.ceil(probe.actualBoundingBoxDescent || layout.fontSize * 0.4);
  const blockHeight = ascent + descent + (layout.lines.length - 1) * layout.lineHeight;

  // المرجع بحجمه الحقيقي: بيتقاس قبل التوزيع، لأن ارتفاعه بيدخل في حساب
  // ارتفاع المجموعة اللي بتتوسّط بين الترويسة والقدم.
  const refSize =
    [36, 33, 30, 27].find((size) => {
      ctx.font = verseFont(size);
      return ctx.measureText(input.reference).width <= W - TEXT_INSET * 2;
    }) ?? 27;
  const refBlock = Math.round(refSize * 1.35);

  // المجموعة كلها (الآية + الفاصل + المرجع) بتتوسّط في المساحة بين الترويسة
  // والقدم، عشان المقاسات الطويلة متسيبش فراغ كبير تحت.
  const groupHeight = blockHeight + 86 + refBlock;
  const regionTop = VERSE_TOP;
  const regionBottom = H - (format === 'square' ? 150 : style === 'b' ? 210 : 180);
  const groupTop = regionTop + Math.max(0, (regionBottom - regionTop - groupHeight) / 2);
  const firstBaseline = Math.min(groupTop, regionBottom - groupHeight) + ascent;

  ctx.fillStyle = IVORY;
  layout.lines.forEach((line, index) => {
    ctx.fillText(line, centre, firstBaseline + index * layout.lineHeight);
  });

  const verseEnd = firstBaseline + (layout.lines.length - 1) * layout.lineHeight + descent;
  const braidY = Math.min(verseEnd + 86, regionBottom - refBlock);

  drawDivider(ctx, centre, braidY, 320);

  // المرجع: عنوان القسم زي ما التطبيق بيكتبه («المزمور المائة والثاني عشر»)،
  // لأن الرقم المجرّد في خط صغير بيتقري غلط (٢ و٣ بيتشابهوا).
  ctx.fillStyle = GOLD_BRIGHT;
  ctx.font = verseFont(refSize);
  ctx.fillText(input.reference, centre, braidY + 70);

  // اسم التطبيق في القدم، عشان الصورة تسافر ومعاها أصلها: صليب صغير وبعده
  // الاسم، والاتنين متوسّطين كوحدة واحدة.
  ctx.font = displayFont(44);
  const nameWidth = ctx.measureText(input.appName).width;
  const gap = 26;
  const unitWidth = 34 + gap + nameWidth;
  const unitLeft = centre - unitWidth / 2;
  const footY = style === 'b' ? H - 144 : H - 110;
  drawCross(ctx, unitLeft + 17, footY, 34, GOLD_DIM, 2.2);
  ctx.fillStyle = GOLD;
  ctx.textAlign = 'left';
  ctx.fillText(input.appName, unitLeft + 34 + gap, footY + 16);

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
