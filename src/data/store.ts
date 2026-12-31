import { useSyncExternalStore } from 'react';
import { isDateKey, toKey, type DateKey } from '../domain/dates';
import { estimateStride, type DayLog } from '../domain/journey';
import { isCloak, type CloakId } from './cloaks';
import { isId, NAME_MAX, newId, parseCompanion, type Companion } from './invite';

/** Datos de la persona. Se guardan solo en este dispositivo. */

export interface Profile {
  /** Identifica a esta persona en los enlaces que comparte. Es aleatorio y no dice nada de ella. */
  id: string;
  name: string;
  cloak: CloakId;
  heightCm: number;
  /** Zancada medida a mano; si es null, se estima con la altura. */
  strideCm: number | null;
  goal: number;
  startDate: DateKey;
  /** Decide qué sucesos aparecen en el viaje. */
  seed: number;
}

export interface Note {
  id: string;
  date: DateKey;
  km: number;
  text: string;
}

export interface AppData {
  version: 1;
  profile: Profile | null;
  days: DayLog;
  notes: Note[];
  /** Amigos y familia, con la posición que mandaron por última vez. */
  companions: Companion[];
  /** Último kilómetro que se ha visto en pantalla: desde ahí se anima el avance. Es −1 hasta que se enseña el comienzo. */
  seenKm: number;
}

export const LIMITS = {
  height: [100, 230],
  stride: [30, 130],
  goal: [1000, 50_000],
  steps: [0, 150_000],
  name: NAME_MAX,
  note: 1000,
} as const;

const KEY = 'walk-of-the-rings';
const EMPTY: AppData = { version: 1, profile: null, days: {}, notes: [], companions: [], seenKm: 0 };

const within = (value: unknown, [min, max]: readonly [number, number]): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max;

function parseProfile(raw: unknown): Profile | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const p = raw as Record<string, unknown>;
  if (typeof p.name !== 'string' || !within(p.heightCm, LIMITS.height) || !isDateKey(p.startDate)) return null;
  return {
    id: isId(p.id) ? p.id : newId(),
    name: p.name.trim().slice(0, LIMITS.name),
    cloak: isCloak(p.cloak) ? p.cloak : 'arcilla',
    heightCm: p.heightCm,
    strideCm: within(p.strideCm, LIMITS.stride) ? p.strideCm : null,
    goal: within(p.goal, LIMITS.goal) ? Math.round(p.goal) : 8000,
    startDate: p.startDate,
    seed: typeof p.seed === 'number' && Number.isInteger(p.seed) ? p.seed : 1,
  };
}

/** Comprueba unos datos leídos de fuera. Devuelve null si no son de esta app. */
export function parseData(raw: unknown): AppData | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const data = raw as Record<string, unknown>;
  if (data.version !== 1) return null;
  const profile = parseProfile(data.profile);
  if (data.profile !== null && !profile) return null;

  const days: DayLog = {};
  if (typeof data.days === 'object' && data.days !== null) {
    for (const [date, value] of Object.entries(data.days)) {
      const record = value as { steps?: unknown; source?: unknown } | null;
      if (!isDateKey(date) || !record || !within(record.steps, LIMITS.steps) || record.steps === 0) continue;
      days[date] = { steps: Math.round(record.steps), source: record.source === 'health' ? 'health' : 'manual' };
    }
  }

  const notes: Note[] = [];
  if (Array.isArray(data.notes)) {
    for (const n of data.notes as Partial<Note>[]) {
      if (!n || typeof n.id !== 'string' || typeof n.text !== 'string' || !isDateKey(n.date) || typeof n.km !== 'number') continue;
      notes.push({ id: n.id, date: n.date, km: n.km, text: n.text.slice(0, LIMITS.note) });
    }
  }

  const companions = new Map<string, Companion>();
  if (Array.isArray(data.companions)) {
    for (const raw of data.companions) {
      const companion = parseCompanion(raw);
      if (companion && companion.id !== profile?.id) companions.set(companion.id, companion);
    }
  }

  const seenKm = typeof data.seenKm === 'number' && data.seenKm >= -1 ? data.seenKm : 0;
  return { version: 1, profile, days, notes, companions: [...companions.values()], seenKm };
}

function parseText(text: string): AppData | null {
  try {
    return parseData(JSON.parse(text));
  } catch {
    return null;
  }
}

function load(): AppData {
  try {
    const text = localStorage.getItem(KEY);
    if (!text) return EMPTY;
    const data = parseText(text);
    if (data) {
      // Los datos de versiones anteriores no traen identificador: se guarda el que se acaba de crear.
      if (data.profile && !text.includes(`"id":"${data.profile.id}"`)) localStorage.setItem(KEY, JSON.stringify(data));
      return data;
    }
    // Datos ilegibles: se apartan en lugar de sobrescribirlos.
    localStorage.setItem(`${KEY}-ilegible`, text);
  } catch {
    // Sin almacenamiento se empieza de cero; al guardar se avisa.
  }
  return EMPTY;
}

let state = typeof localStorage === 'undefined' ? EMPTY : load();
let saved = true;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getData(): AppData {
  return state;
}

export function update(change: (data: AppData) => AppData) {
  state = change(state);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    saved = true;
  } catch {
    saved = false;
  }
  notify();
}

export function useData(): AppData {
  return useSyncExternalStore(subscribe, getData);
}

/** Falso si el navegador no ha dejado guardar el último cambio. */
export function useSaved(): boolean {
  return useSyncExternalStore(subscribe, () => saved);
}

if (typeof window !== 'undefined') {
  // Otra pestaña ha cambiado los datos.
  window.addEventListener('storage', (event) => {
    if (event.key !== KEY) return;
    state = load();
    notify();
  });
}

export function createProfile(input: { name: string; cloak: CloakId; heightCm: number }) {
  update(() => ({
    ...EMPTY,
    seenKm: -1,
    profile: { ...input, id: newId(), name: input.name.trim(), strideCm: null, goal: 8000, startDate: toKey(new Date()), seed: Math.floor(Math.random() * 1_000_000) },
  }));
}

export function updateProfile(change: Partial<Profile>) {
  update((data) => (data.profile ? { ...data, profile: { ...data.profile, ...change } } : data));
}

/** Guarda el total de pasos de un día. Con 0 se borra la anotación. */
export function setSteps(date: DateKey, steps: number) {
  update((data) => {
    const days = { ...data.days };
    if (steps > 0) days[date] = { steps, source: 'manual' };
    else delete days[date];
    return { ...data, days };
  });
}

export function markSeen(km: number) {
  if (state.seenKm !== km) update((data) => ({ ...data, seenKm: km }));
}

export function addNote(note: Omit<Note, 'id'>) {
  update((data) => ({ ...data, notes: [...data.notes, { ...note, id: crypto.randomUUID() }] }));
}

export function editNote(id: string, text: string) {
  update((data) => ({ ...data, notes: data.notes.map((n) => (n.id === id ? { ...n, text } : n)) }));
}

export function deleteNote(id: string) {
  update((data) => ({ ...data, notes: data.notes.filter((n) => n.id !== id) }));
}

/** Añade a alguien o pone al día su posición. Un enlace antiguo no pisa uno más reciente. */
export function saveCompanion(companion: Companion) {
  update((data) => {
    const known = data.companions.find((c) => c.id === companion.id);
    if (known && known.updatedAt > companion.updatedAt) return data;
    const companions = known ? data.companions.map((c) => (c === known ? companion : c)) : [...data.companions, companion];
    return { ...data, companions };
  });
}

export function removeCompanion(id: string) {
  update((data) => ({ ...data, companions: data.companions.filter((c) => c.id !== id) }));
}

export function replaceData(data: AppData) {
  update(() => data);
}

export function eraseAll() {
  update(() => EMPTY);
}

export const strideOf = (profile: Profile) => profile.strideCm ?? estimateStride(profile.heightCm);
