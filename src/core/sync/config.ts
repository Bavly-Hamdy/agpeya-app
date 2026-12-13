/**
 * إعدادات المزامنة.
 *
 * المشروع بيتحدد من حساب بافلي على فايربيز، والقيم دي **مش أسرار**: كل تطبيق
 * فايربيز بيشيلها جواه وبتتشاف في المتصفح عادي. القيمة اللي بتحمي البيانات هي
 * قواعد الأمان على السيرفر (كل مستخدم بيقرا ويكتب ملفه هو بس) مش المفتاح.
 *
 * طول ما `FIREBASE_CONFIG` فاضي، ميزة المزامنة مش بتظهر أصلًا في الإعدادات،
 * ومفيش أي طلب شبكة بيتبعت.
 */
export interface FirebaseConfig {
  projectId: string;
  apiKey: string;
  authDomain: string;
  appId: string;
}

/** بيتعبّى أول ما مشروع بافلي يخلص. فاضي = المزامنة مش متاحة. */
export const FIREBASE_CONFIG: FirebaseConfig | null = null;

export function isSyncConfigured(config: FirebaseConfig | null = FIREBASE_CONFIG): config is FirebaseConfig {
  return !!config && !!config.projectId && !!config.apiKey;
}

/** جذر مستندات مستخدم واحد. */
export function userDataPath(config: FirebaseConfig, uid: string): string {
  return `projects/${config.projectId}/databases/(default)/documents/users/${uid}/data`;
}
