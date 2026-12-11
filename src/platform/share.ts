/**
 * مشاركة آية كصورة: الرسم بالكانفس بنفس ورق التطبيق وخطوطه، والتصدير PNG.
 *
 * ملاحظة مهمة: تشكيل العربي في الكانفس بيعتمد على المتصفح نفسه (Chrome و
 * WebView بيشكّلوا صح). عشان كده الصورة بتتعرض للمستخدم قبل ما تتحفظ،
 * والفحص في المشروع بيقرأ بكسلات الصورة نفسها مش بيثق في نتيجة الرسم.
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
const VERSE_LINE = { ar: 1.85, en: 1.55 } as const;

async function ensureFonts(specs: string[], sample: string): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  await Promise.all(specs.map((spec) => document.fonts.load(spec, sample).catch(() => undefined)));
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = text.replace(/\s+/g, ' ').trim().split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth || current === '') {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function renderVerseImage(input: VerseImageInput): Promise<Blob> {
  const arabic = input.language === 'ar';
  const verseFont = `${VERSE_SIZE[arabic ? 'ar' : 'en']}px ${arabic ? '"Amiri"' : '"EB Garamond"'}`;
  const uiFont = (size: number) => `${size}px "IBM Plex Sans Arabic"`;
  await ensureFonts([verseFont, uiFont(30), uiFont(34), uiFont(28)], input.text);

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

  // ترويسة صغيرة: اسم الخانة اللي جه منها المزمور.
  ctx.fillStyle = INK_SOFT;
  ctx.font = uiFont(30);
  if ('letterSpacing' in ctx) (ctx as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '1px';
  ctx.fillText(input.header, edge, 150);

  // خط الرُّبريك القصير تحت الترويسة، زي علامة القسم في القارئ.
  ctx.fillStyle = ACCENT;
  ctx.fillRect(arabic ? WIDTH - PAD - 72 : PAD, 178, 72, 3);

  // نص الآية، في وسط المساحة بين الترويسة والتذييل.
  ctx.fillStyle = INK;
  ctx.font = verseFont;
  const lineHeight = Math.round(VERSE_SIZE[arabic ? 'ar' : 'en'] * VERSE_LINE[arabic ? 'ar' : 'en']);
  const lines = wrapLines(ctx, input.text, inner);
  const blockHeight = lines.length * lineHeight;
  // في وسط المساحة بين خط الترويسة وخط التذييل، عشان الفراغ يتوزّع على الجانبين.
  const regionTop = 250;
  const regionBottom = HEIGHT - 230 - 70;
  const centred = regionTop + Math.max(0, regionBottom - regionTop - blockHeight) / 2;
  const top = Math.min(regionBottom - blockHeight, Math.max(regionTop, centred)) + Math.round(lineHeight * 0.78);
  lines.forEach((line, index) => {
    ctx.fillText(line, edge, top + index * lineHeight);
  });

  // تذييل: خط شعري، ثم القسم وخانة القراءة، ثم المرجع.
  const footerRule = HEIGHT - 230;
  ctx.fillStyle = RULE;
  ctx.fillRect(PAD, footerRule, WIDTH - PAD * 2, 1);

  ctx.fillStyle = INK;
  ctx.font = uiFont(34);
  ctx.fillText(`${input.sectionTitle} · ${input.slotLabel}`, edge, footerRule + 64);

  ctx.fillStyle = INK_SOFT;
  ctx.font = uiFont(28);
  ctx.fillText(input.reference, edge, footerRule + 116);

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
