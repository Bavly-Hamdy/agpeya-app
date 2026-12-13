import { isoDate } from './plan';
import type { ReadingEventLike } from './weekly';

export interface YearDay {
  /** تاريخ اليوم بصيغة YYYY-MM-DD بالتوقيت المحلي. */
  date: string;
  /** رقم اليوم في الشهر 1..31. */
  day: number;
  read: boolean;
}

export interface YearMonth {
  /** 0 = يناير. */
  month: number;
  days: YearDay[];
  daysRead: number;
}

export interface YearSummary {
  year: number;
  /** عدد الأيام اللي فيها قراءة في السنة. */
  daysRead: number;
  months: YearMonth[];
  /** أطول سلسلة أيام متتابعة فيها قراءة داخل السنة. */
  longestStreak: number;
  /** السلسلة الحالية: أيام متتابعة لحد النهاردة (أو لحد إمبارح لو النهاردة لسه ما اتقريش). */
  currentStreak: number;
  /** أقوى شهر (0-11) أو null لو مفيش قراءة خالص. */
  bestMonth: number | null;
}

interface LogEntryLike {
  date: string;
  done: boolean;
}

/**
 * يوم القراءة بيتحدد بالتوقيت المحلي بتاع القارئ، مش بتوقيت UTC المحفوظ في السجل.
 * من غير كده قراءة الساعة ١١ بالليل كانت بتتحسب على اليوم اللي قبله.
 */
function localDayKey(at: string): string | null {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return null;
  return isoDate(date);
}

function shiftDay(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/**
 * ملخص السنة من سجل القراءة الحقيقي (أحداث القارئ) مع سجل الخطة.
 * كل حساب هنا من بيانات محفوظة على الجهاز، مفيش أي حاجة بتتبعت لبرّه.
 */
export function summarizeYear(
  events: ReadingEventLike[],
  log: LogEntryLike[],
  today: Date,
): YearSummary {
  const year = today.getFullYear();
  const prefix = `${year}-`;
  const read = new Set<string>();

  for (const event of events) {
    if (!event || typeof event.at !== 'string') continue;
    const key = localDayKey(event.at);
    if (key && key.startsWith(prefix)) read.add(key);
  }
  for (const entry of log) {
    if (!entry || !entry.done || typeof entry.date !== 'string') continue;
    if (entry.date.startsWith(prefix)) read.add(entry.date.slice(0, 10));
  }

  const months: YearMonth[] = [];
  let longestStreak = 0;
  let run = 0;

  for (let month = 0; month < 12; month += 1) {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days: YearDay[] = [];
    let daysRead = 0;
    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = `${prefix}${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const isRead = read.has(date);
      if (isRead) {
        daysRead += 1;
        run += 1;
        if (run > longestStreak) longestStreak = run;
      } else {
        run = 0;
      }
      days.push({ date, day, read: isRead });
    }
    months.push({ month, days, daysRead });
  }

  // السلسلة الحالية: النهاردة لو اتقريت، وإلا بنبدأ من إمبارح عشان اليوم
  // ما يبقاش مكسور قبل ما يخلص.
  let cursor = read.has(isoDate(today)) ? today : shiftDay(today, -1);
  let currentStreak = 0;
  while (read.has(isoDate(cursor))) {
    currentStreak += 1;
    cursor = shiftDay(cursor, -1);
  }

  let bestMonth: number | null = null;
  for (const month of months) {
    if (month.daysRead === 0) continue;
    if (bestMonth === null || month.daysRead > months[bestMonth].daysRead) bestMonth = month.month;
  }

  return {
    year,
    daysRead: read.size,
    months,
    longestStreak,
    currentStreak,
    bestMonth,
  };
}
