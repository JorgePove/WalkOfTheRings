import { describe, expect, it } from 'vitest';
import { addDays } from './dates';
import { buildJourney, type DayLog } from './journey';
import { ROUTE_KM } from './route';
import { stopsAfter } from './stops';
import { livedStories } from './story';

const START = '2026-12-01';
/** Con una zancada de 100 cm, mil pasos son un kilómetro. */
const walked = (...km: number[]) => {
  const log: DayLog = Object.fromEntries(km.map((n, i) => [addDays(START, i), { steps: n * 1000, source: 'manual' as const }]));
  const journey = buildJourney(log, 100, START);
  return { journey, stops: (seenKm: number) => stopsAfter(seenKm, journey.arrivals, livedStories(log, 100, START)) };
};
const names = (stops: ReturnType<typeof stopsAfter>) => stops.map((s) => [s.km, s.arrival?.place.id ?? null, s.lived?.story.id ?? null]);

describe('altos en el camino', () => {
  it('un viaje nuevo empieza por el primer suceso, sin contar la salida como llegada', () => {
    expect(names(walked().stops(-1))).toEqual([[0, null, 'herencia']]);
    expect(walked().stops(0)).toEqual([]);
  });

  it('Bree y lo que pasa en Bree son un solo alto', () => {
    expect(names(walked(100, 100, 16).stops(210))).toEqual([[215, 'bree', 'poney']]);
  });

  it('una caminata larga los cuenta todos, en orden y sin repetir', () => {
    const { stops, journey } = walked(150, 150, 150);
    const kms = stops(0).map((s) => s.km);
    expect(kms).toEqual([...new Set(kms)].sort((a, b) => a - b));
    expect(kms).toContain(385);
    expect(Math.max(...kms)).toBeLessThanOrEqual(journey.km);
  });

  it('si se deja a medias, sigue por el siguiente', () => {
    const { stops, journey } = walked(150, 150, 150);
    const [first, second] = stops(200);
    expect(stops(first.km)[0]).toEqual(second);
    expect(stops(journey.km)).toEqual([]);
  });

  it('el último es el Monte del Destino, con su suceso', () => {
    const { stops } = walked(...Array<number>(30).fill(100));
    expect(names(stops(2860))).toEqual([[ROUTE_KM, 'destino', 'final']]);
  });
});
