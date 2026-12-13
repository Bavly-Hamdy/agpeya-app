import { useEffect, useState } from 'react';
import { formatNumber, localizedText } from '../core';
import { fastRuns } from '../core/fasts/progress';
import { loadLiturgyYear } from '../core/liturgy';
import type { LiturgyDay } from '../core/liturgy';
import { isoDate } from '../core/plan/plan';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { useSettings } from '../state/AppState';

/**
 * تنبيه هادي جوه التطبيق قبل بداية صوم موسمي بـ٣ أيام أو أقل.
 * سطر واحد على الرئيسية، مفيش إشعار من النظام، مفيش صوت، مفيش أي إرسال
 * لبرّه — ومقفول افتراضيًا من الإعدادات.
 */
export function FastNudge() {
  const t = useT();
  const { language, fastNudge } = useSettings();
  const [days, setDays] = useState<LiturgyDay[]>([]);

  useEffect(() => {
    if (!fastNudge) return undefined;
    let alive = true;
    loadLiturgyYear(new Date().getFullYear())
      .then((list) => {
        if (alive && list) setDays(list);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [fastNudge]);

  if (!fastNudge || days.length === 0) return null;

  const today = new Date();
  const next = fastRuns(days, isoDate(today)).find(
    (run) => run.state === 'upcoming' && run.daysUntil !== null && run.daysUntil >= 1 && run.daysUntil <= 3,
  );
  if (!next || next.daysUntil === null) return null;

  return (
    <button type="button" className="hour-nudge" onClick={() => navigate({ name: 'fasts' })}>
      <span className="hour-nudge__text">
        {t('fastNudgeLine', {
          name: localizedText(next.label, language),
          n: formatNumber(next.daysUntil, language),
        })}
      </span>
      <span className="hour-nudge__go">{t('fastsTitle')}</span>
    </button>
  );
}
