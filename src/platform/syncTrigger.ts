/**
 * مزامنة تلقائية عند تغيير البيانات.
 *
 * قبل كده المزامنة كانت بتشتغل في مكانين بس: عند فتح التطبيق، وأول ما تفتح
 * شاشة الإعدادات. يعني جهاز يشتغل عليه يوم كامل ومفيش ولا دورة مزامنة واحدة.
 * هنا بنسمع لتعديلات المخازن (من `writeLocal`) ونشغّل دورة واحدة بعد شوية.
 */
import { FIREBASE_CONFIG, isSyncConfigured } from '../core/sync/config';
import type { FirebaseConfig } from '../core/sync/config';
import { subscribeLocalWrites } from '../core/sync/changeSignal';
import { flushSyncedStores, reloadSyncedStores } from '../core/sync/reload';
import { runSync, syncState } from '../core/sync/service';
import { SYNC_DEBOUNCE_MS, createSyncTrigger } from '../core/sync/trigger';
import type { SyncTrigger } from '../core/sync/trigger';
import { deviceStorage, syncFetcher, syncSession, validToken } from './sync';

/**
 * التطبيق خلّص تحميل مخازنه؟
 *
 * المزامنة مش بتشتغل قبل كده: أول تحميل بيكتب قيم المخازن، ولو حسبناها
 * «تعديل من المستخدم» كنا هنعمل دورة مزامنة عند كل فتح للتطبيق من غير أي
 * سبب.
 */
let hydrated = false;
let installed: SyncTrigger | null = null;

export function markAppHydrated(): void {
  hydrated = true;
}

export function isAppHydrated(): boolean {
  return hydrated;
}

/** بيرجّع دالة بتشيل المستمع. النداء التاني وهو مركّب مش بيعمل حاجة. */
export function installSyncTrigger(config: FirebaseConfig | null = FIREBASE_CONFIG): () => void {
  if (installed) return () => {};
  const target = config;
  if (!target || !isSyncConfigured(target)) return () => {};

  const trigger = createSyncTrigger(
    {
      canRun: () => {
        if (!hydrated) return false;
        const session = syncSession(target);
        const state = syncState(deviceStorage, session.signedIn, target);
        return state.available && state.enabled && state.signedIn;
      },
      run: async () => {
        const session = syncSession(target);
        const token = (await validToken(target)) ?? session.token;
        if (!token || !session.uid) return { applied: 0 };
        // أي تعديل لسه في الذاكرة بيتكتب قبل الدورة، عشان الدورة تقرا آخر حالة.
        await flushSyncedStores();
        const outcome = await runSync({
          config: target,
          uid: session.uid,
          token,
          storage: deviceStorage,
          fetcher: syncFetcher,
          now: Date.now(),
        });
        return { applied: outcome.status === 'done' ? outcome.result.applied : 0 };
      },
      setTimer: (callback, ms) => setTimeout(callback, ms),
      clearTimer: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
      onApplied: () => {
        // اللي نزل من السيرفر لازم يبان في الشاشة من غير ما يقفل التطبيق.
        void reloadSyncedStores();
      },
    },
    SYNC_DEBOUNCE_MS,
  );

  installed = trigger;
  const unsubscribe = subscribeLocalWrites(() => trigger.notify());
  return () => {
    unsubscribe();
    trigger.stop();
    installed = null;
  };
}
