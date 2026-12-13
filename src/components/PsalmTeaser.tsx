import { useMemo, useSyncExternalStore } from 'react';
import { formatNumber } from '../core';
import { primaryPlace, todayPsalmDay } from '../core/psalms/plan';
import { getPsalmPlan, subscribePsalmPlan } from '../core/psalms/store';
import { ChevronIcon } from './icons';
import { useT } from '../hooks/useT';
import { navigate } from '../router';
import { useSettings } from '../state/AppState';

/**
 * «مزامير النهاردة» جوه ورد النهاردة على الرئيسية: أرقام مزامير اليوم من خطة
 * الـ٣٠ يوم وحالتها. الخطة مش بتظهر لو مش شغالة، عشان الرئيسية ما تتزحمش.
 */
export function PsalmTeaser() {
  const t = useT();
  const { language } = useSettings();
  const state = useSyncExternalStore(subscribePsalmPlan, getPsalmPlan, getPsalmPlan);
  const today = useMemo(() => new Date(), []);
  const day = todayPsalmDay(state, today);

  if (!state.active || !day) return null;

  const numbers = day.psalms.map((psalm) => formatNumber(psalm, language)).join(' · ');
  const done = day.done === day.total && day.total > 0;

  const open = () => {
    const next = day.psalms.find((psalm) => !state.done.includes(psalm)) ?? day.psalms[0];
    const place = next ? primaryPlace(next) : null;
    if (!place) {
      navigate({ name: 'psalms' });
      return;
    }
    navigate({ name: 'hour', hourId: place.hourId, section: place.sectionIndex + 1 });
  };

  return (
    <div className="continue psalm-teaser">
      <button type="button" className="continue__row psalm-teaser__open" onClick={open}>
        <span className="continue__name">{t('psalmsTeaserLabel')}</span>
        <span className="continue__go">
          {t('continueAction')}
          <ChevronIcon size={14} />
        </span>
      </button>
      <span className="continue__hint">{numbers}</span>
      <span className="psalm-teaser__foot">
        <span className="today__sub">
          {done
            ? t('psalmsTeaserDone')
            : t('psalmsTeaserProgress', { n: formatNumber(day.done, language), total: formatNumber(day.total, language) })}
        </span>
        <button
          type="button"
          className="link-btn link-btn--tap"
          onClick={() => navigate({ name: 'psalms' })}
        >
          {t('psalmsOpenPlan')}
        </button>
      </span>
    </div>
  );
}
