import { clockMinutes } from '../agpeya/clock';
import type { HourSummary } from '../agpeya';
import type { LanguageCode } from '../agpeya/schema';

/** إشعار واحد جاهز للجدولة عند النظام. */
export interface HourReminderEntry {
  /** موعد الإشعار بعد خصم التقديم، بصيغة ISO. */
  atISO: string;
  /** الساعة اللي الإشعار بيفتحها لما المستخدم يدوس عليه. */
  hourId: string;
  title: string;
  body: string;
}

/**
 * بيبني مواعيد التذكير للأيام الجاية من مواعيد الساعات المكتوبة في الفهرس.
 * الساعة اللي مالهاش وقت (ستار الظلمة) مش بتتذكر، والمقفولة بتتخطى.
 * التقديم ممكن يرجّع الموعد لليوم اللي فات، وده مقصود: «قبل ١٠ دقايق» من
 * نصف الليل معناها ١١:٥٠ بالليل.
 */
export function buildHourReminderEntries(options: {
  hours: readonly HourSummary[];
  offsetMinutes: number;
  muted: readonly string[];
  language: LanguageCode;
  title: string;
  days: number;
  now?: Date;
}): HourReminderEntry[] {
  const now = (options.now ?? new Date()).getTime();
  const entries: HourReminderEntry[] = [];

  for (let dayOffset = 0; dayOffset < options.days; dayOffset += 1) {
    for (const hour of options.hours) {
      if (options.muted.includes(hour.id)) continue;
      const minutes = clockMinutes(hour.time);
      if (minutes === null) continue;

      const at = new Date();
      at.setDate(at.getDate() + dayOffset);
      at.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
      at.setMinutes(at.getMinutes() - options.offsetMinutes);
      if (at.getTime() <= now) continue;

      // نص الوقت في الفهرس بيبدأ برقم الساعة («الساعة التاسعة · ٣ عصرًا»)،
      // فبناخذ الجزء الأخير بس عشان الإشعار ما يكرّرش اسم الساعة.
      const timeText = hour.time[options.language] ?? hour.time.ar ?? '';
      const timeOnly = timeText.split('·').pop()?.trim() || timeText;
      entries.push({
        atISO: at.toISOString(),
        hourId: hour.id,
        title: options.title,
        body: `${hour.name[options.language] ?? hour.name.ar ?? ''} · ${timeOnly}`,
      });
    }
  }

  entries.sort((a, b) => a.atISO.localeCompare(b.atISO));
  return entries;
}
