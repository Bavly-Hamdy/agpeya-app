import { formatNumber, hours, progressRatio, type HourId, type LocalizedText } from '../core';
import { AppHeader } from '../components/AppHeader';
import { HourRow } from '../components/HourRow';
import { useT } from '../hooks/useT';
import { goBack, navigate } from '../router';
import { useReading, useSettings } from '../state/AppState';

/**
 * ترتيب القايمة زي تطبيق أرثوذكسي + القطمارس: ساعات النهار الأربع، بعدها
 * الغروب والنوم، بعدها الستار، وبعده نصف الليل بتلات خدمات كل واحدة بند
 * مستقل، وفي الآخر الصلوات الأخرى.
 */
const BANDS: { key: 'day' | 'evening' | 'night' | 'other'; hours: HourId[] }[] = [
  { key: 'day', hours: ['prime', 'terce', 'sext', 'none'] },
  { key: 'evening', hours: ['vespers', 'compline'] },
  { key: 'night', hours: ['veil', 'midnight1', 'midnight2', 'midnight3'] },
  { key: 'other', hours: ['other'] },
];

/**
 * وقت نصف الليل في البيانات مكتوب «نصف الليل · ١٢ بعد منتصف الليل»، والاسم فوقه
 * أصلاً «صلاة نصف الليل»، فبيتكرر. هنا بنعرض الساعة بس.
 */
const TIME_OVERRIDES: Partial<Record<HourId, LocalizedText>> = {
  midnight1: { ar: '١٢:٠٠ ص', en: '12:00 AM' },
  midnight2: { ar: '١٢:٠٠ ص', en: '12:00 AM' },
  midnight3: { ar: '١٢:٠٠ ص', en: '12:00 AM' },
};

export function PrayersScreen() {
  const t = useT();
  const { language } = useSettings();
  const reading = useReading();
  const savedHours = Object.keys(reading.progress).length;

  return (
    <div className="screen screen--prayers">
      <AppHeader title={t('prayersTitle')} onBack={goBack} backLabel={t('a11yBack')} />
      <p className="prayers__intro">{t('prayersIntro')}</p>

      {BANDS.map((band) => {
        const bandHours = band.hours
          .map((id) => hours.find((hour) => hour.id === id))
          .filter((hour): hour is NonNullable<typeof hour> => Boolean(hour));
        return (
          <section className="ledger" key={band.key} aria-labelledby={`prayers-${band.key}`}>
            <div className="ledger__head">
              <h2 className="ledger__title" id={`prayers-${band.key}`}>
                {t(`prayersBand_${band.key}`)}
              </h2>
              <p className="ledger__note">{t(`prayersBandHint_${band.key}`)}</p>
            </div>
            <ul>
              {bandHours.map((hour, i) => {
                const saved = reading.progress[hour.id];
                return (
                  <li key={hour.id}>
                    <HourRow
                      index={i}
                      hideOrder={band.key === 'other'}
                      hour={
                        TIME_OVERRIDES[hour.id]
                          ? { ...hour, time: TIME_OVERRIDES[hour.id] as typeof hour.time }
                          : hour
                      }
                      progress={saved ? progressRatio(saved.sectionIndex, hour.sectionCount) : null}
                      resume={saved?.titles ? (language === 'ar' ? saved.titles.ar : saved.titles.en) : null}
                      onOpen={() => navigate({ name: 'hour', hourId: hour.id })}
                    />
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}

      <button type="button" className="continue" onClick={() => navigate({ name: 'index' })}>
        <span className="continue__label">{t('indexTitle')}</span>
        <span className="continue__row">
          <span className="continue__name">
            {t('indexPsalms')} · {t('indexSections')}
          </span>
          <span className="continue__go">{t('indexOpen')}</span>
        </span>
      </button>

      <footer className="home-footer">
        <p>
          {savedHours > 0
            ? t('savedShort', { hours: formatNumber(savedHours, language) })
            : t('offlineShort')}
        </p>
      </footer>
    </div>
  );
}
