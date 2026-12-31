import { addDays, daysBetween, weekStart, type DateKey } from './dates';
import { formatInt } from './format';
import { datesAtKm, sortedDays, type DayLog } from './journey';
import { PLACES, ROUTE_KM, STAGES } from './route';
import { sumSteps } from './stats';

export type AchievementGroup = 'Distancia' | 'Constancia' | 'Un gran día' | 'Lugares';

export interface Achievement {
  id: string;
  group: AchievementGroup;
  name: string;
  detail: string;
  /** Texto corto que se graba en la insignia. */
  mark: string;
  progress: number;
  unlockedOn: DateKey | null;
}

const DISTANCES: [number, string][] = [
  [10, 'Botas atadas'],
  [100, 'Primera centena'],
  [500, 'Suelas gastadas'],
  [1000, 'Mil kilómetros'],
  [Math.round(ROUTE_KM / 2), 'Mitad del camino'],
  [2000, 'Más lejos que cerca'],
  [ROUTE_KM, 'Camino completo'],
];

const STREAKS: [number, string][] = [
  [3, 'Tres seguidos'],
  [7, 'Semana entera'],
  [30, 'Un mes en ruta'],
  [100, 'Cien días'],
];

const BIG_DAYS: [number, string][] = [
  [10_000, 'Cinco cifras'],
  [20_000, 'Jornada doble'],
  [30_000, 'De sol a sol'],
];

const LANDMARKS = ['bree', 'rivendel', 'moria', 'lothlorien', 'amonhen', 'cirith'];

/** Primer día en que se completó una racha de cada longitud pedida. */
function streakDates(log: DayLog, goal: number, startDate: DateKey, today: DateKey) {
  const reached = new Map<number, DateKey>();
  let run = 0;
  let longest = 0;
  for (let day = startDate; day <= today; day = addDays(day, 1)) {
    run = (log[day]?.steps ?? 0) >= goal ? run + 1 : 0;
    longest = Math.max(longest, run);
    if (run > 0 && !reached.has(run)) reached.set(run, day);
  }
  return { reached, longest };
}

export function buildAchievements(
  log: DayLog,
  strideCm: number,
  goal: number,
  startDate: DateKey,
  today: DateKey,
  km: number,
): Achievement[] {
  const list: Achievement[] = [];

  const distanceDates = datesAtKm(log, strideCm, startDate, DISTANCES.map(([d]) => d));
  DISTANCES.forEach(([target, name], i) => {
    list.push({
      id: `km-${target}`,
      group: 'Distancia',
      name,
      detail: `Recorre ${formatInt(target)} km.`,
      mark: formatInt(target),
      progress: Math.min(1, km / target),
      unlockedOn: distanceDates[i],
    });
  });

  const { reached, longest } = streakDates(log, goal, startDate, today);
  for (const [days, name] of STREAKS) {
    list.push({
      id: `streak-${days}`,
      group: 'Constancia',
      name,
      detail: `Cumple tu meta ${days} días seguidos.`,
      mark: `${days} d`,
      progress: Math.min(1, longest / days),
      unlockedOn: reached.get(days) ?? null,
    });
  }

  const days = sortedDays(log).filter((d) => d >= startDate);
  const most = days.reduce((max, d) => Math.max(max, log[d].steps), 0);
  for (const [steps, name] of BIG_DAYS) {
    list.push({
      id: `day-${steps}`,
      group: 'Un gran día',
      name,
      detail: `Da ${formatInt(steps)} pasos en un solo día.`,
      mark: `${steps / 1000} mil`,
      progress: Math.min(1, most / steps),
      unlockedOn: days.find((d) => log[d].steps >= steps) ?? null,
    });
  }

  const landmarks = LANDMARKS.map((id) => PLACES.find((p) => p.id === id)!);
  const landmarkDates = datesAtKm(log, strideCm, startDate, landmarks.map((p) => p.km));
  landmarks.forEach((p, i) => {
    list.push({
      id: `place-${p.id}`,
      group: 'Lugares',
      name: `Llegada a ${p.name}`,
      detail: `Está en el km ${formatInt(p.km)}.`,
      mark: String(STAGES.findIndex((s) => p.km <= s.to) + 1),
      progress: Math.min(1, km / p.km),
      unlockedOn: landmarkDates[i],
    });
  });

  return list;
}

export interface WeeklyChallenge {
  name: string;
  detail: string;
  value: number;
  target: number;
  unit: 'pasos' | 'días';
  done: boolean;
}

/** Reto de la semana: cambia cada lunes y es el mismo para todo el mundo. */
export function weeklyChallenge(log: DayLog, goal: number, today: DateKey): WeeklyChallenge {
  const monday = weekStart(today);
  const days = Array.from({ length: 7 }, (_, i) => log[addDays(monday, i)]?.steps ?? 0);
  const total = days.reduce((a, b) => a + b, 0);
  const lastWeek = sumSteps(log, addDays(monday, -7), addDays(monday, -1));
  const round = (n: number) => Math.round(n / 500) * 500;

  const make = (name: string, detail: string, value: number, target: number, unit: 'pasos' | 'días'): WeeklyChallenge => ({
    name,
    detail,
    value,
    target,
    unit,
    done: value >= target,
  });

  const half = round(goal / 2);
  const big = round(goal * 1.5);
  const weekend = round(goal * 2.2);
  const beatLast = lastWeek > 0 ? lastWeek + 1 : goal * 5;

  const options: WeeklyChallenge[] = [
    make('Cinco de siete', `Cumple tu meta de ${formatInt(goal)} pasos en cinco días de esta semana.`, days.filter((s) => s >= goal).length, 5, 'días'),
    make('Un día largo', `Llega a ${formatInt(big)} pasos en un solo día.`, Math.max(...days), big, 'pasos'),
    make('Fin de semana en ruta', `Suma ${formatInt(weekend)} pasos entre el sábado y el domingo.`, days[5] + days[6], weekend, 'pasos'),
    make('Sin faltar', `Camina al menos ${formatInt(half)} pasos cada día de la semana.`, days.filter((s) => s >= half).length, 7, 'días'),
    make(
      'Mejor que la anterior',
      lastWeek > 0 ? `Supera los ${formatInt(lastWeek)} pasos de la semana pasada.` : `Suma ${formatInt(beatLast)} pasos esta semana.`,
      total,
      beatLast,
      'pasos',
    ),
  ];

  const week = Math.floor(daysBetween('2024-01-01', monday) / 7);
  return options[((week % options.length) + options.length) % options.length];
}
