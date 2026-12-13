import { useEffect, useRef } from 'react';
import { fontMultiplier } from '../core';
import { headingMultiplier } from '../core/settings/headingScale';
import { useSettings } from '../state/AppState';
import { useIsDark } from './useIsDark';

/**
 * يطبّق اللغة والاتجاه والمظهر وحجم الخط على عنصر <html>،
 * فتصبح كل الأنماط في CSS مبنية على متغيّرات واحدة.
 */
export function useDocumentChrome(): void {
  const { language, fontStep, headingStep, readingFont, sectionNumerals } = useSettings();
  const isDark = useIsDark();
  const firstTheme = useRef(true);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = language;
    root.dir = language === 'ar' ? 'rtl' : 'ltr';
    root.dataset.theme = isDark ? 'dark' : 'light';
    root.dataset.readingFont = readingFont;
    root.dataset.numerals = sectionNumerals;
    root.style.setProperty('--font-scale', String(fontMultiplier(fontStep)));
    root.style.setProperty('--heading-scale', String(headingMultiplier(headingStep)));

    const themeColor = document.querySelector('meta[name="theme-color"]');
    if (themeColor) themeColor.setAttribute('content', isDark ? '#12100c' : '#f7f1e4');
  }, [language, isDark, fontStep, headingStep, readingFont, sectionNumerals]);

  // تبديل المظهر: بنفتح باب الانتقال ٤٠٠ مللي وبعدها بنقفله، عشان مفيش
  // transition دايم على كل عنصر (ده اللي بيقصّ الإطار على الأجهزة المتوسطة).
  useEffect(() => {
    const root = document.documentElement;
    if (firstTheme.current) {
      firstTheme.current = false;
      return;
    }
    root.classList.add('theme-fade');
    const id = window.setTimeout(() => root.classList.remove('theme-fade'), 420);
    return () => window.clearTimeout(id);
  }, [isDark]);
}
