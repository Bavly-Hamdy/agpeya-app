import { clockMinutes, hours, localizedText, nowMinutes } from '../core';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { useReading, useSettings } from '../state/AppState';

/**
 * تنبيه هادي جوه التطبيق: لو ساعة اليوم عدّت وانت لسه مفتحتهاش، بيظهر سطر
 * واحد على الرئيسية. مفيش إشعار من النظام، مفيش صوت، مفيش أي إرسال لبرّه —
 * ومقفول افتراضيًا من الإعدادات.
 */
export function HourNudge() {
  const t = useT();
  const { language, hourNudge } = useSettings();
  const reading = useReading();
  if (!hourNudge) return null;

  const now = new Date();
  const minutes = nowMinutes(now);
  const today = now.toISOString().slice(0, 10);

  // آخر ساعة موعدها عدّى النهاردة
  let candidate: (typeof hours)[number] | null = null;
  let candidateMinutes = -1;
  for (const hour of hours) {
    const start = clockMinutes(hour.time);
    if (start === null || start > minutes) continue;
    if (start > candidateMinutes) {
      candidate = hour;
      candidateMinutes = start;
    }
  }
  if (!candidate) return null;

  const read = reading.events.some(
    (event) => event.hourId === candidate!.id && typeof event.at === 'string' && event.at.slice(0, 10) === today,
  );
  if (read) return null;

  const name = localizedText(candidate.name, language);
  return (
    <button
      type="button"
      className="hour-nudge"
      onClick={() => navigate({ name: 'hour', hourId: candidate!.id })}
    >
      <span className="hour-nudge__text">{t('hourNudgeLine', { name })}</span>
      <span className="hour-nudge__go">{t('hourNudgeOpen')}</span>
    </button>
  );
}
