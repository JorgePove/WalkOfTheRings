import { useSyncExternalStore } from 'react';
import { isDateKey, toKey, type DateKey } from '../domain/dates';
import { estimateStride } from '../domain/journey';
import { addReading, MAX_STEPS, settle, type DayRecord, type PhoneSteps, type StepBook } from '../domain/steps';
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

export interface AppData extends StepBook {
  version: 1;
  profile: Profile | null;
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
  steps: [0, MAX_STEPS],
  name: NAME_MAX,
  note: 1000,
} as const;

const KEY = 'walk-of-the-rings';

/** En la app, el viaje va a un archivo (`TripFile.kt`): el navegador tarda unos segundos en llevar al disco lo que guarda una página. */
const file = typeof window === 'undefined' ? undefined : (window as { AndroidTrip?: { load(): string | null; save(text: string): void } }).AndroidTrip;
const readText = () => (file ? file.load() : localStorage.getItem(KEY));
const writeText = (text: string) => (file ? file.save(text) : localStorage.setItem(KEY, text));

const EMPTY: AppData = { version: 1, profile: null, days: {}, phone: null, notes: [], companions: [], seenKm: 0 };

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

const isSteps = (value: unknown): value is number => within(value, LIMITS.steps) && value > 0;

function parsePhone(raw: unknown): PhoneSteps | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { from, to, days } = raw as Record<string, unknown>;
  if (!isDateKey(from) || !isDateKey(to) || typeof days !== 'object' || days === null) return null;
  return { from, to, days: Object.fromEntries(Object.entries(days).filter(([date, steps]) => isDateKey(date) && isSteps(steps))) };
}

/** Comprueba unos datos leídos de fuera. Devuelve null si no son de esta app. */
export function parseData(raw: unknown): AppData | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const data = raw as Record<string, unknown>;
  if (data.version !== 1) return null;
  const profile = parseProfile(data.profile);
  if (data.profile !== null && !profile) return null;

  const days: Record<DateKey, DayRecord> = {};
  if (typeof data.days === 'object' && data.days !== null) {
    for (const [date, value] of Object.entries(data.days)) {
      const record = value as { steps?: unknown; source?: unknown } | null;
      if (!isDateKey(date) || !record || !isSteps(record.steps)) continue;
      days[date] = { steps: Math.round(record.steps), source: record.source === 'extra' ? 'extra' : 'manual' };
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
  return { version: 1, profile, days, phone: parsePhone(data.phone), notes, companions: [...companions.values()], seenKm };
}

/** Lee el texto de una copia de seguridad. Devuelve null si no lo es. */
export function parseBackup(text: string): AppData | null {
  const data = parseText(text);
  return data?.profile ? data : null;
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
    const text = readText();
    if (!text) return EMPTY;
    const data = parseText(text);
    if (data) {
      // Los datos de versiones anteriores no traen identificador: se guarda el que se acaba de crear.
      if (data.profile && !text.includes(`"id":"${data.profile.id}"`)) writeText(JSON.stringify(data));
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
  const next = change(state);
  if (next === state) return;
  state = next;
  try {
    writeText(JSON.stringify(state));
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

/** Guarda lo escrito a mano para un día: el total o, si los pasos los cuenta el móvil, lo que se ha andado sin él. Con 0 se borra. */
export function setSteps(date: DateKey, steps: number) {
  update((data) => {
    const days = { ...data.days };
    if (steps > 0) days[date] = { steps, source: data.phone ? 'extra' : 'manual' };
    else delete days[date];
    return { ...data, days };
  });
}

const sameDays = (a: PhoneSteps, b: PhoneSteps) => Object.entries(a.days).every(([date, steps]) => b.days[date] === steps);

/** Guarda lo que ha contado el móvil. */
export function saveReading(reading: PhoneSteps) {
  const days: PhoneSteps['days'] = {};
  for (const [date, steps] of Object.entries(reading.days)) days[date] = Math.min(MAX_STEPS, Math.round(steps));
  update((data) => {
    const book = addReading(data, { ...reading, days });
    // Se lee cada minuto: si no hay nada nuevo, no se vuelve a guardar todo.
    const same = data.phone && book.phone!.from === data.phone.from && book.phone!.to === data.phone.to && sameDays(book.phone!, data.phone);
    return same ? data : { ...data, ...book };
  });
}

/** Ya no se pueden leer los pasos del móvil. Lo que había contado se conserva. */
export function stopCounting() {
  update((data) => (data.phone ? { ...data, ...settle(data) } : data));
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

/** Cambia todo por lo que trae una copia. Lo que contó otro móvil queda como escrito a mano, y este empieza a contar desde aquí. */
export function replaceData(data: AppData) {
  update(() => ({ ...data, ...settle(data) }));
}

export function eraseAll() {
  update(() => EMPTY);
}

export const strideOf = (profile: Profile) => profile.strideCm ?? estimateStride(profile.heightCm);
