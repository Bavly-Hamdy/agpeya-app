import type { ReactNode } from 'react';
import { navigate, type Route } from '../router';
import { useT } from '../hooks/useT';
import { BeadsIcon, CalendarIcon, HomeIcon, HoursIcon, MarksIcon } from './icons';

type Tab = { key: string; label: string; route: Route; icon: ReactNode; match: (name: string) => boolean };

/** شريط التبويب السفلي: التنقّل الأساسي، ثابت فوق منطقة الإيماءات. */
export function BottomNav({ current }: { current: string }) {
  const t = useT();
  const tabs: Tab[] = [
    { key: 'home', label: t('navHome'), route: { name: 'home' }, icon: <HomeIcon size={22} />, match: (n) => n === 'home' },
    {
      key: 'hours',
      label: t('navHours'),
      route: { name: 'prayers' },
      icon: <HoursIcon size={22} />,
      match: (n) => n === 'prayers' || n === 'hour',
    },
    {
      key: 'today',
      label: t('navToday'),
      route: { name: 'today' },
      icon: <CalendarIcon size={22} />,
      match: (n) => n === 'today' || n === 'day',
    },
    {
      key: 'tasbeha',
      label: t('navTasbeha'),
      route: { name: 'tasbeha' },
      icon: <BeadsIcon size={22} />,
      match: (n) => n === 'tasbeha',
    },
    {
      key: 'marks',
      label: t('navMarks'),
      route: { name: 'favorites' },
      icon: <MarksIcon size={22} />,
      match: (n) => n === 'favorites',
    },
  ];

  return (
    <nav className="nav" aria-label={t('a11yPrimaryNav')}>
      {tabs.map((tab) => {
        const active = tab.match(current);
        return (
          <button
            key={tab.key}
            type="button"
            className="nav__item"
            aria-current={active ? 'page' : undefined}
            onClick={() => {
              if (!active) navigate(tab.route);
            }}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
