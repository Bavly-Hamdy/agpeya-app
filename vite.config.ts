import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // مسارات نسبية حتى تعمل الملفات المبنية داخل Capacitor (WebView) وفي أي مجلد.
  base: './',
  build: {
    outDir: 'dist',
    // ملفات الساعات تُفصل إلى chunks مستقلة تُحمَّل عند الطلب.
    chunkSizeWarningLimit: 900,
  },
});
