import { describe, expect, it } from 'vitest';
import { decodeInvite, encodeInvite, isId, newId, readInvite, type Companion } from './invite';

const ana: Companion = { id: 'abc123def456', name: 'Ana Núñez 🌿', cloak: 'musgo', km: 231.4, updatedAt: '2026-12-31' };
const code = (raw: unknown) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(raw))));

describe('enlaces para compartir', () => {
  it('ida y vuelta, con tildes y emojis', () => {
    expect(decodeInvite(encodeInvite(ana))).toEqual(ana);
    expect(encodeInvite(ana)).toMatch(/^[\w-]+$/);
  });

  it('lee el código suelto, el enlace o el mensaje entero', () => {
    const link = `https://ejemplo.test/app/#/unirse/${encodeInvite(ana)}`;
    for (const text of [encodeInvite(ana), link, `  ${link} `, `¡Sígueme en el mapa! ${link}\nun abrazo`]) expect(readInvite(text)).toEqual(ana);
  });

  it('rechaza lo que no es una invitación', () => {
    for (const text of ['', 'hola', 'https://ejemplo.test/', '####', 'a'.repeat(900), code({ name: 'Ana' }), code([2, ana.id, 'Ana', 'musgo', 3, '2026-12-31'])]) {
      expect(readInvite(text)).toBeNull();
    }
  });

  it('rechaza valores imposibles y corrige los dudosos', () => {
    const make = (change: Partial<Record<keyof Companion, unknown>>) => {
      const { id, name, cloak, km, updatedAt } = { ...ana, ...change };
      return decodeInvite(code([1, id, name, cloak, km, updatedAt]));
    };
    expect(make({ id: '<script>' })).toBeNull();
    expect(make({ km: -4 })).toBeNull();
    expect(make({ km: '12' })).toBeNull();
    expect(make({ name: ' \u202e\u0007 ' })).toBeNull();
    expect(make({ updatedAt: '2026-02-31' })).toBeNull();
    expect(make({ km: 99_999 })?.km).toBe(2863);
    expect(make({ cloak: 'arcoíris' })?.cloak).toBe('niebla');
    expect(make({ name: `An\u202ea${'x'.repeat(80)}` })?.name).toBe(`Ana${'x'.repeat(21)}`);
  });

  it('los identificadores nuevos son válidos y distintos', () => {
    const ids = Array.from({ length: 200 }, newId);
    expect(ids.every(isId)).toBe(true);
    expect(new Set(ids).size).toBe(200);
  });
});
