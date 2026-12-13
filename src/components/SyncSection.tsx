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
import { syncFetcher, syncSession } from '../platform/sync';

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

export function SyncSection() {
  const t = useT();
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tick, setTick] = useState(0);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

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
    const outcome = await runSync({
      config: FIREBASE_CONFIG,
      uid: session.uid,
      token: session.token,
      storage,
      fetcher: syncFetcher,
      now: Date.now(),
    });
    setBusy(false);
    if (outcome.status === 'done') {
      const { errors, keys, pushed, applied } = outcome.result;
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
    const outcome = await deleteServerCopy({
      config: FIREBASE_CONFIG,
      uid: session.uid,
      token: session.token,
      storage,
      fetcher: syncFetcher,
    });
    setBusy(false);
    if (outcome.status === 'done') setStatus(outcome.errors > 0 ? t('syncFailed', { n: String(outcome.errors) }) : t('syncDeleteDone'));
    else if (outcome.status === 'signed-out') setStatus(t('syncNeedsSignIn'));
    refresh();
  };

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
