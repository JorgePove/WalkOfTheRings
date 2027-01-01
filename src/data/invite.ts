import { isDateKey, type DateKey } from '../domain/dates';
import { ROUTE_KM } from '../domain/route';
import { isCloak, type CloakId } from './cloaks';
import { isApp, WEB_URL } from './platform';

/** Alguien con quien se comparte el viaje: su posición la última vez que mandó su enlace. */
export interface Companion {
  id: string;
  name: string;
  cloak: CloakId;
  km: number;
  updatedAt: DateKey;
}

export const NAME_MAX = 24;
const ID = /^[a-z0-9-]{6,40}$/;
const FORMAT = 1;

export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), (byte) => (byte % 36).toString(36)).join('');
export const isId = (value: unknown): value is string => typeof value === 'string' && ID.test(value);

/** Comprueba una posición leída de fuera, venga de un enlace o de una copia de seguridad. */
export function parseCompanion(raw: unknown): Companion | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const { id, name, cloak, km, updatedAt } = raw as Record<string, unknown>;
  if (!isId(id) || typeof name !== 'string' || typeof km !== 'number' || !Number.isFinite(km) || km < 0 || !isDateKey(updatedAt)) return null;
  // Sin caracteres de control ni marcas invisibles que alteren cómo se lee el nombre.
  const clean = name.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim().slice(0, NAME_MAX);
  if (!clean) return null;
  return { id, name: clean, cloak: isCloak(cloak) ? cloak : 'niebla', km: Math.min(ROUTE_KM, Math.round(km * 10) / 10), updatedAt };
}

/** Posición resumida en un texto que cabe en un enlace. */
export function encodeInvite({ id, name, cloak, km, updatedAt }: Companion): string {
  const bytes = new TextEncoder().encode(JSON.stringify([FORMAT, id, name, cloak, Math.round(km * 10) / 10, updatedAt]));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decodeInvite(code: string): Companion | null {
  if (code.length > 400) return null;
  try {
    const bytes = Uint8Array.from(atob(code.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    const raw: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (!Array.isArray(raw) || raw[0] !== FORMAT) return null;
    const [, id, name, cloak, km, updatedAt] = raw;
    return parseCompanion({ id, name, cloak, km, updatedAt });
  } catch {
    return null;
  }
}

const LINK = /#\/unirse\/([\w-]+)/;

/** Saca la posición de un enlace completo, de un mensaje que lo contenga o del código suelto. */
export function readInvite(text: string): Companion | null {
  const code = LINK.exec(text)?.[1] ?? text.trim();
  return /^[\w-]+$/.test(code) ? decodeInvite(code) : null;
}

/** Enlace que se puede abrir en cualquier sitio: dentro de la app, la dirección propia no sirve fuera. */
export const inviteUrl = (me: Companion) => `${isApp ? WEB_URL : location.origin + location.pathname}#/unirse/${encodeInvite(me)}`;
