import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import '@fontsource/amiri/400.css';
import '@fontsource/amiri/700.css';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/eb-garamond/500.css';
import '@fontsource/ibm-plex-sans-arabic/400.css';
import '@fontsource/ibm-plex-sans-arabic/500.css';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/aref-ruqaa/400.css';
import '@fontsource/noto-naskh-arabic/arabic-400.css';
import '@fontsource/scheherazade-new/arabic-400.css';
import '@fontsource/lateef/arabic-400.css';
import '@fontsource/cairo/arabic-400.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css';
import '@fontsource/almarai/arabic-400.css';
import '@fontsource/tajawal/arabic-400.css';
import '@fontsource/readex-pro/arabic-400.css';
import '@fontsource/el-messiri/arabic-400.css';
import '@fontsource/alexandria/arabic-400.css';
import '@fontsource/aref-ruqaa/700.css';
// خطوط كارت الآية: بنحمّل مجموعة «arabic» لوحدها، لأن ملفات الـ subsets
// المتعددة بتخلّي التشكيل يتشكّل من ملف تاني وبيطلع مفصول عن الحروف.
import '@fontsource/alexandria/arabic-400.css';
import '@fontsource/alexandria/arabic-500.css';
import '@fontsource/scheherazade-new/arabic-400.css';
import '@fontsource/scheherazade-new/arabic-700.css';
import '@fontsource/cairo/arabic-400.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css';
import '@fontsource/almarai/arabic-400.css';
import '@fontsource/tajawal/arabic-400.css';
import '@fontsource/readex-pro/arabic-400.css';
import '@fontsource/el-messiri/arabic-400.css';
import '@fontsource/alexandria/arabic-400.css';
import '@fontsource/cairo/arabic-600.css';

import './styles/tokens.css';
import './styles/global.css';
import './styles/identity.css';
import './styles/identity-v3.css';
import './styles/motion.css';
import './styles/sample-v4.css';
import App from './App';
import { FIREBASE_CONFIG } from './core/sync/config';
import { completeSignIn, syncOnLaunch } from './platform/sync';
import { installSyncTrigger } from './platform/syncTrigger';
import { installRippleDelegate } from './components/ripple';
import { installSheetDrag } from './components/sheetDrag';

const container = document.getElementById('root');
if (!container) throw new Error('Root element #root is missing from index.html');

installRippleDelegate();
installSheetDrag();

// مزامنة عند كل تعديل في البيانات، مش بس عند فتح التطبيق أو الإعدادات.
installSyncTrigger(FIREBASE_CONFIG);

// لو رجعنا من صفحة تسجيل الدخول بجوجل، بنحوّل التوكن لجلسة فايربيز.
// من غير ما نستنى النتيجة: التطبيق بيفتح عادي والمزامنة بتظهر مسجّلة بعد لحظة.
void completeSignIn(FIREBASE_CONFIG).then(() => syncOnLaunch(FIREBASE_CONFIG));

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
