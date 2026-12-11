import { useMemo, useState } from 'react';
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
        <span className="masthead__tag">{t('appTagline')}</span>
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
        <p className="masthead__date">{today}</p>
      </div>
      <div className="masthead__rule" />
    </header>
  );
}
