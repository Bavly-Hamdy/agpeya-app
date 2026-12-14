/**
 * الطبقة اللي بتوصل المزامنة بالشبكة وتسجيل الدخول على الجهاز.
 *
 * تسجيل الدخول بجوجل بيمشي في خطوتين:
 * 1. نروح لصفحة جوجل (OAuth implicit) ونرجعلها بـ`id_token` في جزء الـURL.
 * 2. نبعت التوكن ده لفايربيز (`accounts:signInWithIdp`) فيرجّع توكن فايربيز
 *    (`idToken`) ومعرّف المستخدم (`localId`) — وده اللي بنستخدمه بعد كده في
 *    قراءة وكتابة مستندات فايرستور.
 *
 * مفيش أي سر هنا: معرّف العميل ومفتاح الويب الاتنين بيتوزعوا جوه أي تطبيق
 * فايربيز، والحماية الحقيقية في قواعد الأمان على السيرفر.
 */
import { Capacitor, registerPlugin } from '@capacitor/core';
import { runSync, syncState } from '../core/sync/service';
import type { FetchLike, FetchResponse } from '../core/sync/firestore';
import type { FirebaseConfig } from '../core/sync/config';

/**
 * على أندرويد، شاشة جوجل بتفتح من خدمات جوجل بلاي (native) لأن جوجل بترفض
 * تشغيلها جوه WebView. البلجن بيرجّع `idToken` بس، والباقي بيتم هنا.
 */
interface GoogleAuthBridge {
  signIn(options: { serverClientId: string }): Promise<{ idToken: string; email?: string }>;
}

const GoogleAuth = registerPlugin<GoogleAuthBridge>('GoogleAuth');

/** هل إحنا في تطبيق أندرويد (مش متصفح)؟ */
export function isNativeApp(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

/** الطلبات: `fetch` بتاع المتصفح، بنغلّفه في الشكل اللي المحرك بيتوقعه. */
export const syncFetcher: FetchLike = async (url, init) => {
  const response = await fetch(url, init as RequestInit);
  const wrapped: FetchResponse = {
    ok: response.ok,
    status: response.status,
    json: () => response.json(),
  };
  return wrapped;
};

const SESSION_KEY = 'agpeya.sync.session.v1';
const RETURN_FLAG = 'agpeya.sync.returning';

export interface StoredSession {
  uid: string;
  token: string;
  refreshToken: string | null;
  /** وقت انتهاء توكن فايربيز بالميللي ثانية. */
  expiresAt: number;
}

export interface SyncSession {
  signedIn: boolean;
  uid: string | null;
  token: string | null;
  signIn(): Promise<{ ok: boolean; reason?: string }>;
  signOut(): void;
}

function read(): StoredSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (!parsed || typeof parsed.uid !== 'string' || typeof parsed.token !== 'string') return null;
    return {
      uid: parsed.uid,
      token: parsed.token,
      refreshToken: typeof parsed.refreshToken === 'string' ? parsed.refreshToken : null,
      expiresAt: typeof parsed.expiresAt === 'number' ? parsed.expiresAt : 0,
    };
  } catch {
    return null;
  }
}

function write(session: StoredSession | null): boolean {
  try {
    if (session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else window.localStorage.removeItem(SESSION_KEY);
    return true;
  } catch {
    // التخزين ممكن يكون مقفول — الجلسة بتفضل في الذاكرة بس، ومش بنقول
    // للمستخدم إن الدخول نجح وهو مش محفوظ.
    return false;
  }
}

/** صفحة جوجل اللي بترجّع التوكن في جزء الـURL (`#id_token=…`). */
export function googleAuthUrl(config: FirebaseConfig, redirectUri: string): string {
  const params = new URLSearchParams({
    client_id: config.googleClientId ?? '',
    response_type: 'id_token',
    redirect_uri: redirectUri,
    scope: 'openid email profile',
    nonce: String(Date.now()),
    prompt: 'select_account',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/** بيقرا `id_token` من جزء الـURL بعد الرجوع من جوجل. */
export function idTokenFromHash(hash: string): string | null {
  const clean = hash.startsWith('#') ? hash.slice(1) : hash;
  const params = new URLSearchParams(clean);
  const token = params.get('id_token');
  return token && token.split('.').length === 3 ? token : null;
}

/** بيبادل توكن جوجل بتوكن فايربيز. */
export async function exchangeGoogleToken(
  config: FirebaseConfig,
  googleIdToken: string,
  requestUri: string,
  fetcher: FetchLike = syncFetcher,
): Promise<{ uid: string; token: string; refreshToken: string | null; expiresIn: number }> {
  const response = await fetcher(
    `https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=${config.apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        postBody: `id_token=${googleIdToken}&providerId=google.com`,
        requestUri,
        returnSecureToken: true,
      }),
    },
  );
  const payload = (await response.json()) as Record<string, unknown>;
  if (!response.ok) {
    const error = payload.error as Record<string, unknown> | undefined;
    throw new Error(String(error?.message ?? `signInWithIdp HTTP ${response.status}`));
  }
  const uid = payload.localId;
  const token = payload.idToken;
  if (typeof uid !== 'string' || typeof token !== 'string') throw new Error('signInWithIdp: رد غير متوقع');
  return {
    uid,
    token,
    refreshToken: typeof payload.refreshToken === 'string' ? payload.refreshToken : null,
    expiresIn: Number(payload.expiresIn ?? 3600),
  };
}

/** الجلسة الحالية، وتسجيل الدخول اللي بيروح لجوجل ويرجع. */
export function syncSession(config: FirebaseConfig | null): SyncSession {
  const stored = read();
  return {
    signedIn: !!stored,
    uid: stored?.uid ?? null,
    token: stored?.token ?? null,
    async signIn() {
      if (!config || !config.googleClientId) return { ok: false, reason: 'no-client-id' };
      if (isNativeApp()) {
        try {
          const result = await GoogleAuth.signIn({ serverClientId: config.googleClientId });
          const session = await exchangeGoogleToken(config, result.idToken, 'http://localhost');
          const saved = write({
            uid: session.uid,
            token: session.token,
            refreshToken: session.refreshToken,
            expiresAt: Date.now() + session.expiresIn * 1000,
          });
          /*
           * لو حفظ الجلسة فشل، الدخول مش ناجح: المستخدم هيرجع يفتح التطبيق
           * ويلاقي نفسه بره الحساب من غير ما يعرف السبب. الفشل بيظهر بكوده.
           */
          if (!saved) return { ok: false, reason: 'session-not-saved' };
          return { ok: true };
        } catch (error) {
          const reason = error instanceof Error ? error.message : String(error);
          return { ok: false, reason };
        }
      }
      const redirectUri = `${window.location.origin}${window.location.pathname}`;
      try {
        window.sessionStorage.setItem(RETURN_FLAG, '1');
      } catch {
        // مفيش sessionStorage — الرجوع هيتمسح عادي، مش مشكلة.
      }
      window.location.href = googleAuthUrl(config, redirectUri);
      return { ok: true };
    },
    signOut() {
      write(null);
    },
  };
}

/**
 * بيتنادى أول ما التطبيق يفتح: لو رجعنا من جوجل وفيه `id_token` في الـURL،
 * بيبادله بجلسة فايربيز وبيشيل التوكن من الـURL.
 */
export async function completeSignIn(config: FirebaseConfig | null): Promise<boolean> {
  if (!config) return false;
  const token = idTokenFromHash(window.location.hash);
  if (!token) return false;
  const requestUri = `${window.location.origin}${window.location.pathname}`;
  try {
    const session = await exchangeGoogleToken(config, token, requestUri);
    const saved = write({
      uid: session.uid,
      token: session.token,
      refreshToken: session.refreshToken,
      expiresAt: Date.now() + session.expiresIn * 1000,
    });
    if (!saved) return false;
  } catch {
    return false;
  } finally {
    try {
      window.history.replaceState(null, '', requestUri);
    } catch {
      // لو المتصفح رفض التنضيف، مش مشكلة — التوكن مستهلك أصلًا.
    }
  }
  return true;
}

/** توكن صالح: لو قرب يخلص بيجدّده بالـrefresh token. */
export async function validToken(config: FirebaseConfig | null): Promise<string | null> {
  const stored = read();
  if (!stored) return null;
  if (stored.expiresAt - Date.now() > 60 * 1000) return stored.token;
  if (!config || !stored.refreshToken) return stored.token;
  try {
    const response = await syncFetcher(`https://securetoken.googleapis.com/v1/token?key=${config.apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: `grant_type=refresh_token&refresh_token=${encodeURIComponent(stored.refreshToken)}`,
    });
    const payload = (await response.json()) as Record<string, unknown>;
    const token = payload.id_token;
    if (typeof token !== 'string') return stored.token;
    write({
      ...stored,
      token,
      refreshToken: typeof payload.refresh_token === 'string' ? payload.refresh_token : stored.refreshToken,
      expiresAt: Date.now() + Number(payload.expires_in ?? 3600) * 1000,
    });
    return token;
  } catch {
    return stored.token;
  }
}

/** بتتحفظ لما تسجيل الدخول يشتغل — نفس الشكل اللي `syncSession` بيقراه. */
export function saveSession(uid: string, token: string, refreshToken: string | null = null, expiresIn = 3600): void {
  write({ uid, token, refreshToken, expiresAt: Date.now() + expiresIn * 1000 });
}

/** نفس المخزن اللي القسم بيستخدمه — `localStorage` مباشرة. */
export const deviceStorage = {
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

/**
 * مزامنة عند فتح التطبيق.
 *
 * المزامنة مش لازم تستنى المستخدم يفتح الإعدادات: الجهاز التاني بيتزامن أول ما
 * التطبيق يفتح. بتشتغل بس لو المزامنة متاحة ومشغّلة ومسجّل دخول — غير كده
 * بترجع فورًا من غير أي طلب شبكة.
 */
export async function syncOnLaunch(config: FirebaseConfig | null): Promise<void> {
  if (!config) return;
  const session = syncSession(config);
  const state = syncState(deviceStorage, session.signedIn, config);
  if (!state.available || !state.enabled || !state.signedIn) return;
  const token = (await validToken(config)) ?? session.token;
  if (!token || !session.uid) return;
  try {
    await runSync({ config, uid: session.uid, token, storage: deviceStorage, fetcher: syncFetcher, now: Date.now() });
  } catch {
    // فشل المزامنة عند الفتح مش بيمنع التطبيق من الشغل.
  }
}
