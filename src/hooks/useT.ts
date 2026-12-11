import { useMemo } from 'react';
import { createTranslator, type Translate } from '../core';
import { useSettings } from '../state/AppState';

/** دالة ترجمة مربوطة بلغة القراءة الحالية. */
export function useT(): Translate {
  const { language } = useSettings();
  return useMemo(() => createTranslator(language), [language]);
}
