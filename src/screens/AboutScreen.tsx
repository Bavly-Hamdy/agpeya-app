import { formatDate, formatNumber, hours, localizedText, meta } from '../core';
import { AppHeader } from '../components/AppHeader';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { useSettings } from '../state/AppState';

function rightsStatusLabel(
  status: 'unverified' | 'cleared' | 'public_domain',
  t: ReturnType<typeof useT>,
): string {
  if (status === 'cleared') return t('rightsCleared');
  if (status === 'public_domain') return t('rightsPublicDomain');
  return t('rightsUnverified');
}

export function AboutScreen() {
  const t = useT();
  const { language } = useSettings();
  const { rights, sources, coverage, crossCheck } = meta;

  return (
    <div className="screen screen--about">
      <AppHeader
        onBack={() => navigate({ name: 'home' })}
        backLabel={t('a11yBack')}
        title={t('about')}
        subtitle={localizedText(meta.title, language)}
      />

      <div className="card">
        <div className="about-status">
          <span className="badge badge--warning">{rightsStatusLabel(rights.status, t)}</span>
          <span className="about-status__label">{t('rightsStatusLabel')}</span>
        </div>
        <p className="about-text about-text--arabic" lang="ar" dir="rtl">
          {rights.summary}
        </p>
        <p className="about-text about-text--muted about-text--arabic" lang="ar" dir="rtl">
          {rights.reviewNote}
        </p>
        <p className="about-text about-text--muted">{t('aboutIntro')}</p>
      </div>

      <h2 className="section-heading">{t('sourcesTitle')}</h2>
      <ul className="source-list">
        {sources.map((source) => (
          <li key={source.id} className="card source">
            <div className="source__head">
              <p className="source__name">{source.name}</p>
              <span className="badge">{rightsStatusLabel(source.rights.status, t)}</span>
            </div>
            <p className="source__edition">{source.edition}</p>
            <p className="source__role source__arabic" lang="ar" dir="rtl">
              {source.role}
            </p>
            <p className="source__note source__arabic" lang="ar" dir="rtl">
              {source.rights.note}
            </p>
            <p className="source__meta">
              {t('accessedAtLabel')}: {formatDate(source.accessedAt, language)}
            </p>
            <a className="source__link" href={source.url} target="_blank" rel="noreferrer noopener">
              {t('openSource')}
            </a>
          </li>
        ))}
      </ul>

      <h2 className="section-heading">{t('coverageTitle')}</h2>
      <div className="card">
        <table className="coverage">
          <thead>
            <tr>
              <th scope="col">{t('hoursTitle')}</th>
              <th scope="col">{t('colSections')}</th>
              <th scope="col">{t('colParagraphs')}</th>
            </tr>
          </thead>
          <tbody>
            {hours.map((hour) => {
              const row = coverage[hour.id];
              return (
                <tr key={hour.id}>
                  <th scope="row">{localizedText(hour.name, language)}</th>
                  <td>{formatNumber(row?.sections ?? 0, language)}</td>
                  <td>
                    {formatNumber(row?.paragraphs ?? 0, language)}
                    {row && row.bilingualParagraphs !== row.paragraphs ? (
                      <span className="coverage__sub">
                        {formatNumber(row.bilingualParagraphs, language)}
                      </span>
                    ) : null}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="about-text about-text--muted">
          {t('coverageBody', {
            sections: hours.reduce((sum, hour) => sum + hour.sectionCount, 0),
            paragraphs: hours.reduce((sum, hour) => sum + hour.paragraphCount, 0),
            bilingual: hours.reduce((sum, hour) => sum + (coverage[hour.id]?.bilingualParagraphs ?? 0), 0),
          })}
        </p>
      </div>

      <h2 className="section-heading">{t('crossCheckTitle')}</h2>
      <div className="card">
        <p className="about-text about-text--muted">{t('crossCheckBody')}</p>
        <ul className="crosscheck">
          {hours.map((hour) => {
            const value = crossCheck.arabicSimilarityByHour[hour.id] ?? 0;
            const pct = Math.round(value * 100);
            return (
              <li key={hour.id} className="crosscheck__row">
                <span className="crosscheck__name">{localizedText(hour.name, language)}</span>
                <span className="crosscheck__bar" aria-hidden="true">
                  <span className="crosscheck__fill" style={{ inlineSize: `${pct}%` }} />
                </span>
                <span className="crosscheck__value">{formatNumber(pct, language)}٪</span>
              </li>
            );
          })}
        </ul>
      </div>

      <p className="settings__meta">
        {t('versionLabel')}: {meta.contentVersion} · {t('generatedAtLabel')}: {formatDate(meta.generatedAt, language)}
      </p>
    </div>
  );
}
