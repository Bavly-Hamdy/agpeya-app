import { useEffect, useState } from 'react';
import { checkSignature, type IntegrityState } from '../core/integrity';

/** حالة توقيع التطبيق وقت التشغيل. بتبدأ «بيتأكد» وبتستقر على نتيجة واحدة. */
export function useIntegrity(): IntegrityState {
  const [state, setState] = useState<IntegrityState>('checking');
  useEffect(() => {
    let alive = true;
    void checkSignature().then((next) => {
      if (alive) setState(next);
    });
    return () => {
      alive = false;
    };
  }, []);
  return state;
}
