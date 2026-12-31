import { describe, expect, it } from 'vitest';
import { TRAVELERS } from '../domain/fellowship';
import type { Point } from '../domain/geometry';
import { fullNames, groupName, groupTokens, type Token } from './tokens';

const person = (id: string, name: string, at: Point = [0, 0]): Token => ({ id, name, at, km: 0, where: '', text: '' });
const cast = (id: string, at: Point = [0, 0]): Token => {
  const traveler = TRAVELERS.find((t) => t.id === id)!;
  return { ...person(id, traveler.name, at), traveler };
};
const whole = TRAVELERS.map((t) => cast(t.id));
/** Siete píxeles por letra: lo justo para medir sin navegador. */
const measure = (text: string) => text.length * 7;

describe('nombres de los grupos', () => {
  it('a solas va el nombre entero, por largo que sea', () => {
    expect(groupName([person('a', 'Marco Antonio de la Vega')])).toBe('Marco Antonio de la Vega');
    expect(groupName([cast('frodo')])).toBe('Frodo y Sam');
  });

  it('nombra a quienes caben y cuenta a los demás', () => {
    expect(groupName([person('me', 'Ana'), person('b', 'Luis')])).toBe('Ana y Luis');
    expect(groupName([person('me', 'Ana'), cast('frodo'), cast('gandalf')])).toBe('Ana y 3 más');
  });

  it('a la Comunidad junta la llama por su nombre', () => {
    expect(groupName(whole)).toBe('La Comunidad');
    expect(groupName([person('me', 'Ana'), ...whole])).toBe('Ana y la Comunidad');
  });

  it('para quien no ve el mapa los dice todos', () => {
    expect(fullNames([person('me', 'Ana'), cast('frodo')])).toBe('Ana, Frodo y Sam');
  });
});

describe('grupos en el mapa', () => {
  const far = [person('me', 'Ana', [0, 0]), person('b', 'Luis', [30, 0])];

  it('junta a quienes se pisarían y los separa al acercarse', () => {
    expect(groupTokens(far, 0.5, measure).map((g) => g.name)).toEqual(['Ana y Luis']);
    expect(groupTokens(far, 4, measure).map((g) => g.name)).toEqual(['Ana', 'Luis']);
  });

  it('no pierde ni repite a nadie', () => {
    const all = [...far, ...whole.map((t, i) => ({ ...t, at: [i * 14, i * 9] as Point }))];
    for (const k of [0.3, 0.8, 1.5, 3]) {
      const ids = groupTokens(all, k, measure).flatMap((g) => g.tokens.map((t) => t.id));
      expect(ids.sort()).toEqual(all.map((t) => t.id).sort());
    }
  });

  it('si el nombre no cabe debajo lo pone encima', () => {
    const stacked = [person('me', 'Ana', [0, 0]), person('b', 'Luis', [0, 66])];
    expect(groupTokens(stacked, 1, measure).map((g) => g.side)).toEqual(['above', 'below']);
  });
});
