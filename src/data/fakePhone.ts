import { addDays, type DateKey } from '../domain/dates';
import { hash } from '../domain/random';
import type { Access, StepsPlugin } from './health';
import type { PhonePlugin } from './phone';

/**
 * Móvil inventado para trabajar en la app desde el navegador. Solo en desarrollo, con `?app`.
 * Variantes: `&no` rechaza el permiso, `&sin` no tiene Health Connect, `&viejo` no cuenta pasos y `&roto` falla al leer.
 */

const KEY = 'walk-of-the-rings-movil';
const query = new URLSearchParams(location.search);
const access = (): Access => ({
  access: query.has('sin') ? 'missing' : localStorage.getItem(KEY) ? 'granted' : 'denied',
  past: false,
  counts: !query.has('viejo'),
});

export const fakeSteps: StepsPlugin = {
  status: async () => access(),
  request: async () => {
    if (!query.has('no')) localStorage.setItem(KEY, '1');
    return access();
  },
  read: async ({ from, to }) => {
    if (query.has('roto')) throw new Error('No se puede leer');
    const days: Record<DateKey, number> = {};
    if (query.has('viejo')) return { days };
    for (let date = from; date < to; date = addDays(date, 1)) days[date] = Math.round(3000 + hash(Number(date.replaceAll('-', '')), 5) * 9000);
    const now = new Date();
    days[to] = Math.round((now.getHours() * 60 + now.getMinutes()) * 5.5);
    return { days };
  },
  openSettings: async () => {
    if (localStorage.getItem(KEY)) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, '1');
    document.dispatchEvent(new Event('visibilitychange'));
  },
};

export const fakePhone: PhonePlugin = {
  ready: async () => undefined,
  share: async ({ text }) => console.info(`Compartir: ${text}`),
  save: async ({ name }) => {
    console.info(`Guardar ${name}`);
    return { saved: true };
  },
};
