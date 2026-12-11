import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

// رقم الإصدار في مكان واحد: version.json. الويب والـ APK بيقروا منه نفس القيم،
// فمستحيل الاتنين يتفرّقوا.
const version = JSON.parse(readFileSync(new URL('./version.json', import.meta.url), 'utf8')) as {
  versionName: string;
  versionCode: number;
};

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // مسارات نسبية حتى تعمل الملفات المبنية داخل Capacitor (WebView) وفي أي مجلد.
  base: './',
  define: {
    __APP_VERSION_NAME__: JSON.stringify(version.versionName),
    __APP_VERSION_CODE__: JSON.stringify(version.versionCode),
  },
  build: {
    outDir: 'dist',
    // ملفات الساعات تُفصل إلى chunks مستقلة تُحمَّل عند الطلب.
    chunkSizeWarningLimit: 900,
  },
});
