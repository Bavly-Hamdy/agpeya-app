import { isHourId, type HourId } from './core';

export type Route =
  | { name: 'home' }
  | { name: 'hour'; hourId: HourId; section?: number; mark?: string }
  | { name: 'day' }
  | { name: 'favorites' }
  | { name: 'today' }
  | { name: 'verses' }
  | { name: 'search' }
  | { name: 'index' }
  | { name: 'plan' }
  | { name: 'year' }
  | { name: 'psalms' }
  | { name: 'memorize' }
  | { name: 'fasts' }
  | { name: 'settings' }
  | { name: 'about' }
  | { name: 'prayers' }
  | { name: 'tasbeha' }
  | { name: 'license' }
  | { name: 'policy' }
  | { name: 'data' }
  | { name: 'copyright' };

/** توجيه بالـ hash: يعمل في الويب وفي Capacitor بدون إعداد سيرفر. */
export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/, '').replace(/\/+$/, '');
  if (path === '') return { name: 'home' };
  if (path === 'today') return { name: 'today' };
  if (path === 'verses') return { name: 'verses' };
  if (path === 'search') return { name: 'search' };
  if (path === 'index') return { name: 'index' };
  if (path === 'plan') return { name: 'plan' };
  if (path === 'year') return { name: 'year' };
  if (path === 'psalms') return { name: 'psalms' };
  if (path === 'memorize') return { name: 'memorize' };
  if (path === 'fasts') return { name: 'fasts' };
  if (path === 'settings') return { name: 'settings' };
  if (path === 'about') return { name: 'about' };
  if (path === 'prayers') return { name: 'prayers' };
  if (path === 'tasbeha') return { name: 'tasbeha' };
  if (path === 'license') return { name: 'license' };
  if (path === 'policy') return { name: 'policy' };
  if (path === 'data') return { name: 'data' };
  if (path === 'copyright') return { name: 'copyright' };
  if (path === 'day') return { name: 'day' };
  if (path === 'favorites') return { name: 'favorites' };

  const [segment, value, sectionValue, markValue] = path.split('/');
  if (segment === 'hour' && isHourId(value)) {
    const section = Number(sectionValue);
    const mark = markValue ? decodeURIComponent(markValue) : undefined;
    // القسم في المسار ١-based زي ما بيظهر في القارئ، والتخزين 0-based.
    if (Number.isFinite(section) && section >= 1) {
      return { name: 'hour', hourId: value, section: Math.floor(section) - 1, mark };
    }
    return { name: 'hour', hourId: value };
  }
  return { name: 'home' };
}

export function routeToHash(route: Route): string {
  switch (route.name) {
    case 'home':
      return '#/';
    case 'hour':
      if (route.section === undefined) return `#/hour/${route.hourId}`;
      return route.mark
        ? `#/hour/${route.hourId}/${route.section + 1}/${encodeURIComponent(route.mark)}`
        : `#/hour/${route.hourId}/${route.section + 1}`;
    case 'day':
      return '#/day';
    case 'favorites':
      return '#/favorites';
    case 'memorize':
      return '#/memorize';
    case 'fasts':
      return '#/fasts';
    case 'today':
      return '#/today';
    case 'index':
      return '#/index';
    case 'verses':
      return '#/verses';
    case 'search':
      return '#/search';
    case 'plan':
      return '#/plan';
    case 'year':
      return '#/year';
    case 'psalms':
      return '#/psalms';
    case 'settings':
      return '#/settings';
    case 'about':
      return '#/about';
    case 'prayers':
      return '#/prayers';
    case 'tasbeha':
      return '#/tasbeha';
    case 'license':
      return '#/license';
    case 'policy':
      return '#/policy';
    case 'data':
      return '#/data';
    case 'copyright':
      return '#/copyright';
  }
}

export function navigate(route: Route): void {
  const hash = routeToHash(route);
  if (window.location.hash === hash) return;
  window.location.hash = hash;
}

/**
 * رجوع خطوة واحدة جوه التطبيق: لو المستخدم وصل من صفحة تانية بيرجع لها،
 * ولو مفيش تاريخ بيروح للصفحة الرئيسية. زرار الموبايل والسهم بيستخدموا نفس المنطق.
 */
export function goBack(): void {
  if (window.history.length > 1) {
    window.history.back();
    return;
  }
  navigate({ name: 'home' });
}

export function routeKey(route: Route): string {
  if (route.name === 'hour') return `hour:${route.hourId}:${route.section ?? ''}:${route.mark ?? ''}`;
  return route.name;
}
