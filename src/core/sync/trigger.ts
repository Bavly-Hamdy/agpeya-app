/**
 * مؤقّت المزامنة: بيجمّع التعديلات اللي بتحصل ورا بعض ويشغّل دورة واحدة.
 *
 * ليه: المزامنة كانت بتشتغل في مكانين بس — مرة عند فتح التطبيق ومرة أول ما
 * تفتح شاشة الإعدادات. يعني يوم كامل استخدام من غير ما حاجة تترفع. الحل مش إن
 * كل تعديل يعمل دورة (ده هيعمل طلب شبكة لكل لمسة)، بل مؤقّت واحد بيستنى شوية
 * بعد آخر تعديل ويشغّل دورة واحدة.
 *
 * الملف ده صافي: المؤقتات والحالة بتيجي كمعاملات، فالاختبارات بتشتغل بمؤقت
 * وهمي وبتشوف بالظبط إمتى اشتغلت الدورة.
 */

export interface SyncTriggerDeps {
  /** كل شروط التشغيل متحققة دلوقتي؟ (الميزة متاحة، مفتوحة، مسجّل دخول، التطبيق جاهز) */
  canRun(): boolean;
  /** دورة مزامنة واحدة. بترجّع عدد المفاتيح اللي اتغيّرت على الجهاز. */
  run(): Promise<{ applied: number }>;
  setTimer(callback: () => void, ms: number): unknown;
  clearTimer(handle: unknown): void;
  /** بيتنادى بعد دورة نزّلت تغييرات من السيرفر — عشان الشاشة تتحدّث. */
  onApplied?(applied: number): void;
}

export interface SyncTrigger {
  /** فيه تعديل محلي — استنى الـdebounce وبعدها شغّل. */
  notify(): void;
  /** وقّف المؤقّت (مش بيقطع دورة شغّالة). */
  stop(): void;
  isRunning(): boolean;
  isPending(): boolean;
}

/** ٤ ثواني: أطول من أي تعديل متتابع (كتابة ملاحظة، عدّاد) وأقصر من إن المستخدم يحس إن فيه حاجة معلّقة. */
export const SYNC_DEBOUNCE_MS = 4000;

export function createSyncTrigger(deps: SyncTriggerDeps, debounceMs: number = SYNC_DEBOUNCE_MS): SyncTrigger {
  let handle: unknown = null;
  let running = false;
  let again = false;
  let stopped = false;

  function clear(): void {
    if (handle !== null) {
      deps.clearTimer(handle);
      handle = null;
    }
  }

  function notify(): void {
    if (stopped) return;
    // دورة شغّالة: بنسجّل إن فيه حاجة جديدة، ونعمل دورة واحدة بعدها. مفيش
    // دورتين في نفس الوقت، ومفيش طابور بيكبر.
    if (running) {
      again = true;
      return;
    }
    clear();
    handle = deps.setTimer(() => {
      handle = null;
      start();
    }, debounceMs);
  }

  function start(): void {
    if (stopped || running) return;
    // الشروط بتتفحص في لحظة التشغيل مش في لحظة التعديل: ممكن يكون المستخدم
    // قفل المزامنة أو خرج من الحساب في الوقت ده.
    if (!deps.canRun()) return;
    running = true;
    void (async () => {
      try {
        const outcome = await deps.run();
        if (outcome.applied > 0) deps.onApplied?.(outcome.applied);
      } catch {
        // دورة فاشلة مش بتوقف اللي بعدها.
      } finally {
        running = false;
        if (again && !stopped) {
          again = false;
          notify();
        }
      }
    })();
  }

  return {
    notify,
    stop(): void {
      stopped = true;
      again = false;
      clear();
    },
    isRunning: (): boolean => running,
    isPending: (): boolean => handle !== null || again,
  };
}
