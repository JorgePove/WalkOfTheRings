import { daysBetween, fromKey, type DateKey } from './dates';

const grouping = { useGrouping: 'always' } as unknown as Intl.NumberFormatOptions;
const whole = new Intl.NumberFormat('es-ES', { ...grouping, maximumFractionDigits: 0 });
const tenth = new Intl.NumberFormat('es-ES', { ...grouping, minimumFractionDigits: 1, maximumFractionDigits: 1 });
const upToTenth = new Intl.NumberFormat('es-ES', { ...grouping, maximumFractionDigits: 1 });

export const formatInt = (n: number) => whole.format(n);

/** Kilómetros: con un decimal hasta 100, si hace falta, y sin decimales a partir de ahí. */
export const formatKm = (km: number) => (km < 99.95 ? upToTenth.format(km) : whole.format(km));
/** Lo mismo para una columna: siempre con el decimal, para que las cifras queden alineadas. */
export const formatKmCell = (km: number) => (km < 99.95 ? tenth.format(km) : whole.format(km));

export const formatPercent = (fraction: number) => `${fraction > 0 && fraction < 0.1 ? tenth.format(fraction * 100) : whole.format(Math.floor(fraction * 100))} %`;

const dayMonth = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });
const dayMonthYear = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
const longDate = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
const monthYear = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' });
const shortMonth = new Intl.DateTimeFormat('es-ES', { month: 'short' });

export const formatDay = (key: DateKey) => dayMonth.format(fromKey(key));
export const formatFullDay = (key: DateKey) => dayMonthYear.format(fromKey(key));
export const formatLongDay = (key: DateKey) => longDate.format(fromKey(key));
export const formatMonth = (key: DateKey) => monthYear.format(fromKey(key));
export const formatShortMonth = (key: DateKey) => shortMonth.format(fromKey(key)).replace('.', '');
export const weekdayLetter = (key: DateKey) => 'DLMXJVS'[fromKey(key).getDay()];

export function relativeDay(key: DateKey, today: DateKey): string {
  const days = daysBetween(key, today);
  if (days === 0) return 'hoy';
  if (days === 1) return 'ayer';
  if (days > 1 && days < 7) return `hace ${days} días`;
  return formatFullDay(key);
}

export const plural = (n: number, one: string, many: string) => `${formatInt(n)} ${n === 1 ? one : many}`;
