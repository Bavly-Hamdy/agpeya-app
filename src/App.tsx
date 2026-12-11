import { useEffect } from 'react';
import { AppStateProvider, useHydrated } from './state/AppState';
import { useDocumentChrome } from './hooks/useDocumentChrome';
import { useRoute } from './hooks/useRoute';
import { routeKey } from './router';
import { HomeScreen } from './screens/HomeScreen';
import { HourScreen } from './screens/HourScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { AboutScreen } from './screens/AboutScreen';
import { TodayScreen } from './screens/TodayScreen';
import { SearchScreen } from './screens/SearchScreen';
import { PlanScreen } from './screens/PlanScreen';
import { DayScreen } from './screens/DayScreen';
import { FavoritesScreen } from './screens/FavoritesScreen';
import { PrayersScreen } from './screens/PrayersScreen';
import { LegalScreen } from './screens/LegalScreen';
import { TasbehaScreen } from './screens/TasbehaScreen';
import { BottomNav } from './components/BottomNav';
import { useNotificationRoutes } from './hooks/useNotificationRoutes';
import { useDailyVerseNotifications } from './hooks/useDailyVerseNotifications';
import { useHourReminders } from './hooks/useHourReminders';
import { useAndroidBackButton } from './hooks/useAndroidBackButton';
import { useT } from './hooks/useT';

function AppShell() {
  const t = useT();
  useDocumentChrome();
  useNotificationRoutes();
  useAndroidBackButton();
  const verseReminderStatus = useDailyVerseNotifications();
  const hourReminderStatus = useHourReminders();
  const hydrated = useHydrated();
  const route = useRoute();

  // الصفحة الرئيسية والإعدادات تبدأ من أعلى؛ شاشات القراءة تستعيد موضعها بنفسها.
  useEffect(() => {
    if (route.name === 'hour' || route.name === 'day') return;
    window.scrollTo({ top: 0 });
  }, [routeKey(route), route.name]);

  // القارئ ووضع الصلاة بياخدوا الشاشة كلها؛ شريط التبويب بيختفي.
  const showNav = route.name !== 'hour';

  if (!hydrated) {
    return <div className="boot" aria-busy="true" aria-label={t('appLoading')} />;
  }

  return (
    <main className={showNav ? 'app app--nav' : 'app'}>
      {route.name === 'home' ? <HomeScreen /> : null}
      {route.name === 'hour' ? (
        <HourScreen
          key={`${route.hourId}:${route.section ?? ''}:${route.mark ?? ''}`}
          hourId={route.hourId}
          section={route.section}
          mark={route.mark}
        />
      ) : null}
      {route.name === 'day' ? <DayScreen /> : null}
      {route.name === 'favorites' ? <FavoritesScreen /> : null}
      {route.name === 'prayers' ? <PrayersScreen /> : null}
      {route.name === 'license' ? <LegalScreen kind="license" /> : null}
      {route.name === 'policy' ? <LegalScreen kind="policy" /> : null}
      {route.name === 'data' ? <LegalScreen kind="data" /> : null}
      {route.name === 'copyright' ? <LegalScreen kind="copyright" /> : null}
      {route.name === 'today' ? <TodayScreen /> : null}
      {route.name === 'search' ? <SearchScreen /> : null}
      {route.name === 'plan' ? <PlanScreen /> : null}
      {route.name === 'tasbeha' ? <TasbehaScreen /> : null}
      {route.name === 'settings' ? <SettingsScreen verseReminderStatus={verseReminderStatus} hourReminderStatus={hourReminderStatus} /> : null}
      {route.name === 'about' ? <AboutScreen /> : null}
      {showNav ? <BottomNav current={route.name} /> : null}
    </main>
  );
}

export default function App() {
  return (
    <AppStateProvider>
      <AppShell />
    </AppStateProvider>
  );
}
