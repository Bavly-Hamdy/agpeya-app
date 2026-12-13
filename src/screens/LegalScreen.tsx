import { AppHeader } from '../components/AppHeader';
import { useT } from '../hooks/useT';
import { goBack } from '../router';

export type LegalKind = 'license' | 'policy' | 'data' | 'copyright';

const TITLES: Record<LegalKind, 'legalLicenseTitle' | 'legalPolicyTitle' | 'legalDataTitle' | 'legalCopyrightTitle'> = {
  license: 'legalLicenseTitle',
  policy: 'legalPolicyTitle',
  data: 'legalDataTitle',
  copyright: 'legalCopyrightTitle',
};

/** الفقرات لكل صفحة: عنوان قصير ونص. المحتوى بيوصف التطبيق زي ما هو، من غير ادعاءات. */
const SECTIONS: Record<LegalKind, { head: Parameters<ReturnType<typeof useT>>[0]; body: Parameters<ReturnType<typeof useT>>[0] }[]> = {
  license: [
    { head: 'legalLicenseTextsHead', body: 'legalLicenseTexts' },
    { head: 'legalLicenseSourcesHead', body: 'legalLicenseSources' },
    { head: 'legalLicenseClaimHead', body: 'legalLicenseClaim' },
    { head: 'legalLicensePartsHead', body: 'legalLicenseParts' },
    { head: 'legalLicenseReviewHead', body: 'legalLicenseReview' },
  ],
  policy: [
    { head: 'legalPolicyAccountHead', body: 'legalPolicyAccount' },
    { head: 'legalPolicyNetworkHead', body: 'legalPolicyNetwork' },
    { head: 'legalPolicyStoredHead', body: 'legalPolicyStored' },
    { head: 'legalPolicyNotifyHead', body: 'legalPolicyNotify' },
    { head: 'legalPolicyEraseHead', body: 'legalPolicyErase' },
    { head: 'legalPolicyShareHead', body: 'legalPolicyShare' },
  ],
  data: [
    { head: 'legalDataCollectHead', body: 'legalDataCollect' },
    { head: 'legalDataStoredHead', body: 'legalDataStored' },
    { head: 'legalDataNetworkHead', body: 'legalDataNetwork' },
    { head: 'legalDataShareHead', body: 'legalDataShare' },
    { head: 'legalDataEraseHead', body: 'legalDataErase' },
    { head: 'legalDataChildrenHead', body: 'legalDataChildren' },
  ],
  copyright: [
    { head: 'legalCopyrightAppHead', body: 'legalCopyrightApp' },
    { head: 'legalCopyrightTextsHead', body: 'legalCopyrightTexts' },
    { head: 'legalCopyrightEnglishHead', body: 'legalCopyrightEnglish' },
    { head: 'legalCopyrightTechHead', body: 'legalCopyrightTech' },
    { head: 'legalCopyrightCalendarHead', body: 'legalCopyrightCalendar' },
    { head: 'legalCopyrightFontsHead', body: 'legalCopyrightFonts' },
    { head: 'legalCopyrightAdviceHead', body: 'legalCopyrightAdvice' },
  ],
};

/** صفحات الترخيص والخصوصية وحقوق الملكية: نص صريح، من غير وعود ولا ادعاءات. */
export function LegalScreen({ kind }: { kind: LegalKind }) {
  const t = useT();
  return (
    <div className="screen screen--legal">
      <AppHeader title={t(TITLES[kind])} onBack={goBack} backLabel={t('a11yBack')} />
      {SECTIONS[kind].map((section) => (
        <section className="group" key={section.head}>
          <span className="group__label">{t(section.head)}</span>
          <p className="about-text">{t(section.body)}</p>
        </section>
      ))}
    </div>
  );
}
