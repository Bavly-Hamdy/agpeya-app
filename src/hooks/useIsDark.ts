import { useSettings } from '../state/AppState';
import { useSystemDark } from './useSystemDark';

/** هل المظهر الظاهر الآن ليلي، بعد تطبيق اختيار المستخدم على تفضيل النظام. */
export function useIsDark(): boolean {
  const { themeMode } = useSettings();
  const systemDark = useSystemDark();
  return themeMode === 'dark' || (themeMode === 'system' && systemDark);
}
