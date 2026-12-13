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
import { VerseArchiveScreen } from './screens/VerseArchiveScreen';
import { IndexScreen } from './screens/IndexScreen';
import { SearchScreen } from './screens/SearchScreen';
import { PlanScreen } from './screens/PlanScreen';
import { YearScreen } from './screens/YearScreen';
import { PsalmPlanScreen } from './screens/PsalmPlanScreen';
import { MemorizeScreen } from './screens/MemorizeScreen';
import { FastScreen } from './screens/FastScreen';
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
import { installCurrentHourShortcut } from './platform/currentHourShortcut';
import { useT } from './hooks/useT';

function AppShell() {
  const t = useT();
  useDocumentChrome();
  useNotificationRoutes();
  useAndroidBackButton();
  // اختصار «الساعة الحالية» على شاشة الموبايل بيفتح التطبيق على `agpeya://hour/now`.
  useEffect(() => installCurrentHourShortcut(), []);
  const verseReminderStatus = useDailyVerseNotifications();
  const hourReminderStatus = useHourReminders();
  const hydrated = useHydrated();
  const route = useRoute();

  // لمّا الصفحة تتزحلق، المحتوى بيمر تحت شريط الحالة. بنحط علامة على الجذر
  // عشان الشريط اللي فوق يبقى بورق الصفحة بدل ما النص يتقرا مع أيقونات النظام.
  useEffect(() => {
    const sync = () => {
      document.documentElement.classList.toggle('is-scrolled', window.scrollY > 4);
    };
    sync();
    window.addEventListener('scroll', sync, { passive: true });
    return () => window.removeEventListener('scroll', sync);
  }, [routeKey(route)]);

  // الضغط المطول في التطبيق مابيفتحش قائمة الويب الافتراضية؛ القارئ بس
  // (المزامير) وخانات الكتابة بيسيبوها، عشان التحديد والنسخ يفضلوا شغالين.
  useEffect(() => {
    const onContextMenu = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('input, textarea, [contenteditable="true"]')) return;
      event.preventDefault();
    };
    document.addEventListener('contextmenu', onContextMenu);
    return () => document.removeEventListener('contextmenu', onContextMenu);
  }, []);

  // الصفحة الرئيسية والإعدادات تبدأ من أعلى؛ شاشات القراءة تستعيد موضعها بنفسها.
  useEffect(() => {
    // كل شاشة بتفتح من فوق، والقارئ كمان إلا لو الرابط بيشاور على قسم معيّن.
    const deepLink = route.name === 'hour' && route.section !== undefined;
    if (route.name === 'day' || deepLink) return;
    window.scrollTo({ top: 0 });
  }, [routeKey(route), route.name]);

  // القارئ ووضع الصلاة بياخدوا الشاشة كلها؛ شريط التبويب بيختفي.
  const showNav = route.name !== 'hour';
  // القارئ وشاشة اليوم ترويستهم ثابتة وبتغطي شريط الحالة بنفسها، فمش محتاجين شريط.
  const ownStatusBar = route.name === 'hour' || route.name === 'day';

  if (!hydrated) {
    return <div className="boot" aria-busy="true" aria-label={t('appLoading')} />;
  }

  return (
    <main className={`app${showNav ? ' app--nav' : ''}${route.name === 'home' ? ' app--home' : ''}`}>
      {ownStatusBar ? null : <div className="status-scrim" aria-hidden="true" />}
      {/* مفتاح على المسار: كل انتقال بيدخل بأنيميشن بدل قطع جاف. */}
      <div className="stage" key={routeKey(route)}>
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
      {route.name === 'verses' ? <VerseArchiveScreen /> : null}
      {route.name === 'index' ? <IndexScreen /> : null}
      {route.name === 'search' ? <SearchScreen /> : null}
      {route.name === 'plan' ? <PlanScreen /> : null}
      {route.name === 'year' ? <YearScreen /> : null}
      {route.name === 'psalms' ? <PsalmPlanScreen /> : null}
      {route.name === 'memorize' ? <MemorizeScreen /> : null}
      {route.name === 'fasts' ? <FastScreen /> : null}
      {route.name === 'tasbeha' ? <TasbehaScreen /> : null}
      {route.name === 'settings' ? <SettingsScreen verseReminderStatus={verseReminderStatus} hourReminderStatus={hourReminderStatus} /> : null}
      {route.name === 'about' ? <AboutScreen /> : null}
      </div>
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
