import { useCallback, useEffect, useState } from 'react';
import { clockMinutes, formatNumber, hours, nowMinutes } from '../core';
import { useT } from '../hooks/useT';
import { useSettings } from '../state/AppState';

const DAY_MINUTES = 1440;
/** الهامش الداخلي للشريط، فعلامة منتصف الليل ما تلزقش في حد الشاشة. */
const INSET_PX = 14;

/**
 * شريط مدار اليوم: خط شعري واحد بيمثّل الـ ٢٤ ساعة من منتصف الليل لمنتصف الليل،
 * وعليه علامة عند موعد كل ساعة من مواعيد الأجبية (مقروءة من بيانات الفهرس نفسها)،
 * وعلامة تانية على الوقت الحالي.
 *
 * التسميات ساعات حقيقية (١٢ص، ٦ص، ٩ص، ١٢م، ٣م، ٦م، ٩م) مش أرقام ترتيب الساعات،
 * عشان الشريط يتقرأ كخط زمني مش كقائمة. صلاة ستار الظلمة مالهاش موعد ثابت
 * فمش ليها علامة.
 *
 * الترتيب يتبع اتجاه القراءة: العربي يبدأ من اليمين (منتصف الليل) ويتقدّم شمالًا،
 * والإنجليزي العكس.
 */
export function DayRule() {
  const t = useT();
  const { language } = useSettings();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  /** موضع دقيق داخل الشريط بعد الهامش، كنسبة من اليوم. */
  const position = useCallback(
    (minutes: number) =>
      `calc(${INSET_PX}px + (100% - ${INSET_PX * 2}px) * ${(minutes / DAY_MINUTES).toFixed(6)})`,
    [],
  );

  /** تسمية الساعة بوقتها الحقيقي: ١٢ص / ٦ص / ١٢م / ٣م … */
  const clockLabel = useCallback(
    (minutes: number) => {
      const hour24 = Math.floor(minutes / 60);
      const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
      const meridiem = hour24 < 12 ? t('meridiemAm') : t('meridiemPm');
      return `${formatNumber(hour12, language)}${meridiem}`;
    },
    [language, t],
  );

  // خدمات نصف الليل التلاتة ليها نفس الموعد، فالشريط بيعرض علامة واحدة للموعد
  // بدل تلات علامات فوق بعض.
  const seenMinutes = new Set<number>();
  const marked = hours
    .map((hour) => ({ hour, minutes: clockMinutes(hour.time) }))
    .filter((entry): entry is { hour: (typeof hours)[number]; minutes: number } => entry.minutes !== null)
    .filter((entry) => {
      if (seenMinutes.has(entry.minutes)) return false;
      seenMinutes.add(entry.minutes);
      return true;
    });

  const currentMinutes = nowMinutes(now);
  const clock = new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(now);

  return (
    <section className="dayrule" aria-label={t('dayRuleTitle')}>
      <div className="dayrule__head">
        <span className="caption">{t('dayRuleTitle')}</span>
        <span className="dayrule__now">
          <em>{t('nowLabel')}</em>
          {clock}
        </span>
      </div>
      <div className="dayrule__track" aria-hidden="true">
        <span className="dayrule__axis" />
        {marked.map(({ hour, minutes }) => (
          <span key={hour.id}>
            <span className="dayrule__tick" style={{ ['--at' as string]: position(minutes) }} />
            <span className="dayrule__num" style={{ ['--at' as string]: position(minutes) }}>
              {clockLabel(minutes)}
            </span>
          </span>
        ))}
        <span
          className="dayrule__marker"
          style={{ ['--at' as string]: position(currentMinutes) }}
          title={`${t('nowLabel')} ${clock}`}
        />
      </div>
    </section>
  );
}
