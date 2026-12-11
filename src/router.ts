import { isHourId, type HourId } from './core';

export type Route =
  | { name: 'home' }
  | { name: 'hour'; hourId: HourId }
  | { name: 'today' }
  | { name: 'search' }
  | { name: 'plan' }
  | { name: 'settings' }
  | { name: 'about' };

/** توجيه بالـ hash: يعمل في الويب وفي Capacitor بدون إعداد سيرفر. */
export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#\/?/, '').replace(/\/+$/, '');
  if (path === '') return { name: 'home' };
  if (path === 'today') return { name: 'today' };
  if (path === 'search') return { name: 'search' };
  if (path === 'plan') return { name: 'plan' };
  if (path === 'settings') return { name: 'settings' };
  if (path === 'about') return { name: 'about' };

  const [segment, value] = path.split('/');
  if (segment === 'hour' && isHourId(value)) return { name: 'hour', hourId: value };
  return { name: 'home' };
}

export function routeToHash(route: Route): string {
  switch (route.name) {
    case 'home':
      return '#/';
    case 'hour':
      return `#/hour/${route.hourId}`;
    case 'today':
      return '#/today';
    case 'search':
      return '#/search';
    case 'plan':
      return '#/plan';
    case 'settings':
      return '#/settings';
    case 'about':
      return '#/about';
  }
}

export function navigate(route: Route): void {
  const hash = routeToHash(route);
  if (window.location.hash === hash) return;
  window.location.hash = hash;
}

export function routeKey(route: Route): string {
  return route.name === 'hour' ? `hour:${route.hourId}` : route.name;
}
