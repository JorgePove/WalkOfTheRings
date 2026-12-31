import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useTrip } from '../app/trip';
import { frodoDayAt, frodoKm, LAST_DAY } from '../domain/fellowship';
import { formatDay, formatFullDay, formatInt, formatKm, formatKmCell, formatLongDay, formatMonth, formatShortMonth, weekdayLetter } from '../domain/format';
import { dailyAverage, estimateArrival, stepsToKm } from '../domain/journey';
import { ROUTE_KM } from '../domain/route';
import { bestDay, buildBuckets, streak, weeklyRings, type Bucket, type Period } from '../domain/stats';
import { BarChart, type Bar } from '../ui/BarChart';
import { TreeRings } from '../ui/TreeRings';

const PERIODS: { id: Period; name: string }[] = [
  { id: 'day', name: 'Días' },
  { id: 'week', name: 'Semanas' },
  { id: 'month', name: 'Meses' },
];

const tickOf = (period: Period, b: Bucket) => (period === 'day' ? weekdayLetter(b.start) : period === 'week' ? formatDay(b.start).split(' ')[0] : formatShortMonth(b.start));
const nameOf = (period: Period, b: Bucket) => (period === 'day' ? `el ${formatLongDay(b.start)}` : period === 'week' ? `la semana del ${formatDay(b.start)}` : `en ${formatMonth(b.start)}`);

export function Stats() {
  const { log, stride, startDate, today, now, dayOf, profile, journey } = useTrip();
  const [period, setPeriod] = useState<Period>('day');
  const [unit, setUnit] = useState<'steps' | 'km'>('steps');
  const [offset, setOffset] = useState(0);

  const buckets = useMemo(() => buildBuckets(log, period, today, startDate, offset), [log, period, today, startDate, offset]);
  const older = buckets[0].start > startDate;
  const weeks = useMemo(() => weeklyRings(log, startDate, today), [log, startDate, today]);
  const average = dailyAverage(log, startDate, today);
  const best = bestDay(log, startDate);
  const eta = estimateArrival(log, stride, startDate, today);
  const { longest } = streak(log, profile.goal, startDate, today);
  const day = dayOf(today);
  const frodo = frodoKm(day - 1 + (now.getHours() * 60 + now.getMinutes()) / 1440);
  const gap = frodo - journey.km;

  const value = (steps: number) => (unit === 'steps' ? steps : stepsToKm(steps, stride));
  const format = (v: number) => (unit === 'steps' ? `${formatInt(v)} pasos` : `${formatKm(v)} km`);
  const bars: Bar[] = buckets.map((b) => ({ id: b.start, tick: tickOf(period, b), name: nameOf(period, b), value: value(b.steps) }));
  const range = `${formatDay(buckets[0].start)} – ${formatFullDay(buckets.at(-1)!.end > today ? today : buckets.at(-1)!.end)}`;

  return (
    <div className="screen">
      <header className="screen-head">
        <h1>Datos</h1>
      </header>

      <section className="rings-block">
        <TreeRings weeks={weeks} stride={stride} />
        <p>Cada semana de viaje añade un anillo a tu tronco. Cuanto más andas, más ancho sale.</p>
      </section>

      <section className="block">
        <div className="filters">
          <div className="segments" role="group" aria-label="Agrupar por">
            {PERIODS.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={period === p.id}
                onClick={() => {
                  setPeriod(p.id);
                  setOffset(0);
                }}
              >
                {p.name}
              </button>
            ))}
          </div>
          <div className="segments" role="group" aria-label="Unidad">
            <button type="button" aria-pressed={unit === 'steps'} onClick={() => setUnit('steps')}>
              Pasos
            </button>
            <button type="button" aria-pressed={unit === 'km'} onClick={() => setUnit('km')}>
              Km
            </button>
          </div>
        </div>
        <div className="chart-range">
          <button type="button" className="icon-button" onClick={() => setOffset(offset + 1)} disabled={!older} aria-label="Periodo anterior">
            <ChevronLeft aria-hidden="true" />
          </button>
          <p>{range}</p>
          <button type="button" className="icon-button" onClick={() => setOffset(offset - 1)} disabled={offset === 0} aria-label="Periodo siguiente">
            <ChevronRight aria-hidden="true" />
          </button>
        </div>
        <BarChart
          bars={bars}
          title={`${unit === 'steps' ? 'Pasos' : 'Kilómetros'} por ${period === 'day' ? 'día' : period === 'week' ? 'semana' : 'mes'}`}
          format={format}
          reference={period === 'day' ? { value: value(profile.goal), label: `Meta: ${format(value(profile.goal))}` } : undefined}
        />
        <details className="table-view">
          <summary>Ver como tabla</summary>
          <table>
            <thead>
              <tr>
                <th scope="col">Periodo</th>
                <th scope="col">Pasos</th>
                <th scope="col">Km</th>
              </tr>
            </thead>
            <tbody>
              {buckets.map((b) => (
                <tr key={b.start}>
                  <th scope="row">{period === 'month' ? formatMonth(b.start) : period === 'week' ? `Semana del ${formatDay(b.start)}` : formatDay(b.start)}</th>
                  <td>{formatInt(b.steps)}</td>
                  <td>{formatKmCell(stepsToKm(b.steps, stride))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      </section>

      <section>
        <h2>Desde que saliste</h2>
        <dl className="facts">
          <div>
            <dt>Distancia</dt>
            <dd>{formatKm(journey.walkedKm)} km</dd>
          </div>
          <div>
            <dt>Pasos</dt>
            <dd>{formatInt(journey.totalSteps)}</dd>
          </div>
          <div>
            <dt>Media diaria (28 días)</dt>
            <dd>{average === null ? 'Mañana la verás' : `${formatInt(average)} pasos`}</dd>
          </div>
          <div>
            <dt>Mejor día</dt>
            <dd>{best ? `${formatInt(best.steps)} pasos` : 'Aún sin pasos'}</dd>
            {best && <dd className="muted">{formatFullDay(best.date)}</dd>}
          </div>
          <div>
            <dt>Racha más larga</dt>
            <dd>{longest === 1 ? '1 día' : `${formatInt(longest)} días`}</dd>
          </div>
          <div>
            <dt>Llegada estimada</dt>
            <dd>{journey.finished ? 'Ya has llegado' : eta ? formatFullDay(eta) : 'Faltan datos'}</dd>
            {!journey.finished && <dd className="muted">{eta ? 'Con tu media actual' : 'Hacen falta tres días'}</dd>}
          </div>
        </dl>
      </section>

      <section>
        <h2>Frente a Frodo</h2>
        <dl className="facts">
          <div>
            <dt>Su día {formatInt(Math.min(day, LAST_DAY))}</dt>
            <dd>{formatKm(frodo)} km</dd>
            <dd className="muted">{Math.abs(gap) < 0.5 ? 'Vais a la par' : gap > 0 ? `Te saca ${formatKm(gap)} km` : `Le sacas ${formatKm(-gap)} km`}</dd>
          </div>
          <div>
            <dt>Pasó por donde estás</dt>
            <dd>El día {formatInt(frodoDayAt(journey.km))}</dd>
            <dd className="muted">Tú vas por el día {formatInt(day)}</dd>
          </div>
          <div>
            <dt>Viaje entero</dt>
            <dd>{LAST_DAY} días</dd>
            <dd className="muted">{journey.finished ? 'Tú también lo has terminado' : eta ? `El tuyo, unos ${formatInt(dayOf(eta))}` : 'El tuyo está por ver'}</dd>
          </div>
          <div>
            <dt>Ritmo medio</dt>
            <dd>{formatKm(ROUTE_KM / LAST_DAY)} km al día</dd>
            <dd className="muted">El tuyo, {formatKm(journey.walkedKm / day)} km</dd>
          </div>
        </dl>
      </section>
    </div>
  );
}
