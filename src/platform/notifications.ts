import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { HourReminderEntry } from '../core/settings/hourReminders';

/** معرّفات ثابتة لتنبيهات الخطة، عشان الإلغاء يمسك اللي اتظبط قبل كده. */
const ID_BASE = 4100;
const MAX_SLOTS = 7;

/** آية اليوم ليها نطاق معرّفات منفصل، عشان الخطة وآية اليوم ما يلغوش بعض. */
const VERSE_ID_BASE = 5100;
const VERSE_DAYS = 7;

/** معرّفات تذكير مواعيد الساعة، نطاق لوحده بعيد عن الخطة وآية اليوم. */
const HOUR_ID_BASE = 6100;
const HOUR_SLOTS = 220;

export type ReminderStatus = 'scheduled' | 'inexact' | 'cancelled' | 'denied' | 'unsupported' | 'error';

export function remindersSupported(): boolean {
  return Capacitor.isNativePlatform();
}

/**
 * إذن الإشعارات بيتطلب في اللحظة اللي المستخدم بيختار فيها وقت التنبيه،
 * مش أول ما التطبيق يفتح.
 */
async function ensurePermission(): Promise<boolean> {
  const current = await LocalNotifications.checkPermissions();
  if (current.display === 'granted') return true;
  if (current.display === 'denied') return false;
  const asked = await LocalNotifications.requestPermissions();
  return asked.display === 'granted';
}

async function cancelAll(): Promise<void> {
  await LocalNotifications.cancel({
    notifications: Array.from({ length: MAX_SLOTS }, (_, index) => ({ id: ID_BASE + index })),
  });
}

/**
 * بيزامن تنبيهات الخطة: بيلغي القديم، ولو فيه وقت مختار بيطلب الإذن ويظبط
 * تنبيه أسبوعي متكرر لكل يوم من أيام الخطة.
 */
export async function syncPlanReminder(options: {
  time: string | null;
  weekdays: number[];
  title: string;
  body: string;
}): Promise<ReminderStatus> {
  if (!remindersSupported()) return 'unsupported';
  try {
    await cancelAll();
    if (!options.time || !options.weekdays.length) return 'cancelled';

    const granted = await ensurePermission();
    if (!granted) return 'denied';

    const [hour, minute] = options.time.split(':').map(Number);
    if (!Number.isFinite(hour) || !Number.isFinite(minute)) return 'error';

    const result = await LocalNotifications.schedule({
      notifications: options.weekdays.slice(0, MAX_SLOTS).map((weekday, index) => ({
        id: ID_BASE + index,
        title: options.title,
        body: options.body,
        schedule: {
          // Capacitor بيعدّ الأيام من ١ = الأحد.
          on: { weekday: weekday + 1, hour, minute },
          repeats: true,
          allowWhileIdle: true,
          // بنطلب توقيت مضبوط؛ لو أندرويد رفض الإذن، البلجن بيجدول غير مضبوط وبيرجّع تحذير.
          isExactNotification: true,
        },
      })),
    });
    return result.warning ? 'inexact' : 'scheduled';
  } catch {
    return 'error';
  }
}

export interface DailyVerseNotification {
  /** التاريخ الميلادي yyyy-mm-dd. */
  dateISO: string;
  /** نص الآية نفسها، هو اللي بيتعرض في الإشعار. */
  body: string;
  /** المسار اللي بيتفتح لما المستخدم يدوس على الإشعار. */
  hash: string;
}

/** بيحوّل تاريخ + وقت HH:MM لموعد محلي. */
function atLocal(dateISO: string, time: string): Date | null {
  const [year, month, day] = dateISO.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  if (!year || !month || !day || !Number.isFinite(hour) || !Number.isFinite(minute)) return null;
  return new Date(year, month - 1, day, hour, minute, 0, 0);
}

/**
 * بيظبط إشعار «آية اليوم» لعدد محدود من الأيام الجاية، كل يوم بنص آيته.
 *
 * Capacitor مابيعرفش يحسب آية الغد في الخلفية، فالإشعارات بتتجدول مقدَّمًا
 * (٧ أيام) وبتتظبط تاني كل ما التطبيق يتفتح. لو التطبيق ما اتفتحش ٧ أيام،
 * الإشعارات بتخلص — وده مكتوب على الشاشة، مش مخفي.
 */
export async function syncDailyVerse(options: {
  time: string | null;
  title: string;
  entries: DailyVerseNotification[];
}): Promise<ReminderStatus> {
  if (!remindersSupported()) return 'unsupported';
  try {
    await LocalNotifications.cancel({
      notifications: Array.from({ length: VERSE_DAYS }, (_, index) => ({ id: VERSE_ID_BASE + index })),
    });
    if (!options.time || options.entries.length === 0) return 'cancelled';

    const granted = await ensurePermission();
    if (!granted) return 'denied';

    const now = Date.now();
    const notifications = options.entries
      .slice(0, VERSE_DAYS)
      .flatMap((entry, index) => {
        const at = atLocal(entry.dateISO, options.time as string);
        if (!at || at.getTime() <= now) return [];
        return [
          {
            id: VERSE_ID_BASE + index,
            title: options.title,
            body: entry.body,
            schedule: { at, allowWhileIdle: true, isExactNotification: true },
            extra: { hash: entry.hash },
          },
        ];
      });

    if (notifications.length === 0) return 'cancelled';
    const result = await LocalNotifications.schedule({ notifications });
    return result.warning ? 'inexact' : 'scheduled';
  } catch {
    return 'error';
  }
}

export type { HourReminderEntry };

/**
 * بيزامن تذكير مواعيد الساعة: بيلغي اللي متجدول قبل كده، وبعدين بيجدول
 * الأيام الجاية كلها مرة واحدة. أندرويد هو اللي بيولّع التنبيه في وقته حتى
 * لو التطبيق مقفول أو الجهاز اتعمله restart، لأن البلجن بيحفظ المواعيد
 * وبيرجّعها بعد التشغيل.
 */
export async function syncHourReminders(options: {
  enabled: boolean;
  entries: HourReminderEntry[];
}): Promise<ReminderStatus> {
  if (!remindersSupported()) return 'unsupported';
  try {
    await LocalNotifications.cancel({
      notifications: Array.from({ length: HOUR_SLOTS }, (_, index) => ({ id: HOUR_ID_BASE + index })),
    });
    if (!options.enabled || options.entries.length === 0) return 'cancelled';

    const granted = await ensurePermission();
    if (!granted) return 'denied';

    const now = Date.now();
    const notifications = options.entries.slice(0, HOUR_SLOTS).flatMap((entry, index) => {
      const at = new Date(entry.atISO);
      if (Number.isNaN(at.getTime()) || at.getTime() <= now) return [];
      return [
        {
          id: HOUR_ID_BASE + index,
          title: entry.title,
          body: entry.body,
          schedule: { at, allowWhileIdle: true, isExactNotification: true },
          extra: { hash: `#/hour/${entry.hourId}` },
        },
      ];
    });

    if (notifications.length === 0) return 'cancelled';
    const result = await LocalNotifications.schedule({ notifications });
    return result.warning ? 'inexact' : 'scheduled';
  } catch {
    return 'error';
  }
}


/**
 * بيطلب إذن الإشعارات تاني، وبعدين بيبلّغ الـhooks إنها تعيد الجدولة.
 * المستخدم بيستخدمها لما يرفض الإذن الأول ويرجع يفعّله من إعدادات الجهاز.
 */
/** معرّف تنبيه التجربة — بعيد عن نطاقات الخطة وآية اليوم وتذكير الساعات. */
const TEST_ID = 7100;

/**
 * إشعار تجربة: بيتبعت بعد ٣ ثواني، عشان المستخدم يشوف الشكل ويتأكد إن
 * الإشعارات واصلة على جهازه. بيطلب الإذن في اللحظة دي بس، لأن المستخدم هو
 * اللي داس الزرار.
 */
export async function sendTestNotification(options: {
  title: string;
  body: string;
}): Promise<ReminderStatus> {
  if (!remindersSupported()) return 'unsupported';
  try {
    const granted = await ensurePermission();
    if (!granted) return 'denied';
    await LocalNotifications.cancel({ notifications: [{ id: TEST_ID }] });
    await LocalNotifications.schedule({
      notifications: [
        {
          id: TEST_ID,
          title: options.title,
          body: options.body,
          schedule: { at: new Date(Date.now() + 3000) },
        },
      ],
    });
    return 'scheduled';
  } catch {
    return 'error';
  }
}

export async function requestRemindersPermission(): Promise<boolean> {
  if (!remindersSupported()) return false;
  try {
    const asked = await LocalNotifications.requestPermissions();
    const granted = asked.display === 'granted';
    if (granted && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('agpeya:reminders-resync'));
    }
    return granted;
  } catch {
    return false;
  }
}
