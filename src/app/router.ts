import { useSyncExternalStore } from 'react';

/** Rutas con almohadilla: funcionan igual en GitHub Pages y dentro de la app. */
export const ROUTES = ['camino', 'mapa', 'diario', 'retos', 'datos', 'ajustes'] as const;
export type Route = (typeof ROUTES)[number];

export const route = (): Route => {
  const name = location.hash.replace(/^#\/?/, '');
  return (ROUTES as readonly string[]).includes(name) ? (name as Route) : 'camino';
};

const subscribe = (listener: () => void) => {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
};

export const href = (to: Route) => `#/${to}`;
export const useRoute = () => useSyncExternalStore(subscribe, route);
export const go = (to: Route) => {
  location.hash = href(to);
};
