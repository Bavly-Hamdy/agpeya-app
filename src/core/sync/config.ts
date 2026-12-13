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
  /** موجودة في إعدادات المشروع، ومش مستخدمة في الكود لحد الآن. */
  storageBucket?: string;
  messagingSenderId?: string;
  /**
   * معرّف عميل الويب اللي فايربيز بيولّده لما Google sign-in يتفعّل.
   * مطلوب لتسجيل الدخول بجوجل — لسه مش عندي.
   */
  googleClientId?: string;
}

/** بيتعبّى أول ما مشروع بافلي يخلص. فاضي = المزامنة مش متاحة. */
export const FIREBASE_CONFIG: FirebaseConfig | null = {
  apiKey: 'AIzaSyCA2viDe4_ug8M0QA51VXJD5AOYnNWI5Sc',
  authDomain: 'agpeya-hours.firebaseapp.com',
  projectId: 'agpeya-hours',
  storageBucket: 'agpeya-hours.firebasestorage.app',
  messagingSenderId: '893276817549',
  appId: '1:893276817549:web:63218843541c9b9a77bac4',
  // معرّف عميل الويب اللي فايربيز بيستخدمه لتسجيل الدخول بجوجل.
  googleClientId: '893276817549-144mnjkdr1r44aarvfube0dscqdrg017.apps.googleusercontent.com',
};

export function isSyncConfigured(config: FirebaseConfig | null = FIREBASE_CONFIG): config is FirebaseConfig {
  return !!config && !!config.projectId && !!config.apiKey;
}

/** جذر مستندات مستخدم واحد. */
export function userDataPath(config: FirebaseConfig, uid: string): string {
  return `projects/${config.projectId}/databases/(default)/documents/users/${uid}/data`;
}
