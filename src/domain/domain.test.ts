import { describe, expect, it } from 'vitest';
import { buildAchievements, weeklyChallenge } from './achievements';
import { addDays, addMonths, daysBetween, isDateKey, weekStart } from './dates';
import { livedEvents, planEvents } from './events';
import { buildJourney, dailyAverage, estimateArrival, estimateStride, kmToSteps, stepsToKm, type DayLog } from './journey';
import { PLACES, ROUTE_KM, STAGES, placesOf, stageAt } from './route';
import { bestDay, buildBuckets, streak, weeklyRings } from './stats';
import { formatKm, formatKmCell } from './format';

const START = '2026-12-01';
const days = (...steps: number[]): DayLog =>
  Object.fromEntries(steps.map((s, i) => [addDays(START, i), { steps: s, source: 'manual' as const }]));

describe('fechas', () => {
  it('suma días y meses cruzando fin de año y cambios de hora', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30');
    expect(addMonths('2026-11-01', 3)).toBe('2027-02-01');
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2);
  });

  it('las semanas empiezan en lunes', () => {
    expect(weekStart('2026-12-31')).toBe('2026-12-28');
    expect(weekStart('2026-12-28')).toBe('2026-12-28');
    expect(weekStart('2027-01-03')).toBe('2026-12-28');
  });

  it('rechaza fechas que no existen', () => {
    expect(isDateKey('2026-02-30')).toBe(false);
    expect(isDateKey('2026-02-28')).toBe(true);
    expect(isDateKey(20260228)).toBe(false);
  });
});

describe('kilómetros escritos', () => {
  it('llevan decimal solo si hace falta, y nunca a partir de cien', () => {
    expect([0, 22, 56.84, 77.03, 99.96, 2862.7].map(formatKm)).toEqual(['0', '22', '56,8', '77', '100', '2.863']);
  });

  it('en una columna lo llevan siempre', () => {
    expect([5, 12.34, 140].map(formatKmCell)).toEqual(['5,0', '12,3', '140']);
  });
});

describe('ruta', () => {
  it('las etapas cubren los 2.863 km sin huecos', () => {
    expect(STAGES[0].from).toBe(0);
    expect(STAGES.at(-1)!.to).toBe(ROUTE_KM);
    STAGES.slice(1).forEach((stage, i) => expect(stage.from).toBe(STAGES[i].to));
  });

  it('los lugares van en orden, no se repiten y cada etapa termina en uno', () => {
    PLACES.slice(1).forEach((p, i) => expect(p.km).toBeGreaterThan(PLACES[i].km));
    expect(new Set(PLACES.map((p) => p.id)).size).toBe(PLACES.length);
    STAGES.forEach((stage) => expect(PLACES.some((p) => p.km === stage.to)).toBe(true));
  });

  it('cada lugar pertenece a una sola etapa', () => {
    expect(STAGES.flatMap(placesOf)).toHaveLength(PLACES.length);
  });

  it('el límite entre etapas pertenece a la siguiente', () => {
    expect(stageAt(114.9).id).toBe('hills');
    expect(stageAt(115).id).toBe('forest');
    expect(stageAt(ROUTE_KM).id).toBe('ash');
  });
});

describe('viaje', () => {
  it('convierte pasos en kilómetros con la zancada', () => {
    expect(estimateStride(175)).toBe(72);
    expect(stepsToKm(10_000, 72)).toBeCloseTo(7.2);
    expect(kmToSteps(7.2, 72)).toBe(10_000);
  });

  it('empieza en el kilómetro cero', () => {
    const j = buildJourney({}, 72, START);
    expect(j.km).toBe(0);
    expect(j.previousPlace.id).toBe('hobbiton');
    expect(j.nextPlace?.id).toBe('roble');
    expect(j.nextLandmark?.id).toBe('gamoburgo');
  });

  it('anota el día en que se llega a cada lugar', () => {
    const j = buildJourney(days(20_000, 20_000, 30_000), 100, START);
    expect(j.km).toBe(70);
    expect(j.arrivals.map((a) => [a.place.id, a.date])).toEqual([
      ['hobbiton', START],
      ['roble', addDays(START, 1)],
      ['molino', addDays(START, 2)],
    ]);
  });

  it('no cuenta los días anteriores al inicio', () => {
    const log = { ...days(10_000), '2026-11-30': { steps: 50_000, source: 'manual' as const } };
    expect(buildJourney(log, 100, START).km).toBe(10);
  });

  it('se queda en el final aunque se siga andando', () => {
    const j = buildJourney(days(3_000_000), 100, START);
    expect(j.finished).toBe(true);
    expect(j.km).toBe(ROUTE_KM);
    expect(j.walkedKm).toBe(3000);
    expect(j.nextPlace).toBeNull();
    expect(j.stage.id).toBe('ash');
    expect(j.arrivals).toHaveLength(PLACES.length);
  });

  it('la media no incluye hoy y la llegada necesita tres días', () => {
    const log = days(6000, 8000, 10_000, 500);
    expect(dailyAverage(log, START, addDays(START, 3))).toBe(8000);
    expect(dailyAverage(log, START, START)).toBeNull();
    expect(estimateArrival(log, 72, START, addDays(START, 2))).toBeNull();
    const eta = estimateArrival(log, 72, START, addDays(START, 3))!;
    // Faltan 2.863 − 17,64 km a 5,76 km al día: 494 días.
    expect(daysBetween(addDays(START, 3), eta)).toBe(494);
  });
});

describe('estadísticas', () => {
  it('agrupa por día, semana y mes', () => {
    const today = '2026-12-31';
    const log: DayLog = {
      '2026-12-28': { steps: 100, source: 'manual' },
      '2026-12-31': { steps: 50, source: 'manual' },
      '2026-12-02': { steps: 7, source: 'manual' },
    };
    expect(buildBuckets(log, 'day', today, START).map((b) => b.steps)).toEqual([0, 0, 0, 100, 0, 0, 50]);
    expect(buildBuckets(log, 'week', today, START).at(-1)).toMatchObject({ start: '2026-12-28', end: '2027-01-03', steps: 150 });
    expect(buildBuckets(log, 'month', today, START).at(-1)).toMatchObject({ start: '2026-12-01', end: '2026-12-31', steps: 157 });
    expect(buildBuckets(log, 'month', today, START)[0].beforeStart).toBe(true);
  });

  it('la racha sigue viva hoy aunque la meta aún no esté cumplida', () => {
    const log = days(9000, 9000, 2000, 9000, 9000, 100);
    expect(streak(log, 8000, START, addDays(START, 5))).toEqual({ current: 2, longest: 2 });
    expect(streak(log, 8000, START, addDays(START, 6))).toEqual({ current: 0, longest: 2 });
  });

  it('encuentra el mejor día y crea un anillo por semana', () => {
    const log = days(5, 9, 9);
    expect(bestDay(log, START)).toEqual({ date: addDays(START, 1), steps: 9 });
    expect(bestDay({}, START)).toBeNull();
    expect(weeklyRings(log, START, '2026-12-31')).toHaveLength(5);
  });
});

describe('logros y retos', () => {
  it('desbloquea con la fecha correcta', () => {
    const log = days(9000, 12_000, 9000);
    const today = addDays(START, 2);
    const list = buildAchievements(log, 100, 8000, START, today, 30);
    const get = (id: string) => list.find((a) => a.id === id)!;
    expect(get('km-10').unlockedOn).toBe(addDays(START, 1));
    expect(get('streak-3').unlockedOn).toBe(today);
    expect(get('day-10000').unlockedOn).toBe(addDays(START, 1));
    expect(get('km-100')).toMatchObject({ unlockedOn: null, progress: 0.3 });
    expect(new Set(list.map((a) => a.id)).size).toBe(list.length);
  });

  it('el reto cambia cada lunes y no entre semana', () => {
    const name = (d: string) => weeklyChallenge({}, 8000, d).name;
    expect(name('2026-12-28')).toBe(name('2027-01-03'));
    expect(name('2027-01-03')).not.toBe(name('2027-01-04'));
  });
});

describe('sucesos', () => {
  it('son siempre los mismos para la misma semilla y van en orden', () => {
    const a = planEvents(42);
    planEvents(7);
    expect(planEvents(42)).toEqual(a);
    a.slice(1).forEach((e, i) => expect(e.km).toBeGreaterThan(a[i].km));
    expect(new Set(a.map((e) => e.key)).size).toBe(a.length);
    expect(a.at(-1)!.km).toBeLessThan(ROUTE_KM);
  });

  it('bajo la montaña no llueve ni aparecen sucesos de campo abierto', () => {
    for (let seed = 0; seed < 40; seed += 1) {
      const inside = planEvents(seed).filter((e) => stageAt(e.km).id === 'cave');
      expect(inside.every((e) => !e.weather)).toBe(true);
    }
  });

  it('solo se viven los que ya se han alcanzado', () => {
    const lived = livedEvents(days(20_000, 20_000), 100, START, 42);
    expect(lived.length).toBeGreaterThan(0);
    expect(lived.every((e) => e.km <= 40)).toBe(true);
  });
});
