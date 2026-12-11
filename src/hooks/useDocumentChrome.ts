import { useEffect } from 'react';
import { fontMultiplier } from '../core';
import { useSettings } from '../state/AppState';
import { useIsDark } from './useIsDark';

/**
 * يطبّق اللغة والاتجاه والمظهر وحجم الخط على عنصر <html>،
 * فتصبح كل الأنماط في CSS مبنية على متغيّرات واحدة.
 */
export function useDocumentChrome(): void {
  const { language, fontStep, readingFont, sectionNumerals } = useSettings();
  const isDark = useIsDark();

  useEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
    root.dataset.theme = isDark ? 'dark' : 'light';
    root.dataset.readingFont = readingFont;
    root.dataset.numerals = sectionNumerals;
    root.style.setProperty('--font-scale', String(fontMultiplier(fontStep)));

    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.setAttribute('content', isDark ? '#111110' : '#FBFAF6');
  }, [language, isDark, fontStep, readingFont, sectionNumerals]);
}
