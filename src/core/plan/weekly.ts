import { addDays, isoDate } from './plan';
import type { PlanState } from './plan';

export interface WeekDaySummary {
  date: string;
  /** 0 = الأحد زي getDay() */
  weekday: number;
  done: boolean;
  sections: number;
}

export interface WeekReadingSummary {
  /** عدد الأيام اللي فيها قراءة فعليّة في آخر ٧ أيام */
  days: number;
  /** مجموع الأقسام اللي اتقريت */
  sections: number;
  perDay: WeekDaySummary[];
}

/**
 * ملخص آخر ٧ أيام من سجل الخطة نفسه (مش من الخطة المرسومة):
 * اليوم بيتحسب لو فيه جلسة اتقفلت فعلاً. الأيام السبعة بترتيب من الأقدم للنهاردة.
 */
export interface ReadingEventLike {
  at: string;
  hourId: string;
  sectionIndex: number;
}

export function summarizeWeek(
  state: PlanState,
  today: Date,
  events: ReadingEventLike[] = [],
): WeekReadingSummary {
  const perDay: WeekDaySummary[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = addDays(today, -offset);
    const key = isoDate(date);
    let sections = 0;
    let done = false;
    for (const entry of state.log) {
      if (entry.date === key && entry.done) {
        done = true;
        sections += entry.sections;
      }
    }
    // جلسة اتقفلت ومحصلش لها تسجيل في السجل بعد (حالة نادرة)
    for (const entry of state.week) {
      if (entry.date === key && entry.done) {
        done = true;
        sections += entry.sectionIndexes.length;
        break;
      }
    }
    // قراءة حقيقية من القارئ نفسه: بتتحسب حتى لو مفيش خطة، والأقسام المكرّرة
    // في نفس اليوم بتتحسب مرة واحدة.
    const readToday = new Set<string>();
    for (const event of events) {
      if (typeof event.at !== 'string' || event.at.slice(0, 10) !== key) continue;
      readToday.add(`${event.hourId}:${event.sectionIndex}`);
    }
    if (readToday.size > 0) {
      done = true;
      sections += readToday.size;
    }
    perDay.push({ date: key, weekday: date.getDay(), done, sections });
  }
  return {
    days: perDay.filter((day) => day.done).length,
    sections: perDay.reduce((sum, day) => sum + day.sections, 0),
    perDay,
  };
}
