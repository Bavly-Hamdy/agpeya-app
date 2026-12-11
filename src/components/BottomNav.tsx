import type { ReactNode } from 'react';
import { navigate, type Route } from '../router';
import { useT } from '../hooks/useT';

/** أيقونات شريط التبويب: خطوط رفيعة بنفس وزن زخرفة الهوية. */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

const HomeIcon = () => (
  <Icon>
    <path d="M4 11.2 12 4l8 7.2" />
    <path d="M6.2 9.8V20h11.6V9.8" />
    <path d="M12 20v-4.6" />
  </Icon>
);

const HoursIcon = () => (
  <Icon>
    <circle cx="12" cy="12" r="8.2" />
    <path d="M12 7.4V12l3.2 2" />
  </Icon>
);

const TodayIcon = () => (
  <Icon>
    <rect x="3.8" y="5.4" width="16.4" height="14.4" rx="1.4" />
    <path d="M3.8 9.8h16.4M8.6 3.6v3.4M15.4 3.6v3.4" />
  </Icon>
);

const BeadsIcon = () => (
  <Icon>
    <path d="M5.4 17.6a8.2 8.2 0 1 1 13.2 0" />
    <circle cx="12" cy="6.6" r="1.35" />
    <circle cx="7.2" cy="10" r="1.35" />
    <circle cx="16.8" cy="10" r="1.35" />
    <circle cx="12" cy="14.4" r="1.35" />
  </Icon>
);

const MarksIcon = () => (
  <Icon>
    <path d="M6.6 4h10.8v16L12 16.4 6.6 20z" />
  </Icon>
);

type Tab = { key: string; label: string; route: Route; icon: ReactNode; match: (name: string) => boolean };

/** شريط التبويب السفلي: التنقّل الأساسي، ثابت فوق منطقة الإيماءات. */
export function BottomNav({ current }: { current: string }) {
  const t = useT();
  const tabs: Tab[] = [
    { key: 'home', label: t('navHome'), route: { name: 'home' }, icon: <HomeIcon />, match: (n) => n === 'home' },
    {
      key: 'hours',
      label: t('navHours'),
      route: { name: 'prayers' },
      icon: <HoursIcon />,
      match: (n) => n === 'prayers' || n === 'hour',
    },
    {
      key: 'today',
      label: t('navToday'),
      route: { name: 'today' },
      icon: <TodayIcon />,
      match: (n) => n === 'today' || n === 'day',
    },
    {
      key: 'tasbeha',
      label: t('navTasbeha'),
      route: { name: 'tasbeha' },
      icon: <BeadsIcon />,
      match: (n) => n === 'tasbeha',
    },
    {
      key: 'marks',
      label: t('navMarks'),
      route: { name: 'favorites' },
      icon: <MarksIcon />,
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
