import { useSyncExternalStore } from 'react';
import { addDays, type DateKey } from '../domain/dates';
import type { Weather } from '../domain/events';
import { kmToSteps, type DayLog } from '../domain/journey';
import { hash } from '../domain/random';

/**
 * Modo de prueba: enseña la app en cualquier punto del camino con pasos inventados.
 * No se guarda y no toca los datos reales.
 */
export interface Demo {
  km: number;
  /** Hora simulada, o null para usar la real. */
  hour: number | null;
  weather: Weather | null;
}

let demo: Demo | null = null;
const listeners = new Set<() => void>();

export function setDemo(next: Demo | null) {
  demo = next;
  listeners.forEach((listener) => listener());
}

export function useDemo(): Demo | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => demo,
  );
}

/** Un registro inventado que termina hoy exactamente en el kilómetro pedido. */
export function demoLog(km: number, strideCm: number, today: DateKey): { log: DayLog; startDate: DateKey } {
  const amounts: number[] = [];
  let left = kmToSteps(km, strideCm);
  for (let i = 0; left > 0; i += 1) {
    const steps = Math.min(left, Math.round(4200 + hash(i, 77) * 8600));
    amounts.push(steps);
    left -= steps;
  }
  const startDate = addDays(today, -Math.max(0, amounts.length - 1));
  const log: DayLog = {};
  amounts.forEach((steps, i) => {
    log[addDays(startDate, i)] = { steps, source: 'manual' };
  });
  return { log, startDate };
}
