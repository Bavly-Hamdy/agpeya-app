/**
 * المزامنة في التطبيق: المفتاح اللي بيشغّلها، والحالة اللي بتتعرض في الإعدادات.
 *
 * المنطق كله هنا صافي (بياخد تخزين ووقت ومعاملات كمدخلات) عشان يتختبر من غير
 * متصفح ومن غير شبكة. اللي بيجيب توكن جوجل الحقيقي هي طبقة تانية لما مشروع
 * فايربيز يجهز.
 */
import type { FirebaseConfig } from './config';
import { isSyncConfigured } from './config';
import { syncOnce } from './sync';
import type { SyncResult } from './sync';
import { deleteRecord } from './firestore';
import type { FetchLike } from './firestore';
import { SYNC_KEYS } from './records';

/** مفتاح واحد بس بيقول هل المستخدم شغّل المزامنة بنفسه. */
export const SYNC_ENABLED_KEY = 'agpeya.sync.on.v1';

export interface SyncState {
  /** الميزة متاحة؟ (يعني مشروع فايربيز متظبط في البناء ده) */
  available: boolean;
  /** المستخدم شغّلها بنفسه؟ */
  enabled: boolean;
  /** مسجّل دخول؟ */
  signedIn: boolean;
}

export function syncState(
  storage: { getItem(key: string): string | null },
  signedIn: boolean,
  config: FirebaseConfig | null,
): SyncState {
  const available = isSyncConfigured(config);
  const raw = storage.getItem(SYNC_ENABLED_KEY);
  // المفتاح ما بيفتحش لو الميزة مش متاحة أصلًا في البناء ده.
  return { available, enabled: available && raw === 'on', signedIn: available && signedIn };
}

/** بيشغّل أو يقفل المزامنة. بيرجّع الحالة الجديدة. */
export function setSyncEnabled(
  storage: { getItem(key: string): string | null; setItem(key: string, value: string): void },
  enabled: boolean,
  config: FirebaseConfig | null,
): SyncState {
  if (!isSyncConfigured(config)) return syncState(storage, false, config);
  storage.setItem(SYNC_ENABLED_KEY, enabled ? 'on' : 'off');
  return syncState(storage, false, config);
}

export interface RunSyncDeps {
  config: FirebaseConfig | null;
  uid: string | null;
  token: string | null;
  storage: { getItem(key: string): string | null; setItem(key: string, value: string): void };
  fetcher: FetchLike;
  now: number;
}

export type RunSyncOutcome =
  | { status: 'off' }
  | { status: 'unavailable' }
  | { status: 'signed-out' }
  | { status: 'done'; result: SyncResult };

/**
 * بيشغّل دورة مزامنة لو كل الشروط متحققة: الميزة متاحة، المستخدم شغّلها،
 * ومسجّل دخول. غير كده بيرجّع سبب واضح بدل ما يعمل أي طلب شبكة.
 */
export async function runSync(deps: RunSyncDeps): Promise<RunSyncOutcome> {
  const state = syncState(deps.storage, !!deps.token, deps.config);
  if (!state.available) return { status: 'unavailable' };
  if (!state.enabled) return { status: 'off' };
  if (!state.signedIn || !deps.token || !deps.uid || !deps.config) return { status: 'signed-out' };

  const result = await syncOnce({
    config: deps.config,
    uid: deps.uid,
    token: deps.token,
    storage: deps.storage,
    fetcher: deps.fetcher,
    now: deps.now,
  });
  return { status: 'done', result };
}

export interface DeleteServerDeps {
  config: FirebaseConfig | null;
  uid: string | null;
  token: string | null;
  storage: { getItem(key: string): string | null };
  fetcher: FetchLike;
}

export type DeleteServerOutcome =
  | { status: 'unavailable'; deleted: 0; errors: 0 }
  | { status: 'signed-out'; deleted: 0; errors: 0 }
  | { status: 'done'; deleted: number; errors: number };

/**
 * بيمسح نسخة السيرفر بس. بيانات الجهاز ما بتتلمسش خالص — المستخدم ممكن
 * يمسح اللي مرفوع ويفضل شغال عادي، والمزامنة الجاية ترفع تاني.
 */
export async function deleteServerCopy(deps: DeleteServerDeps): Promise<DeleteServerOutcome> {
  const state = syncState(deps.storage, !!deps.token, deps.config);
  if (!state.available) return { status: 'unavailable', deleted: 0, errors: 0 };
  if (!state.signedIn || !deps.token || !deps.uid || !deps.config) {
    return { status: 'signed-out', deleted: 0, errors: 0 };
  }
  let deleted = 0;
  let errors = 0;
  for (const key of SYNC_KEYS) {
    try {
      await deleteRecord(deps.config, deps.uid, deps.token, key, deps.fetcher);
      deleted += 1;
    } catch {
      // مفتاح واحد فشل مش بيوقف الباقي.
      errors += 1;
    }
  }
  return { status: 'done', deleted, errors };
}
