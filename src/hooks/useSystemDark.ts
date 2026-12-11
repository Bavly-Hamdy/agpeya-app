import { useEffect, useState } from 'react';

/** هل النظام طالب الوضع الليلي الآن؟ */
export function useSystemDark(): boolean {
  const [isDark, setIsDark] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches,
  );

  useEffect(() => {
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (event: MediaQueryListEvent) => setIsDark(event.matches);
    query.addEventListener('change', onChange);
    setIsDark(query.matches);
    return () => query.removeEventListener('change', onChange);
  }, []);

  return isDark;
}
