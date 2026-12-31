import { useSyncExternalStore } from 'react';

/** Rutas con almohadilla: funcionan igual en GitHub Pages y dentro del APK, y el botón Atrás de Android las respeta. */
export const ROUTES = ['camino', 'mapa', 'diario', 'retos', 'datos', 'ajustes'] as const;
export type Route = (typeof ROUTES)[number];

const read = (): Route => {
  const name = location.hash.replace(/^#\/?/, '');
  return (ROUTES as readonly string[]).includes(name) ? (name as Route) : 'camino';
};

const subscribe = (listener: () => void) => {
  window.addEventListener('hashchange', listener);
  return () => window.removeEventListener('hashchange', listener);
};

export const href = (route: Route) => `#/${route}`;
export const useRoute = () => useSyncExternalStore(subscribe, read);
export const go = (route: Route) => {
  location.hash = href(route);
};
