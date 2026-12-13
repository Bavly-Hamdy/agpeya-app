/**
 * تصدير سجل الصوم PDF: بنرسم الصفحات على canvas (المتصفح بيشكّل العربي صح)،
 * وبعدها بنلفّ كل صفحة JPEG جوّه PDF بسيط من `core/pdf/imagePdf`.
 *
 * مفيش مكتبة PDF جديدة ومفيش أي حاجة بتطلع من الجهاز: الملف بيتكتب على الجهاز
 * وبس، ونفس شيت المشاركة اللي بيستخدمه تصدير النص.
 */
import type { LogPage } from '../core/fasts/logPage';
import { imagesToPdf, type PdfImagePage } from '../core/pdf/imagePdf';

/** A4 بـ١٥٠ نقطة/بوصة: كفاية للطبع، وأقل من نص ميجا للصفحة. */
const PAGE_WIDTH = 1240;
const PAGE_HEIGHT = 1754;
const MARGIN = 96;
const JPEG_QUALITY = 0.92;

interface Fonts {
  title: string;
  heading: string;
  body: string;
  small: string;
}

function fontsFor(language: 'ar' | 'en'): Fonts {
  const family =
    language === 'ar'
      ? "'Amiri', 'Noto Naskh Arabic', serif"
      : "'Alexandria', 'Noto Sans', sans-serif";
  return {
    title: `700 40px ${family}`,
    heading: `700 28px ${family}`,
    body: `400 24px ${family}`,
    small: `400 20px ${family}`,
  };
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

/** بينزل سطر جديد لو مفيش مكان، وبيرجّع اللوحة الجديدة لو لازم. */
class Sheets {
  readonly pages: PdfImagePage[] = [];
  private canvas!: HTMLCanvasElement;
  private ctx!: CanvasRenderingContext2D;
  private y = 0;
  private readonly language: 'ar' | 'en';
  private readonly footer: string;
  private readonly number: (value: number) => string;

  constructor(language: 'ar' | 'en', footer: string, number: (value: number) => string) {
    this.language = language;
    this.footer = footer;
    this.number = number;
    this.newSheet();
  }

  private newSheet(): void {
    if (this.canvas) this.finish();
    this.canvas = document.createElement('canvas');
    this.canvas.width = PAGE_WIDTH;
    this.canvas.height = PAGE_HEIGHT;
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('canvas-unavailable');
    this.ctx = ctx;
    ctx.fillStyle = '#fffdf8';
    ctx.fillRect(0, 0, PAGE_WIDTH, PAGE_HEIGHT);
    ctx.direction = this.language === 'ar' ? 'rtl' : 'ltr';
    ctx.textAlign = this.language === 'ar' ? 'right' : 'left';
    ctx.textBaseline = 'alphabetic';
    this.y = MARGIN;
  }

  get context(): CanvasRenderingContext2D {
    return this.ctx;
  }

  get x(): number {
    return this.language === 'ar' ? PAGE_WIDTH - MARGIN : MARGIN;
  }

  get bottom(): number {
    return PAGE_HEIGHT - MARGIN - 40;
  }

  get cursor(): number {
    return this.y;
  }

  advance(by: number): void {
    this.y += by;
  }

  /** لو مفيش مكان للسطر الجاي، بيقفل الصفحة ويفتح غيرها. */
  ensure(height: number): void {
    if (this.y + height <= this.bottom) return;
    this.newSheet();
  }

  private finish(): void {
    // تذييل الصفحة: اسم التطبيق على الجنب، ورقم الصفحة في النص.
    const ctx = this.ctx;
    ctx.font = "400 18px 'Amiri', 'Noto Naskh Arabic', serif";
    ctx.fillStyle = '#9a8a70';
    ctx.textAlign = this.language === 'ar' ? 'right' : 'left';
    ctx.fillText(this.footer, this.x, PAGE_HEIGHT - MARGIN + 24);
    ctx.textAlign = 'center';
    ctx.fillText(this.number(this.pages.length + 1), PAGE_WIDTH / 2, PAGE_HEIGHT - MARGIN + 24);
    ctx.textAlign = this.language === 'ar' ? 'right' : 'left';
    const url = this.canvas.toDataURL('image/jpeg', JPEG_QUALITY);
    const comma = url.indexOf(',');
    this.pages.push({
      jpeg: base64ToBytes(url.slice(comma + 1)),
      pixelWidth: PAGE_WIDTH,
      pixelHeight: PAGE_HEIGHT,
    });
  }

  /** بيقفل آخر صفحة وبيرجّع كل الصفحات. */
  close(): PdfImagePage[] {
    this.finish();
    return this.pages;
  }
}

/**
 * بيرسم السجل ويرجّع PDF كـbase64 جاهز للكتابة كملف.
 * بيرجّع كمان عدد الصفحات عشان الشاشة تقول للمستخدم الملف فيه كام صفحة.
 */
export async function renderLogPdf(
  page: LogPage,
  options: { language: 'ar' | 'en'; footer: string; number: (value: number) => string },
): Promise<{ base64: string; pages: number }> {
  // لازم الخطوط تكون محمّلة قبل الرسم، وإلا canvas بيرسم بخط افتراضي.
  if (document.fonts?.ready) await document.fonts.ready;
  const fonts = fontsFor(options.language);
  const sheets = new Sheets(options.language, options.footer, options.number);
  const ctx = () => sheets.context;

  ctx().font = fonts.title;
  ctx().fillStyle = '#5c1a1b';
  ctx().fillText(page.title, sheets.x, sheets.cursor + 40);
  sheets.advance(64);

  ctx().font = fonts.small;
  ctx().fillStyle = '#7a6a55';
  for (const line of page.meta) {
    ctx().fillText(line, sheets.x, sheets.cursor + 20);
    sheets.advance(32);
  }
  sheets.advance(12);

  for (const block of page.blocks) {
    sheets.ensure(120);
    // عنوان الشهر بخط دهبي رفيع تحته.
    ctx().font = fonts.heading;
    ctx().fillStyle = '#5c1a1b';
    ctx().fillText(block.month, sheets.x, sheets.cursor + 28);
    sheets.advance(40);
    ctx().strokeStyle = '#c9a961';
    ctx().lineWidth = 2;
    ctx().beginPath();
    ctx().moveTo(MARGIN, sheets.cursor);
    ctx().lineTo(PAGE_WIDTH - MARGIN, sheets.cursor);
    ctx().stroke();
    sheets.advance(26);

    for (const day of block.days) {
      sheets.ensure(44);
      ctx().font = fonts.body;
      ctx().fillStyle = '#2b2b2b';
      ctx().fillText(day.date, sheets.x, sheets.cursor + 24);
      if (day.mark) {
        ctx().font = fonts.small;
        ctx().fillStyle = '#7a6a55';
        ctx().textAlign = options.language === 'ar' ? 'left' : 'right';
        ctx().fillText(day.mark, options.language === 'ar' ? MARGIN : PAGE_WIDTH - MARGIN, sheets.cursor + 24);
        ctx().textAlign = options.language === 'ar' ? 'right' : 'left';
      }
      sheets.advance(42);
    }
    sheets.advance(18);
  }

  const pdf = imagesToPdf(sheets.close());
  return { base64: bytesToBase64(pdf), pages: sheets.pages.length };
}
