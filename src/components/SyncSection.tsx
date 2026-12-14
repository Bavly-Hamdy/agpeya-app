/**
 * قسم المزامنة في الإعدادات.
 *
 * القسم ده **مش بيظهر خالص** طول ما مفيش مشروع فايربيز متظبط في البناء
 * (`FIREBASE_CONFIG` فاضي). ده مقصود: مفيش ميزة بتتعرض للناس قبل ما تكون
 * شغالة، ومفيش نص بيوعد بحاجة مش موجودة.
 */
import { useEffect, useRef, useState } from 'react';
import { Toggle } from './Toggle';
import { useT } from '../hooks/useT';
import { FIREBASE_CONFIG, isSyncConfigured } from '../core/sync/config';
import { deleteServerCopy, runSync, setSyncEnabled, syncState } from '../core/sync/service';
import type { FetchLike } from '../core/sync/firestore';
import { flushSyncedStores, reloadSyncedStores } from '../core/sync/reload';
import { syncFetcher, syncSession, validToken } from '../platform/sync';

/** تخزين متزامن بسيط فوق localStorage — نفس أسلوب المخازن التانية في التطبيق. */
const storage = {
  getItem(key: string): string | null {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key: string, value: string): void {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // التخزين مقفول — الحالة بتفضل في الذاكرة.
    }
  },
};

const mark = (value: boolean): string => (value ? '✓' : '✗');

/** تفكيك توكن فايربيز: وقت الانتهاء ومعرّف المستخدم — للتشخيص بس. */
function tokenInfo(token: string | null): { exp: string; uid: string } {
  if (!token) return { exp: 'none', uid: '—' };
  try {
    const part = token.split('.')[1] ?? '';
    const json = JSON.parse(atob(part.replace(/-/g, '+').replace(/_/g, '/'))) as Record<string, unknown>;
    const exp = typeof json.exp === 'number' ? json.exp * 1000 : 0;
    const left = Math.round((exp - Date.now()) / 60000);
    const uid = typeof json.user_id === 'string' ? json.user_id : typeof json.sub === 'string' ? json.sub : '—';
    return { exp: exp ? (left >= 0 ? `in ${left}m` : `expired ${-left}m`) : 'none', uid };
  } catch {
    return { exp: 'unreadable', uid: '—' };
  }
}

export function SyncSection() {
  const t = useT();
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  /** تشخيص مؤقت: بند «آخر خطوة» و«آخر خطأ» تحت القسم لحد ما السبب يتأكد. */
  const [diag, setDiag] = useState<{
    step: string;
    requests: number;
    error: string;
    /** سطر لكل مفتاح: L = سجلات محلية، R = سجلات على السيرفر. */
    detail: string[];
    /**
     * الدورة دي جت منين: تلقائية أول ما القسم يفتح، ولا من زرار «زامن دلوقتي».
     * من غير التمييز ده، اللي بياخد لقطة من الزرار اليدوي بيشوف «مفيش حاجة
     * جديدة» لأن الدورة التلقائية اللي قبله بشوية هي اللي رفعت البيانات.
     */
    origin: 'auto' | 'manual';
    keys: string;
    token: string;
    uid: string;
    refreshed: string;
    path: string;
  } | null>(null);

  if (!isSyncConfigured(FIREBASE_CONFIG)) return null;

  const session = syncSession(FIREBASE_CONFIG);
  const state = syncState(storage, session.signedIn, FIREBASE_CONFIG);
  void tick;

  const refresh = () => setTick((value) => value + 1);

  const toggle = (enabled: boolean) => {
    setSyncEnabled(storage, enabled, FIREBASE_CONFIG);
    setStatus(null);
    refresh();
  };

  const run = async (quiet = false) => {
    if (!quiet) {
      setBusy(true);
      setStatus(t('syncWorking'));
    }
    /*
     * الجلسة بتتقرا من التخزين في لحظة التشغيل، مش من آخر رسمة للشاشة: بعد
     * تسجيل الدخول القيم القديمة في الـclosure بتكون `null`، فالمزامنة كانت
     * ترجع «مش مسجّل» قبل أي طلب شبكة.
     */
    const live = syncSession(FIREBASE_CONFIG);
    const token = (await validToken(FIREBASE_CONFIG)) ?? live.token;
    // أي تعديل لسه في الذاكرة بيتكتب قبل الدورة، عشان المزامنة تقرا آخر حالة.
    await flushSyncedStores();
    let requests = 0;
    const counting: FetchLike = (url, init) => {
      requests += 1;
      return syncFetcher(url, init);
    };
    const outcome = await runSync({
      config: FIREBASE_CONFIG,
      uid: live.uid,
      token,
      storage,
      fetcher: counting,
      now: Date.now(),
    });
    setBusy(false);
    const info = tokenInfo(token);
    setDiag({
      step: outcome.status,
      requests,
      error: outcome.status === 'done' ? (outcome.result.errors[0] ?? '—') : '—',
      detail: outcome.status === 'done' ? outcome.result.detail : [],
      origin: quiet ? 'auto' : 'manual',
      keys: String(outcome.status === 'done' ? outcome.result.keys : 0),
      token: info.exp,
      uid: info.uid === '—' ? '—' : `${info.uid.slice(0, 8)}…`,
      refreshed: token && live.token && token !== live.token ? 'yes' : live.token ? 'no' : 'none',
      path: `users/${info.uid === '—' ? '<uid>' : info.uid}/data/<key>`,
    });
    refresh();
    if (outcome.status === 'done') {
      const { errors, keys, pushed, applied } = outcome.result;
      // اللي نزل من السيرفر لازم يبان في الشاشة من غير ما التطبيق يتقفل.
      if (applied > 0) await reloadSyncedStores();
      if (errors.length > 0) {
        // الرفض بيظهر بكوده بدل ما يتبلع، وبالنص الأصلي لو مفيش كود HTTP.
        const code = /HTTP (\d{3})/.exec(errors[0]);
        setStatus(
          code
            ? t('syncFailedCode', { n: String(errors.length), code: code[1] })
            : `${t('syncFailed', { n: String(errors.length) })} — ${errors[0]}`,
        );
      } else if (pushed === 0 && applied === 0) {
        setStatus(t('syncNothing'));
      } else {
        setStatus(
          `${t('syncDone')} · ${t('syncDoneDetail', {
            keys: String(keys),
            pushed: String(pushed),
            applied: String(applied),
          })}`,
        );
      }
      return;
    }
    setStatus(outcome.status === 'signed-out' ? t('syncNeedsSignIn') : t('syncDone'));
  };

  /**
   * مزامنة تلقائية: أول ما القسم يفتح وهو شغّال ومسجّل دخول، وأول ما الدخول
   * ينجح. من غير كده اللي بيسجّل الدخول ويمشي مفيش حاجة بتترفع، وده اللي حصل
   * فعلًا: الحساب اتعمل ومفيش ولا مستند على السيرفر.
   */
  const autoRan = useRef(false);
  useEffect(() => {
    if (autoRan.current) return;
    if (!state.enabled || !state.signedIn || busy) return;
    autoRan.current = true;
    void run(true);
  }, [state.enabled, state.signedIn]);

  const removeServerCopy = async () => {
    setConfirmingDelete(false);
    setBusy(true);
    const live = syncSession(FIREBASE_CONFIG);
    const outcome = await deleteServerCopy({
      config: FIREBASE_CONFIG,
      uid: live.uid,
      token: (await validToken(FIREBASE_CONFIG)) ?? live.token,
      storage,
      fetcher: syncFetcher,
    });
    setBusy(false);
    if (outcome.status === 'done') setStatus(outcome.errors > 0 ? t('syncFailed', { n: String(outcome.errors) }) : t('syncDeleteDone'));
    else if (outcome.status === 'signed-out') setStatus(t('syncNeedsSignIn'));
    refresh();
  };

  const diagText = diag
    ? `config ${mark(isSyncConfigured(FIREBASE_CONFIG))} · toggle ${mark(state.enabled)} · signed ${mark(
        state.signedIn,
      )} · token ${mark(!!session.token)} (${diag.token}, refreshed ${diag.refreshed}) · uid ${diag.uid} · step ${
        diag.step
      } · run ${diag.origin} · req ${diag.requests} · synced ${diag.keys}${diag.error !== '—' ? ` · err ${diag.error}` : ''}\n${diag.detail.join(
        '\n',
      )}\npath ${diag.path}`
    : '';

  return (
    <section className="group">
      <span className="group__label">{t('syncTitle')}</span>
      <div className="row">
        <div className="row__main">
          <span className="row__label">{t('syncToggle')}</span>
          <span className="row__hint">{t('syncHint')}</span>
        </div>
        <div className="row__control">
          <Toggle checked={state.enabled} onChange={toggle} label={t('syncToggle')} />
        </div>
      </div>
      {state.enabled ? (
        <>
          <div className="row row--stacked">
            <div className="row__main">
              <span className="row__label">{state.signedIn ? t('syncSignedIn') : t('syncSignIn')}</span>
            </div>
            <div className="row__control backup__actions">
              <button
                type="button"
                className="btn"
                onClick={() => {
                  void (async () => {
                    if (state.signedIn) {
                      session.signOut();
                      setStatus(null);
                      refresh();
                      return;
                    }
                    setBusy(true);
                    const result = await session.signIn();
                    setBusy(false);
                    if (!result.ok) {
                      setStatus(`${t('syncSignInFailed')}${result.reason ? ` (${result.reason})` : ''}`);
                      refresh();
                      return;
                    }
                    refresh();
                    // أول مزامنة بتحصل لوحدها بعد الدخول مباشرة.
                    autoRan.current = true;
                    await run();
                  })();
                }}
                disabled={busy}
              >
                {state.signedIn ? t('syncSignOut') : t('syncSignIn')}
              </button>
              <button type="button" className="btn" onClick={() => void run()} disabled={busy}>
                {t('syncNow')}
              </button>
            </div>
          </div>
          {diagText ? (
            <div className="row row--stacked">
              <div className="row__main">
                <span className="row__label">{t('syncDiag')}</span>
                <span className="row__hint">{t('syncDiagHint')}</span>
              </div>
              <div className="row__control backup__actions">
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    void (async () => {
                      try {
                        await navigator.clipboard.writeText(diagText);
                        setStatus(t('syncDiagCopied'));
                      } catch {
                        setStatus(t('syncDiagHint'));
                      }
                    })();
                  }}
                >
                  {t('syncDiagCopy')}
                </button>
              </div>
              <p className="row__hint" dir="ltr" style={{ textAlign: 'left', fontFamily: 'monospace', fontSize: '12px' }}>
                {diagText}
              </p>
            </div>
          ) : null}
          {state.signedIn ? (
            <div className="row row--stacked">
              <div className="row__main">
                <span className="row__label">{t('syncDelete')}</span>
                <span className="row__hint">{t('syncDeleteHint')}</span>
              </div>
              <div className="row__control backup__actions">
                {confirmingDelete ? (
                  <>
                    <button type="button" className="btn btn--danger" onClick={() => void removeServerCopy()}>
                      {t('syncDeleteConfirm')}
                    </button>
                    <button type="button" className="btn" onClick={() => setConfirmingDelete(false)}>
                      {t('cancel')}
                    </button>
                  </>
                ) : (
                  <button type="button" className="btn" onClick={() => setConfirmingDelete(true)} disabled={busy}>
                    {t('syncDelete')}
                  </button>
                )}
              </div>
            </div>
          ) : null}
          {status ? (
            <p className="row__hint" role="status">
              {status}
            </p>
          ) : null}

        </>
      ) : null}
    </section>
  );
}
