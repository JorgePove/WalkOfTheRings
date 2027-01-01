import { useEffect, useId, useState, type FormEvent } from 'react';
import { go } from '../app/router';
import { useTrip } from '../app/trip';
import { LIMITS, setSteps, useData } from '../data/store';
import { addDays, isDateKey, type DateKey } from '../domain/dates';
import { formatInt, formatKm, formatLongDay } from '../domain/format';
import { stepsToKm } from '../domain/journey';
import { extraSteps } from '../domain/steps';
import { Sheet } from './Sheet';

const QUICK = [1000, 2500, 5000];

/** Escribir a mano los pasos de un día: todos o, si los cuenta el móvil, los que se han dado sin llevarlo. */
export function LogSteps({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { phone } = useData();
  return (
    <Sheet open={open} onClose={onClose} title={phone ? 'Añadir pasos' : 'Anotar pasos'}>
      <LogStepsForm onDone={onClose} />
    </Sheet>
  );
}

function LogStepsForm({ onDone }: { onDone: () => void }) {
  const { today, startDate, stride } = useTrip();
  const { days, phone } = useData();
  const [date, setDate] = useState<DateKey>(today);
  const counted = phone?.days[date] ?? 0;
  const existing = extraSteps({ days, phone }, date);
  const [text, setText] = useState('');
  const id = useId();
  const yesterday = addDays(today, -1);

  useEffect(() => setText(existing ? String(existing) : ''), [date, existing]);

  const digits = text.replace(/\D/g, '');
  const steps = Number(digits || 0);
  const total = steps + counted;
  const max = LIMITS.steps[1];
  const tooMany = total > max;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (tooMany || !isDateKey(date)) return;
    setSteps(date, steps);
    onDone();
    go('camino');
  };

  const hint = () => {
    if (tooMany) return `Como mucho, ${formatInt(max)} pasos en un día.`;
    const km = `${formatKm(stepsToKm(total, stride))} km`;
    if (!phone) return steps > 0 ? `Son ${km}.` : 'Escribe el total del día, no lo que has sumado desde la última vez.';
    if (!counted) return steps > 0 ? `Son ${km}. El móvil no ha contado ninguno más.` : 'El móvil no ha contado pasos este día. Escribe los que hayas dado sin llevarlo encima.';
    return steps > 0 ? `Con los ${formatInt(counted)} que ha contado el móvil, son ${formatInt(total)} pasos (${km}).` : `El móvil ha contado ${formatInt(counted)}. Escribe solo los que hayas dado sin llevarlo encima.`;
  };

  return (
    <form className="form" onSubmit={submit}>
      <div className="segments" role="group" aria-label="Día">
        <button type="button" aria-pressed={date === today} onClick={() => setDate(today)}>
          Hoy
        </button>
        {startDate <= yesterday && (
          <button type="button" aria-pressed={date === yesterday} onClick={() => setDate(yesterday)}>
            Ayer
          </button>
        )}
        <label className="date-pill" data-active={date !== today && date !== yesterday}>
          <span>Otro día</span>
          <input type="date" min={startDate} max={today} value={date} onChange={(e) => isDateKey(e.target.value) && e.target.value >= startDate && e.target.value <= today && setDate(e.target.value)} />
        </label>
      </div>

      <div className="field">
        <label htmlFor={id}>{phone ? `Sin el móvil, el ${formatLongDay(date)}` : `Pasos del ${formatLongDay(date)}`}</label>
        <input
          id={id}
          className="big-number"
          inputMode="numeric"
          autoComplete="off"
          placeholder="0"
          value={digits ? formatInt(steps) : ''}
          onChange={(e) => setText(e.target.value)}
          aria-describedby={`${id}-hint`}
          aria-invalid={tooMany}
        />
        <p id={`${id}-hint`} className={tooMany ? 'hint error' : 'hint'}>
          {hint()}
        </p>
      </div>

      <div className="quick">
        {QUICK.map((n) => (
          <button key={n} type="button" className="button" onClick={() => setText(String(Math.min(max, steps + n)))}>
            +{formatInt(n)}
          </button>
        ))}
      </div>

      <button type="submit" className="button primary wide" disabled={tooMany || steps === existing}>
        {steps === 0 && existing > 0 ? (phone ? 'Quitar los pasos añadidos' : 'Borrar los pasos de este día') : 'Guardar'}
      </button>
    </form>
  );
}
