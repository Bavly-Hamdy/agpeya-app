import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.agpeya.hours',
  appName: 'أجبية السواعي',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
  // شريط الحالة فوق المحتوى على أندرويد ١٥+، فبنسيب كاباسيتور يحسب الهوامش
  // ويحطها في متغيّرات CSS بدل ما نعتمد على env() اللي بيرجع صفر في الـ WebView.
  plugins: {
    SystemBars: {
      insetsHandling: 'css',
    },
  },
  ios: {
    contentInset: 'always',
  },
};

export default config;
