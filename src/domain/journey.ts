import { addDays, daysBetween, type DateKey } from './dates';
import { PLACES, ROUTE_KM, stageAt, stageIndexAt, type Place, type Stage } from './route';

export interface DayRecord {
  steps: number;
  /** De dónde salen los pasos. En la web, siempre a mano. */
  source: 'manual' | 'health';
}

export type DayLog = Record<DateKey, DayRecord>;

export interface Arrival {
  place: Place;
  date: DateKey;
}

export interface Journey {
  totalSteps: number;
  /** Distancia andada en total; puede pasar del final de la ruta. */
  walkedKm: number;
  /** Posición en la ruta, sin pasar del final. */
  km: number;
  fraction: number;
  finished: boolean;
  stage: Stage;
  stageIndex: number;
  previousPlace: Place;
  nextPlace: Place | null;
  /** Próximo lugar conocido, para dar un objetivo a medio plazo. */
  nextLandmark: Place | null;
  arrivals: Arrival[];
}

const STRIDE_BY_HEIGHT = 0.414;

/** Zancada estimada a partir de la altura, en centímetros. */
export function estimateStride(heightCm: number): number {
  return Math.round(heightCm * STRIDE_BY_HEIGHT);
}

export function stepsToKm(steps: number, strideCm: number): number {
  return (steps * strideCm) / 100_000;
}

export function kmToSteps(km: number, strideCm: number): number {
  return Math.ceil((km * 100_000) / strideCm);
}

export function sortedDays(log: DayLog): DateKey[] {
  return Object.keys(log).sort();
}

export function buildJourney(log: DayLog, strideCm: number, startDate: DateKey): Journey {
  const arrivals: Arrival[] = [{ place: PLACES[0], date: startDate }];
  let next = 1;
  let totalSteps = 0;

  for (const date of sortedDays(log)) {
    if (date < startDate) continue;
    totalSteps += log[date].steps;
    const reached = stepsToKm(totalSteps, strideCm);
    while (next < PLACES.length && PLACES[next].km <= reached) {
      arrivals.push({ place: PLACES[next], date });
      next += 1;
    }
  }

  const walkedKm = stepsToKm(totalSteps, strideCm);
  const km = Math.min(walkedKm, ROUTE_KM);

  return {
    totalSteps,
    walkedKm,
    km,
    fraction: km / ROUTE_KM,
    finished: walkedKm >= ROUTE_KM,
    stage: stageAt(km),
    stageIndex: stageIndexAt(km),
    previousPlace: PLACES[next - 1],
    nextPlace: PLACES[next] ?? null,
    nextLandmark: PLACES.slice(next).find((p) => p.kind === 'place') ?? null,
    arrivals,
  };
}

/** Día en que se alcanzó cada una de las distancias pedidas (en orden ascendente). */
export function datesAtKm(log: DayLog, strideCm: number, startDate: DateKey, targets: number[]): (DateKey | null)[] {
  const result: (DateKey | null)[] = targets.map(() => null);
  let index = 0;
  let steps = 0;
  for (const date of sortedDays(log)) {
    if (date < startDate) continue;
    steps += log[date].steps;
    const km = stepsToKm(steps, strideCm);
    while (index < targets.length && targets[index] <= km) {
      result[index] = date;
      index += 1;
    }
  }
  return result;
}

/** Media diaria de pasos de los últimos `window` días completos; hoy no cuenta porque aún no ha acabado. */
export function dailyAverage(log: DayLog, startDate: DateKey, today: DateKey, window = 28): number | null {
  const available = daysBetween(startDate, today);
  const days = Math.min(window, available);
  if (days < 1) return null;
  let steps = 0;
  for (let i = 1; i <= days; i += 1) steps += log[addDays(today, -i)]?.steps ?? 0;
  return steps / days;
}

/** Fecha estimada de llegada al final con el ritmo reciente. Hacen falta al menos tres días completos. */
export function estimateArrival(log: DayLog, strideCm: number, startDate: DateKey, today: DateKey): DateKey | null {
  if (daysBetween(startDate, today) < 3) return null;
  const average = dailyAverage(log, startDate, today);
  if (!average) return null;
  const { km, finished } = buildJourney(log, strideCm, startDate);
  if (finished) return null;
  const days = Math.ceil((ROUTE_KM - km) / stepsToKm(average, strideCm));
  return days > 36_500 ? null : addDays(today, days);
}
