/**
 * كارت يوم واحد كصورة: التاريخ وحالته (صوم / فطار) في لوحة بنفس هوية التطبيق.
 *
 * كل حاجة بتترسم بالكانفس على الجهاز: مفيش رفع، مفيش مكتبة جديدة، ومفيش أي
 * اتصال بالشبكة. الألوان هي نفس ألوان كروت مشاركة الآيات (عنّابي + ذهب + عاج)
 * عشان الصورة تتحس إنها من نفس التطبيق.
 *
 * العربي بيتشكّل بمحرك المتصفح نفسه، والتاريخ والأرقام بيوصلوا هنا جاهزين
 * باللغة (عربي-هندي في الواجهة العربية) فمفيش تحويل جوّه الرسم.
 */
import type { LanguageCode } from '../core/agpeya/schema';

export interface DayCardInput {
  /** التاريخ جاهز ومشكّل بلغة الواجهة، زي «١٣ ديسمبر ٢٠٢٦». */
  date: string;
  /** اسم اليوم، زي «الأحد». */
  weekday: string;
  /** عنوان الحالة: «يوم صوم» أو «يوم فطار». */
  title: string;
  /** سطر صغير تحت العنوان: اسم الصوم أو سبب الفطار. */
  detail: string;
  /** صاحب التطبيق سجّل اليوم ده في سجله؟ */
  logged: boolean;
  loggedLabel: string;
  header: string;
  appName: string;
  language: LanguageCode;
}

const W = 1080;
const H = 1350;

/* لوحة الهوية: نفس ألوان كروت المشاركة. */
const OXBLOOD = '#5b1622';
const OXBLOOD_DEEP = '#4d121c';
const GOLD = '#d9c08a';
const GOLD_BRIGHT = '#e8cf98';
const GOLD_DIM = 'rgba(217, 192, 138, 0.5)';
const IVORY_TEXT = '#f8eed8';

const FRAME_OUT = 34;
const FRAME_IN = 58;

type Ctx = CanvasRenderingContext2D;

/** أكبر حجم خط بيدخل في العرض المتاح، من غير ما النص يتقص. */
function fitSize(
  ctx: Ctx,
  text: string,
  family: (size: number) => string,
  largest: number,
  smallest: number,
  maxWidth: number,
): number {
  for (let size = largest; size >= smallest; size -= 2) {
    ctx.font = family(size);
    if (ctx.measureText(text).width <= maxWidth) return size;
  }
  return smallest;
}

/** صليب بنفس هندسة أيقونة التطبيق: ذراعان، دائرة قلب، ونقطة في كل طرف. */
function drawCross(ctx: Ctx, cx: number, cy: number, size: number, color: string, lineWidth: number): void {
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
  ctx.arc(cx, cy, size * 0.11, 0, Math.PI * 2);
  ctx.stroke();
  const ends: Array<[number, number]> = [
    [0, -arm],
    [0, arm],
    [-arm, 0],
    [arm, 0],
  ];
  for (const [dx, dy] of ends) {
    ctx.beginPath();
    ctx.arc(cx + dx, cy + dy, dot, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** فاصل ذهبي رفيع بمعيّن في نصّه. */
function drawDivider(ctx: Ctx, cy: number, half: number): void {
  ctx.save();
  ctx.strokeStyle = GOLD_DIM;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - half, cy);
  ctx.lineTo(W / 2 - 18, cy);
  ctx.moveTo(W / 2 + 18, cy);
  ctx.lineTo(W / 2 + half, cy);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.beginPath();
  ctx.moveTo(W / 2, cy - 9);
  ctx.lineTo(W / 2 + 9, cy);
  ctx.lineTo(W / 2, cy + 9);
  ctx.lineTo(W / 2 - 9, cy);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export async function renderDayCard(input: DayCardInput): Promise<Blob> {
  const arabic = input.language === 'ar';
  const ui = (size: number) => `${size}px "IBM Plex Sans Arabic"`;
  const display = (size: number) => `${size}px "Aref Ruqaa", "Amiri"`;

  // الخطوط بتتستنى قبل أول قياس، وإلا القياس بيحصل بخط بديل والمقاس يطلع غلط.
  if (typeof document !== 'undefined' && document.fonts) {
    const specs = [ui(30), ui(34), ui(38), display(56), `600 86px "IBM Plex Sans Arabic"`, `700 74px "IBM Plex Sans Arabic"`];
    await Promise.all(
      specs.map((spec) =>
        document.fonts.load(spec, `${input.date} ${input.weekday} ${input.title}`).catch(() => undefined),
      ),
    );
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas-2d-unavailable');

  // الأرضية والإطار
  ctx.fillStyle = OXBLOOD;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = OXBLOOD_DEEP;
  ctx.fillRect(FRAME_IN, FRAME_IN, W - FRAME_IN * 2, H - FRAME_IN * 2);
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.strokeRect(FRAME_OUT, FRAME_OUT, W - FRAME_OUT * 2, H - FRAME_OUT * 2);
  ctx.strokeStyle = GOLD_DIM;
  ctx.lineWidth = 1.4;
  ctx.strokeRect(FRAME_IN, FRAME_IN, W - FRAME_IN * 2, H - FRAME_IN * 2);

  ctx.direction = arabic ? 'rtl' : 'ltr';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const centre = W / 2;

  drawCross(ctx, centre, 250, 104, GOLD, 3.2);

  // الترويسة
  ctx.fillStyle = GOLD;
  ctx.font = ui(31);
  const spacing = ctx as Ctx & { letterSpacing?: string };
  if ('letterSpacing' in ctx) spacing.letterSpacing = arabic ? '0px' : '2px';
  ctx.fillText(input.header, centre, 388);
  if ('letterSpacing' in ctx) spacing.letterSpacing = '0px';

  // اسم اليوم
  ctx.fillStyle = GOLD_BRIGHT;
  ctx.font = display(fitSize(ctx, input.weekday, display, 58, 40, W - 320));
  ctx.fillText(input.weekday, centre, 486);

  // التاريخ بحجم كبير، بخط واجهة واضح: أرقام العربي-هندي في الخط الزخرفي
  // بتتشابه (٤ و٣)، والتاريخ هو أهم حاجة في الكارت فلازم يتقرا من نظرة.
  const dateFamily = (size: number) => `600 ${size}px "IBM Plex Sans Arabic"`;
  const dateSize = fitSize(ctx, input.date, dateFamily, 86, 50, W - 300);
  ctx.font = dateFamily(dateSize);
  ctx.fillStyle = GOLD_BRIGHT;
  ctx.fillText(input.date, centre, 620);

  drawDivider(ctx, 716, 190);

  // الحالة: «يوم صوم» / «يوم فطار» — بخط واجهة تقيل عشان تتقرا من نظرة،
  // والخط الزخرفي محجوز لاسم اليوم فوق.
  const titleFamily = (size: number) => `700 ${size}px "IBM Plex Sans Arabic"`;
  const titleSize = fitSize(ctx, input.title, titleFamily, 74, 48, W - 300);
  ctx.font = titleFamily(titleSize);
  ctx.fillStyle = IVORY_TEXT;
  ctx.fillText(input.title, centre, 836);

  // السطر اللي تحته: اسم الصوم أو سبب الفطار
  const detailSize = fitSize(ctx, input.detail, ui, 40, 26, W - 320);
  ctx.font = ui(detailSize);
  ctx.fillStyle = GOLD;
  ctx.fillText(input.detail, centre, 916);

  // ختم «مسجّل في سجلك»
  if (input.logged) {
    ctx.font = ui(34);
    const textWidth = ctx.measureText(input.loggedLabel).width;
    const pillW = Math.round(textWidth + 88);
    const pillH = 74;
    const pillY = 990;
    ctx.save();
    ctx.beginPath();
    const r = pillH / 2;
    const x = centre - pillW / 2;
    ctx.moveTo(x + r, pillY);
    ctx.lineTo(x + pillW - r, pillY);
    ctx.arc(x + pillW - r, pillY + r, r, -Math.PI / 2, Math.PI / 2);
    ctx.lineTo(x + r, pillY + pillH);
    ctx.arc(x + r, pillY + r, r, Math.PI / 2, -Math.PI / 2);
    ctx.closePath();
    ctx.fillStyle = 'rgba(217, 192, 138, 0.14)';
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.fillStyle = GOLD_BRIGHT;
    ctx.fillText(input.loggedLabel, centre, pillY + pillH / 2 + 12);
    ctx.restore();
  }

  // القدم
  ctx.strokeStyle = GOLD_DIM;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(220, 1186);
  ctx.lineTo(W - 220, 1186);
  ctx.stroke();
  ctx.fillStyle = GOLD;
  ctx.font = ui(33);
  ctx.fillText(input.appName, centre, 1252);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('image-encode-failed'));
    }, 'image/png');
  });
}
