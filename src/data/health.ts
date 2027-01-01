import { registerPlugin } from '@capacitor/core';
import { useEffect, useSyncExternalStore } from 'react';
import { toKey, type DateKey } from '../domain/dates';
import { needsPast, readFrom } from '../domain/steps';
import { isApp } from './platform';
import { getData, saveReading, stopCounting } from './store';

/**
 * Los pasos que cuenta el móvil. Solo en la app de Android, que los lee de Health Connect (`StepsPlugin.kt`).
 * Se leen al abrir la app, al volver a ella y cada minuto mientras está en pantalla.
 */

export interface Access {
  /** `missing`: en este móvil no está Health Connect. */
  access: 'granted' | 'denied' | 'missing';
  /** Deja leer los pasos de hace más de 30 días. */
  past: boolean;
  /** El móvil cuenta pasos sin ayuda de otra app. */
  counts: boolean;
}

export interface StepsPlugin {
  status(): Promise<Access>;
  request(options: { past: boolean }): Promise<Access>;
  read(options: { from: DateKey; to: DateKey }): Promise<{ days: Record<DateKey, number> }>;
  openSettings(): Promise<void>;
}

const Steps = registerPlugin<StepsPlugin>('Steps', import.meta.env.DEV ? { web: () => import('./fakePhone').then((m) => m.fakeSteps) } : undefined);

export interface Health extends Omit<Access, 'access'> {
  /** `web`: no es la app. `unknown`: todavía no se ha preguntado. */
  access: Access['access'] | 'web' | 'unknown';
  syncedAt: Date | null;
  /** La última lectura ha fallado. */
  failed: boolean;
  /** Se ha dicho que no. Android deja de preguntar a la segunda, y entonces hay que ir a sus ajustes. */
  refused: boolean;
}

let state: Health = { access: isApp ? 'unknown' : 'web', past: false, counts: true, syncedAt: null, failed: false, refused: false };
const listeners = new Set<() => void>();
const set = (change: Partial<Health>) => {
  state = { ...state, ...change };
  listeners.forEach((listener) => listener());
};

export const useHealth = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );

const MONTH_EVERY_MS = 30 * 60_000;
/** Última vez que se leyó el mes entero. Hace falta de vez en cuando: un reloj puede tardar días en pasar sus pasos. */
let monthReadAt = 0;

/** Pregunta si se pueden leer los pasos. */
export async function checkAccess(): Promise<Health['access']> {
  try {
    const status = await Steps.status();
    set({ ...status, refused: state.refused && status.access === 'denied' });
  } catch {
    set({ failed: true });
  }
  return state.access;
}

async function sync() {
  const access = await checkAccess();
  if (access === 'denied' || access === 'missing') return stopCounting();
  const { profile, phone } = getData();
  if (access !== 'granted' || !profile) return;
  const to = toKey(new Date());
  const brief = Date.now() - monthReadAt < MONTH_EVERY_MS;
  const from = readFrom(profile.startDate, to, state.past, phone, brief);
  try {
    const { days } = await Steps.read({ from, to });
    saveReading({ from, to, days });
    if (!brief) monthReadAt = Date.now();
    set({ syncedAt: new Date(), failed: false });
  } catch {
    set({ failed: true });
  }
}

let running: Promise<void> | null = null;

/** Pone al día los pasos. Si ya se están leyendo, espera a esa lectura. */
export function syncSteps(): Promise<void> {
  running ??= sync().finally(() => {
    running = null;
  });
  return running;
}

/** Abre la pantalla de permisos de Android y, si se da el permiso, lee los pasos. */
export async function allowSteps(): Promise<boolean> {
  const { profile } = getData();
  try {
    const status = await Steps.request({ past: profile !== null && needsPast(profile.startDate, toKey(new Date())) });
    set({ ...status, refused: status.access === 'denied', failed: false });
  } catch {
    set({ failed: true });
  }
  monthReadAt = 0;
  if (state.access === 'granted') await syncSteps();
  return state.access === 'granted';
}

export const openHealthSettings = () => void Steps.openSettings().catch(() => set({ failed: true }));

/** Lee los pasos cada vez que cambia la hora que enseña la app: al abrirla, al volver y cada minuto. */
export function useStepSync(now: Date, startDate: DateKey) {
  useEffect(() => {
    // Con la app en segundo plano, Android no deja leer.
    if (isApp && document.visibilityState === 'visible') void syncSteps();
  }, [now, startDate]);
}
