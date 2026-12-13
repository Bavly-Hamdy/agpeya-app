import { displayDigits, formatDate, formatNumber, hours, localizedText, meta } from '../core';
import { APP_VERSION_CODE, APP_VERSION_NAME } from '../core/version';
import { provenance, provenanceProgress, verificationLabel } from '../core/agpeya/provenance';
import { AppHeader } from '../components/AppHeader';
import { CrossDivider } from '../components/CrossDivider';
import { useT } from '../hooks/useT';
import { goBack } from '../router';
import { useSettings } from '../state/AppState';
import { useIntegrity } from '../hooks/useIntegrity';

export function AboutScreen() {
  const t = useT();
  const { language } = useSettings();
  const { sources, coverage } = meta;
  const integrity = useIntegrity();

  return (
    <div className="screen screen--about">
      <AppHeader
        onBack={goBack}
        backLabel={t('a11yBack')}
        title={t('about')}
        subtitle={t('appTagline')}
      />

      <p className="about-credit" lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'}>
        {t('creditsLine')}
      </p>

      <section className="group">
        <span className="group__label">{t('textCheckTitle')}</span>
        <p className="about-text about-text--lead">{t('textCheckLead')}</p>
        <p className="about-text about-text--muted">{provenanceProgress(language)}</p>
      </section>

      <details className="disclosure">
        <summary className="disclosure__summary">
          <span>{t('textCheckDetails')}</span>
          <span className="disclosure__mark" aria-hidden="true">
            <span className="disclosure__chevron" />
          </span>
        </summary>
        <ul className="provenance-list">
        {hours.map((hour) => {
          const record = provenance[hour.id];
          if (!record) return null;
          return (
            <li key={hour.id} className={`provenance provenance--${record.status}`}>
              <div className="provenance__head">
                <span className="provenance__name">{localizedText(hour.name, language)}</span>
                <span className="badge">{verificationLabel(record.status, language)}</span>
              </div>
              {/* الاقتباس مصدر لاتيني جوه صفحة عربية: بيتعزل LTR وبيتقري كامل. */}
              <p className="provenance__source" dir="ltr" lang="en">
                {record.source.name}
                {record.source.edition ? ` · ${displayDigits(record.source.edition, language)}` : ''}
              </p>
              <p className="provenance__meta">
                {record.page ? (
                  <span className="provenance__fact">
                    <span className="provenance__key">{t('colPage')}</span>
                    {formatNumber(record.page, language)}
                  </span>
                ) : null}
                <span className="provenance__fact">
                  <span className="provenance__key">{t('colCheckedAt')}</span>
                  {formatNumber(formatDate(record.checkedAt, language), language)}
                </span>
              </p>
              <p className="provenance__note">{record.note[language] || record.note.ar}</p>
            </li>
          );
        })}
        </ul>
      </details>

      <CrossDivider />

      <h2 className="section-heading">{t('sourcesTitle')}</h2>
      <p className="about-text about-text--muted" lang={language} dir={language === 'ar' ? 'rtl' : 'ltr'}>
        {t('licenceShortOne')} {t('licenceShortTwo')}
      </p>
      <ul className="source-list">
        {sources.map((source) => (
          <li key={source.id} className="source">
            <div className="source__head">
              <p className="source__name">{source.name}</p>
            </div>
            <p className="source__edition">{displayDigits(source.edition, language)}</p>
            <p className="source__role source__arabic" lang="ar" dir="rtl">
              {source.role}
            </p>
            <p className="source__meta">
              {t('accessedAtLabel')}: {formatNumber(formatDate(source.accessedAt, language), language)}
            </p>
            <a
              className="source__link"
              href={source.url}
              target="_blank"
              rel="noreferrer noopener"
              aria-label={`${t('openSource')}: ${source.name}`}
            >
              {t('openSource')}
            </a>
          </li>
        ))}
      </ul>

      <CrossDivider />

      <h2 className="section-heading">{t('coverageTitle')}</h2>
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
                    <span className="coverage__sub">{formatNumber(row.bilingualParagraphs, language)}</span>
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

      <section className="group">
        <span className="group__label">{t('integrityTitle')}</span>
        <p className={integrity === 'mismatch' ? 'about-text about-text--warn' : 'about-text about-text--muted'}>
          {integrity === 'verified'
            ? t('integrityVerified')
            : integrity === 'mismatch'
              ? t('integrityMismatch')
              : integrity === 'web'
                ? t('integrityWeb')
                : integrity === 'unavailable'
                  ? t('integrityUnavailable')
                  : t('integrityChecking')}
        </p>
      </section>

      <p className="settings__meta">
        {t('appVersionLabel')}: {displayDigits(APP_VERSION_NAME, language)} ({formatNumber(APP_VERSION_CODE, language)}) ·{' '}
        {t('versionLabel')}: {displayDigits(meta.contentVersion, language)} ·{' '}
        {t('generatedAtLabel')}: {formatNumber(formatDate(meta.generatedAt, language), language)}
      </p>
    </div>
  );
}
