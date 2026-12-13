/**
 * الطبقة اللي بتوصل المزامنة بالشبكة وتسجيل الدخول على الجهاز.
 *
 * دلوقتي فيها حاجتين جاهزتين (الطلبات وحفظ الجلسة)، وحاجة واحدة لسه: تسجيل
 * الدخول بجوجل نفسه. `signIn` بترجّع `ok: false` بنص واضح لحد ما يتحط مشروع
 * فايربيز ومفتاح الويب، وبعدها بتتنفّذ بنفس شكل الواجهة دي بدون أي تغيير في
 * باقي الكود.
 */
import type { FetchLike, FetchResponse } from '../core/sync/firestore';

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

export interface SyncSession {
  signedIn: boolean;
  uid: string | null;
  token: string | null;
  signIn(): { ok: boolean; reason?: string };
  signOut(): void;
}

interface StoredSession {
  uid: string;
  token: string;
  at: number;
}

function read(): StoredSession | null {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredSession>;
    if (!parsed || typeof parsed.uid !== 'string' || typeof parsed.token !== 'string') return null;
    return { uid: parsed.uid, token: parsed.token, at: typeof parsed.at === 'number' ? parsed.at : 0 };
  } catch {
    return null;
  }
}

function write(session: StoredSession | null): void {
  try {
    if (session) window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else window.localStorage.removeItem(SESSION_KEY);
  } catch {
    // التخزين ممكن يكون مقفول — الجلسة بتفضل في الذاكرة لحد ما الصفحة تتقفل.
  }
}

/** الجلسة الحالية. `signIn` لسه مش موصولة بجوجل — بترجّع سبب واضح. */
export function syncSession(): SyncSession {
  const stored = read();
  return {
    signedIn: !!stored,
    uid: stored?.uid ?? null,
    token: stored?.token ?? null,
    signIn() {
      return { ok: false, reason: 'google-sign-in-not-wired' };
    },
    signOut() {
      write(null);
    },
  };
}

/** بتتحفظ لما تسجيل الدخول يشتغل — نفس الشكل اللي `syncSession` بيقراه. */
export function saveSession(uid: string, token: string): void {
  write({ uid, token, at: Date.now() });
}
