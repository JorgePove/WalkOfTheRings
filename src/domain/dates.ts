/** Día del calendario local, en formato AAAA-MM-DD. Se ordena bien como texto. */
export type DateKey = string;

const DAY_MS = 86_400_000;

export function toKey(date: Date): DateKey {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Mediodía local de ese día: así los cambios de hora no lo mueven de fecha. */
export function fromKey(key: DateKey): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function isDateKey(value: unknown): value is DateKey {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && toKey(fromKey(value)) === value;
}

export function addDays(key: DateKey, days: number): DateKey {
  const date = fromKey(key);
  date.setDate(date.getDate() + days);
  return toKey(date);
}

/** Días que van de `from` a `to` (0 si es el mismo día). */
export function daysBetween(from: DateKey, to: DateKey): number {
  return Math.round((fromKey(to).getTime() - fromKey(from).getTime()) / DAY_MS);
}

/** Lunes de la semana a la que pertenece el día. */
export function weekStart(key: DateKey): DateKey {
  const weekday = (fromKey(key).getDay() + 6) % 7;
  return addDays(key, -weekday);
}

export function monthStart(key: DateKey): DateKey {
  return `${key.slice(0, 7)}-01`;
}

export function addMonths(key: DateKey, months: number): DateKey {
  const [y, m] = key.split('-').map(Number);
  return toKey(new Date(y, m - 1 + months, 1, 12));
}
