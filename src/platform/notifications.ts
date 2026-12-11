import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

/** معرّفات ثابتة لتنبيهات الخطة، عشان الإلغاء يمسك اللي اتظبط قبل كده. */
const ID_BASE = 4100;
const MAX_SLOTS = 7;

export type ReminderStatus = 'scheduled' | 'cancelled' | 'denied' | 'unsupported' | 'error';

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

    await LocalNotifications.schedule({
      notifications: options.weekdays.slice(0, MAX_SLOTS).map((weekday, index) => ({
        id: ID_BASE + index,
        title: options.title,
        body: options.body,
        schedule: {
          // Capacitor بيعدّ الأيام من ١ = الأحد.
          on: { weekday: weekday + 1, hour, minute },
          repeats: true,
          allowWhileIdle: true,
        },
      })),
    });
    return 'scheduled';
  } catch {
    return 'error';
  }
}
