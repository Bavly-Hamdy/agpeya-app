/**
 * الحفظ: كل سطر علّمته في القارئ تقدر تحفظه، والتطبيق بيراجعك عليه على
 * فترات متباعدة (١، ٣، ٧، ١٦، ٣٥ يوم). كل حاجة محفوظة على الجهاز.
 */
export const MEMORIZE_KEY = 'agpeya.memorize.v1';

/** فترات المراجعة بالأيام. آخر فترة بتفضل تتكرر. */
export const REVIEW_DAYS = [1, 3, 7, 16, 35];

/** أقصى عدد أسطر بتتحفظ في نفس الوقت. */
export const MEMORIZE_LIMIT = 40;

export type MemorizeItem = {
  /** رقم المرحلة: ٠ = أول مرة، وكل مراجعة ناجحة بتزوّد واحد. */
  step: number;
  /** تاريخ المراجعة الجاية (YYYY-MM-DD). */
  due: string;
  /** تاريخ الإضافة. */
  addedAt: string;
};

export type MemorizeState = Record<string, MemorizeItem>;

export const EMPTY_MEMORIZE: MemorizeState = {};

/** تاريخ ISO من غير ساعة، عشان المقارنة تبقى يوم بيوم في توقيت المستخدم. */
export function isoDay(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** بيضيف أيام على تاريخ ISO ويرجّع ISO، من غير ما يتأثر بالتوقيت الصيفي. */
export function addDays(day: string, days: number): string {
  const [year, month, date] = day.split('-').map(Number);
  const base = new Date(year, (month ?? 1) - 1, date ?? 1);
  base.setDate(base.getDate() + days);
  return isoDay(base);
}

/** المسافة بالأيام بين تاريخين ISO. */
export function daysBetween(from: string, to: string): number {
  const [y1, m1, d1] = from.split('-').map(Number);
  const [y2, m2, d2] = to.split('-').map(Number);
  const a = new Date(y1, (m1 ?? 1) - 1, d1 ?? 1).getTime();
  const b = new Date(y2, (m2 ?? 1) - 1, d2 ?? 1).getTime();
  return Math.round((b - a) / 86400000);
}

/** قراءة آمنة من التخزين: أي حاجة غلط بتترمي. */
export function parseMemorize(raw: string | null): MemorizeState {
  if (!raw) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
  const out: MemorizeState = {};
  for (const [key, value] of Object.entries(parsed as Record<string, unknown>)) {
    if (!value || typeof value !== 'object') continue;
    const item = value as Partial<MemorizeItem>;
    if (typeof item.due !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.due)) continue;
    const step = typeof item.step === 'number' && item.step >= 0 ? Math.floor(item.step) : 0;
    const addedAt = typeof item.addedAt === 'string' ? item.addedAt : item.due;
    out[key] = { step, due: item.due, addedAt };
  }
  return out;
}

/** بيضيف سطر للحفظ، أول مراجعة بعد يوم. */
export function addToMemorize(state: MemorizeState, id: string, today: string): MemorizeState {
  if (state[id]) return state;
  if (Object.keys(state).length >= MEMORIZE_LIMIT) return state;
  return { ...state, [id]: { step: 0, due: addDays(today, REVIEW_DAYS[0]), addedAt: today } };
}

export function removeFromMemorize(state: MemorizeState, id: string): MemorizeState {
  if (!state[id]) return state;
  const next = { ...state };
  delete next[id];
  return next;
}

/**
 * نتيجة المراجعة: لو افتكرها، المرحلة بتزيد والفترة اللي بعدها بتطول.
 * لو مش فاكر، بيرجع لأول فترة ويبدأ تاني.
 */
export function reviewMemorize(
  state: MemorizeState,
  id: string,
  today: string,
  remembered: boolean,
): MemorizeState {
  const item = state[id];
  if (!item) return state;
  const step = remembered ? Math.min(item.step + 1, REVIEW_DAYS.length - 1) : 0;
  return { ...state, [id]: { ...item, step, due: addDays(today, REVIEW_DAYS[step]) } };
}

/** الأسطر المستحقة النهاردة أو اللي فاتت. */
export function dueToday(state: MemorizeState, today: string): string[] {
  return Object.entries(state)
    .filter(([, item]) => daysBetween(item.due, today) >= 0)
    .sort((a, b) => a[1].due.localeCompare(b[1].due))
    .map(([id]) => id);
}

/** كام سطر مستحق النهاردة. */
export function dueCount(state: MemorizeState, today: string): number {
  return dueToday(state, today).length;
}

/**
 * إخفاء كلمات حسب المرحلة: كل ما المرحلة تعلى، الكلمات المخفية بتكتر.
 * المرحلة ٠: كل تالت كلمة، ١: كل تانية، ٢: كله ما عدا أول كلمة، ٣+: كله.
 */
export function maskLevel(step: number): number {
  if (step <= 0) return 0;
  if (step === 1) return 1;
  if (step === 2) return 2;
  return 3;
}

export function maskQuote(quote: string, step: number): { text: string; hidden: boolean }[] {
  const level = maskLevel(step);
  const words = quote.split(/\s+/).filter(Boolean);
  return words.map((word, index) => {
    if (level === 0) return { text: word, hidden: index % 3 === 2 };
    if (level === 1) return { text: word, hidden: index % 2 === 1 };
    if (level === 2) return { text: word, hidden: index > 0 };
    return { text: word, hidden: true };
  });
}
