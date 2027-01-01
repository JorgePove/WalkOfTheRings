import { addDays, type DateKey } from './dates';
import type { DayLog } from './journey';

/** Cómo se juntan los pasos que cuenta el móvil con los que se escriben a mano. */

export interface DayRecord {
  steps: number;
  /** `manual`: el total del día. `extra`: lo que se ha andado sin el móvil encima, que se suma a lo que cuente él. */
  source: 'manual' | 'extra';
}

/** Pasos contados por el móvil, y entre qué fechas se han leído. */
export interface PhoneSteps {
  from: DateKey;
  to: DateKey;
  days: Record<DateKey, number>;
}

export interface StepBook {
  /** Lo escrito a mano. */
  days: Record<DateKey, DayRecord>;
  /** Es null si los pasos no se leen del móvil: en la web, o sin permiso. */
  phone: PhoneSteps | null;
}

/** Tope de pasos de un día. Por encima, seguro que es un error. */
export const MAX_STEPS = 150_000;

/** Sin un permiso especial, Health Connect solo enseña los pasos desde 30 días antes de dar el permiso. */
const MONTH = 30;

const earlier = (a: DateKey, b: DateKey) => (a < b ? a : b);
const later = (a: DateKey, b: DateKey) => (a > b ? a : b);

/** Total de cada día. Si alguien escribió el total y el móvil también lo cuenta, vale el mayor: son los mismos pasos. */
export function dayTotals({ days, phone }: StepBook): DayLog {
  const log: DayLog = { ...days };
  for (const [date, counted] of Object.entries(phone?.days ?? {})) {
    const own = days[date];
    const steps = own?.source === 'extra' ? own.steps + counted : Math.max(own?.steps ?? 0, counted);
    log[date] = { steps: Math.min(MAX_STEPS, steps) };
  }
  return log;
}

/** Lo que se ha andado un día sin el móvil encima. */
export function extraSteps(book: StepBook, date: DateKey): number {
  return (dayTotals(book)[date]?.steps ?? 0) - (book.phone?.days[date] ?? 0);
}

/** Deja de depender del móvil: cada día se queda con su total, como si se hubiera escrito a mano. */
export function settle(book: StepBook): StepBook {
  const days: StepBook['days'] = {};
  for (const [date, { steps }] of Object.entries(dayTotals(book))) days[date] = { steps, source: 'manual' };
  return { days, phone: null };
}

/** Apunta una lectura del móvil, que siempre llega hasta hoy. */
export function addReading(book: StepBook, reading: PhoneSteps): StepBook {
  const today = reading.to;
  const days = { ...book.days };
  const counted = { ...book.phone?.days };
  // Un cero quiere decir «sin datos»: no borra lo que ya se sabía de ese día.
  for (const [date, steps] of Object.entries(reading.days)) if (steps > 0) counted[date] = steps;

  // Lo que se escribió hoy antes de dar el permiso es de antes de que el móvil empezara a contar: lo que cuente ahora se suma.
  if (!book.phone && days[today]) {
    const before = days[today].steps - (counted[today] ?? 0);
    if (before > 0) days[today] = { steps: before, source: 'extra' };
    else delete days[today];
  }
  return { days, phone: { from: book.phone ? earlier(book.phone.from, reading.from) : reading.from, to: today, days: counted } };
}

/** El viaje empezó antes de lo que se puede leer con el permiso normal. */
export const needsPast = (startDate: DateKey, today: DateKey) => startDate < addDays(today, -MONTH);

/**
 * Primer día que hay que leer. Lo de hace más de un mes ya no cambia, así que se lee una sola vez.
 * Con `brief` se leen solo ayer y hoy: basta para los repasos de cada minuto.
 */
export function readFrom(startDate: DateKey, today: DateKey, past: boolean, known: PhoneSteps | null, brief = false): DateKey {
  const month = later(startDate, addDays(today, -MONTH));
  const first = past ? startDate : month;
  if (!known || first < known.from) return first;
  const recent = brief ? addDays(today, -1) : month;
  // Si hace tiempo que no se abre la app, se sigue por donde se quedó.
  return later(startDate, earlier(known.to, recent));
}
