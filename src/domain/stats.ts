import { addDays, addMonths, monthStart, weekStart, type DateKey } from './dates';
import type { DayLog } from './journey';

export type Period = 'day' | 'week' | 'month';

export interface Bucket {
  /** Primer día del intervalo. */
  start: DateKey;
  /** Último día del intervalo. */
  end: DateKey;
  steps: number;
  /** El intervalo queda entero antes del inicio del viaje. */
  beforeStart: boolean;
}

export const BUCKETS: Record<Period, number> = { day: 7, week: 8, month: 6 };

export function sumSteps(log: DayLog, from: DateKey, to: DateKey): number {
  let total = 0;
  for (let day = from; day <= to; day = addDays(day, 1)) total += log[day]?.steps ?? 0;
  return total;
}

/** Intervalos consecutivos que acaban en el actual (o `offset` páginas antes). */
export function buildBuckets(log: DayLog, period: Period, today: DateKey, startDate: DateKey, offset = 0): Bucket[] {
  const count = BUCKETS[period];
  const buckets: Bucket[] = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const back = i + offset * count;
    let start: DateKey;
    let end: DateKey;
    if (period === 'day') {
      start = addDays(today, -back);
      end = start;
    } else if (period === 'week') {
      start = addDays(weekStart(today), -7 * back);
      end = addDays(start, 6);
    } else {
      start = addMonths(monthStart(today), -back);
      end = addDays(addMonths(start, 1), -1);
    }
    buckets.push({ start, end, steps: sumSteps(log, start, end), beforeStart: end < startDate });
  }
  return buckets;
}

export interface BestDay {
  date: DateKey;
  steps: number;
}

export function bestDay(log: DayLog, startDate: DateKey): BestDay | null {
  let best: BestDay | null = null;
  for (const [date, record] of Object.entries(log)) {
    if (date < startDate || record.steps <= 0) continue;
    if (!best || record.steps > best.steps || (record.steps === best.steps && date < best.date)) {
      best = { date, steps: record.steps };
    }
  }
  return best;
}

export interface Streak {
  current: number;
  longest: number;
}

/** Días seguidos cumpliendo la meta. Si hoy aún no se ha cumplido, la racha de ayer sigue viva. */
export function streak(log: DayLog, goal: number, startDate: DateKey, today: DateKey): Streak {
  let longest = 0;
  let run = 0;
  for (let day = startDate; day <= today; day = addDays(day, 1)) {
    if ((log[day]?.steps ?? 0) >= goal) {
      run += 1;
      longest = Math.max(longest, run);
    } else if (day !== today) {
      run = 0;
    }
  }
  return { current: run, longest };
}

/** Total de pasos de cada semana desde el inicio, en orden. Es lo que dibuja los anillos. */
export function weeklyRings(log: DayLog, startDate: DateKey, today: DateKey): Bucket[] {
  const rings: Bucket[] = [];
  for (let start = weekStart(startDate); start <= today; start = addDays(start, 7)) {
    const end = addDays(start, 6);
    rings.push({ start, end, steps: sumSteps(log, start < startDate ? startDate : start, end), beforeStart: false });
  }
  return rings;
}
