import { describe, expect, it } from 'vitest';
import { routeBetween, routePoint, SITES, WORLD } from './atlas';
import { addDays } from './dates';
import { frodoDayAt, frodoKm, LAST_DAY, storyTimeAt, trackOf, TRAVELERS, whereabouts } from './fellowship';
import { distance, pointAlong, type Point } from './geometry';
import type { DayLog } from './journey';
import { ROUTE_KM } from './route';
import { livedStories, nextStory, STORY } from './story';

const START = '2026-12-01';
const days = (...steps: number[]): DayLog =>
  Object.fromEntries(steps.map((s, i) => [addDays(START, i), { steps: s, source: 'manual' as const }]));

const inside = ([x, y]: Point) => x > WORLD.left && x < WORLD.right && y > WORLD.top && y < WORLD.bottom;

describe('mapa', () => {
  it('coloca toda la ruta dentro del papel y sin saltos', () => {
    let previous = routePoint(0);
    for (let km = 0; km <= ROUTE_KM; km += 5) {
      const at = routePoint(km);
      expect(inside(at)).toBe(true);
      // Cinco kilómetros son unas tres millas: el dibujo puede atajar curvas, pero no saltar.
      expect(distance(previous, at)).toBeLessThan(8);
      previous = at;
    }
  });

  it('no sale de la ruta con kilómetros imposibles', () => {
    expect(routePoint(-5)).toEqual(routePoint(0));
    expect(routePoint(9999)).toEqual(routePoint(ROUTE_KM));
  });

  it('un trozo de sendero empieza y acaba donde se le pide', () => {
    const piece = routeBetween(100, 400);
    expect(piece[0]).toEqual(routePoint(100));
    expect(piece.at(-1)).toEqual(routePoint(400));
  });

  it('los demás lugares caben en el papel', () => {
    Object.values(SITES).forEach((site) => expect(inside(site.at)).toBe(true));
  });

  it('avanza por una línea en proporción a su longitud', () => {
    expect(pointAlong([[0, 0], [10, 0], [10, 10]], 0.75)).toEqual([10, 5]);
    expect(pointAlong([[3, 4]], 0.5)).toEqual([3, 4]);
  });
});

describe('historia', () => {
  it('los sucesos van en orden, dentro de la ruta y sin repetirse', () => {
    expect(STORY[0].km).toBe(0);
    expect(STORY.at(-1)!.km).toBe(ROUTE_KM);
    STORY.slice(1).forEach((s, i) => expect(s.km).toBeGreaterThan(STORY[i].km));
    expect(new Set(STORY.map((s) => s.id)).size).toBe(STORY.length);
  });

  it('no hay más de 200 km sin que pase nada', () => {
    STORY.slice(1).forEach((s, i) => expect(s.km - STORY[i].km).toBeLessThanOrEqual(200));
  });

  it('se viven al pasar por su kilómetro, y el primero al salir', () => {
    const lived = livedStories(days(20_000, 20_000, 30_000), 100, START);
    expect(lived.map((s) => [s.story.id, s.date])).toEqual([
      ['herencia', START],
      ['maizal', addDays(START, 1)],
      ['verduras', addDays(START, 2)],
    ]);
    expect(livedStories({}, 100, START).map((s) => s.story.id)).toEqual(['herencia']);
  });

  it('sabe cuál es el siguiente', () => {
    expect(nextStory(0)?.id).toBe('maizal');
    expect(nextStory(ROUTE_KM)).toBeNull();
  });
});

describe('personajes', () => {
  it('Frodo nunca retrocede y termina el día 185', () => {
    for (let day = 1; day <= LAST_DAY; day += 1) expect(frodoKm(day)).toBeGreaterThanOrEqual(frodoKm(day - 1));
    expect(frodoKm(LAST_DAY)).toBe(ROUTE_KM);
    expect(frodoKm(500)).toBe(ROUTE_KM);
  });

  it('el día en que pasó por cada sitio cuadra con su calendario', () => {
    expect(frodoDayAt(0)).toBe(1);
    expect(frodoDayAt(215)).toBe(7);
    expect(frodoDayAt(385)).toBe(14);
    expect(frodoDayAt(735)).toBe(28);
    expect(frodoDayAt(ROUTE_KM)).toBe(LAST_DAY);
    for (const km of [10, 300, 900, 2000, 2700]) expect(frodoKm(storyTimeAt(km))).toBeCloseTo(km);
  });

  it('nadie se teletransporta, salvo Gandalf al volver de Moria', () => {
    const pieces = TRAVELERS.map((t) => [t.id, trackOf(t, LAST_DAY - 1).length]);
    expect(Object.fromEntries(pieces)).toEqual({ frodo: 1, gandalf: 2, aragorn: 1, legolas: 1, gimli: 1, merry: 1, pippin: 1, boromir: 1 });
  });

  it('todos están siempre dentro del mapa y con algo que contar', () => {
    for (const traveler of TRAVELERS) {
      for (let day = 0; day <= LAST_DAY + 5; day += 1) {
        const now = whereabouts(traveler, day);
        expect(inside(now.at)).toBe(true);
        expect(now.text).not.toBe('');
        expect(now.where).not.toBe('');
      }
    }
  });

  it('la Comunidad viaja junta de Rivendel a Moria', () => {
    for (const day of [40, 93, 100, 114]) {
      const spots = new Set(TRAVELERS.map((t) => whereabouts(t, day).at.map(Math.round).join()));
      expect(spots.size).toBe(1);
    }
  });

  it('el rastro de un personaje llega hasta donde está', () => {
    const gandalf = TRAVELERS.find((t) => t.id === 'gandalf')!;
    expect(trackOf(gandalf, 10.1).at(-1)!.at(-1)).toEqual(whereabouts(gandalf, 10.1).at);
  });
});
