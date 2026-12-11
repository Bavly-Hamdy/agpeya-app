import { useMemo, useState } from 'react';
import { COPTIC_MONTHS, gregorianToCoptic } from '../core/liturgy/coptic';
import { formatNumber } from '../core';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { useSettings } from '../state/AppState';
import { IconButton } from './IconButton';
import { InfoIcon, MarkIcon, SettingsIcon } from './icons';

/**
 * ترويسة الصفحة الرئيسية: علامة صغيرة، سطر التعريف، اسم الأجبية، وتاريخ اليوم.
 * خط أفقي واحد يفصلها عن باقي الصفحة.
 */
export function HomeMasthead() {
  const t = useT();
  const { language } = useSettings();
  const [mounted] = useState(() => new Date());

  // التاريخ القبطي في سطر لوحده — جزء من هوية الكتاب، مش معلومة إضافية.
  const coptic = useMemo(() => {
    const c = gregorianToCoptic(mounted.getFullYear(), mounted.getMonth() + 1, mounted.getDate());
    const month = COPTIC_MONTHS[c.month - 1]?.[language] ?? '';
    return language === 'ar'
      ? `${formatNumber(c.day, 'ar')} ${month} ${formatNumber(c.year, 'ar')}`
      : `${c.day} ${month} ${c.year}`;
  }, [mounted, language]);

  const today = useMemo(
    () =>
      new Intl.DateTimeFormat(language === 'ar' ? 'ar-EG' : 'en-GB', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }).format(mounted),
    [language, mounted],
  );

  return (
    <header className="masthead">
      <div className="masthead__top">
        <span className="masthead__mark" aria-hidden="true">
          <MarkIcon size={17} />
        </span>
        <span className="masthead__actions">
          <IconButton label={t('a11yAbout')} onClick={() => navigate({ name: 'about' })}>
            <InfoIcon size={17} />
          </IconButton>
          <IconButton label={t('a11ySettings')} onClick={() => navigate({ name: 'settings' })}>
            <SettingsIcon size={17} />
          </IconButton>
        </span>
      </div>
      <div className="masthead__title">
        <h1 className="masthead__word">{t('appName')}</h1>
        <p className="masthead__tag">{t('appTagline')}</p>
        <p className="masthead__date">{today}</p>
        <p className="masthead__coptic">{coptic}</p>
      </div>
      <div className="masthead__rule" />
    </header>
  );
}
