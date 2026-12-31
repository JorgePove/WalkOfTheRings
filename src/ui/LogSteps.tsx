import { useEffect, useId, useState, type FormEvent } from 'react';
import { go } from '../app/router';
import { useTrip } from '../app/trip';
import { LIMITS, setSteps } from '../data/store';
import { addDays, isDateKey, type DateKey } from '../domain/dates';
import { formatInt, formatKm, formatLongDay } from '../domain/format';
import { stepsToKm } from '../domain/journey';
import { Sheet } from './Sheet';

const QUICK = [1000, 2500, 5000];

/** Anotar a mano los pasos de un día. En el APK los leerá Health Connect. */
export function LogSteps({ open, onClose, date }: { open: boolean; onClose: () => void; date?: DateKey }) {
  return (
    <Sheet open={open} onClose={onClose} title="Anotar pasos">
      <LogStepsForm onDone={onClose} initialDate={date} />
    </Sheet>
  );
}

function LogStepsForm({ onDone, initialDate }: { onDone: () => void; initialDate?: DateKey }) {
  const { today, startDate, log, stride } = useTrip();
  const [date, setDate] = useState(initialDate ?? today);
  const [text, setText] = useState('');
  const id = useId();
  const yesterday = addDays(today, -1);

  useEffect(() => {
    setText(log[date] ? String(log[date].steps) : '');
  }, [date, log]);

  const digits = text.replace(/\D/g, '');
  const steps = Number(digits || 0);
  const tooMany = steps > LIMITS.steps[1];
  const existing = log[date]?.steps ?? 0;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (tooMany || !isDateKey(date)) return;
    setSteps(date, steps);
    onDone();
    go('camino');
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
        <label htmlFor={id}>Pasos del {formatLongDay(date)}</label>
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
          {tooMany
            ? `Como mucho, ${formatInt(LIMITS.steps[1])} pasos en un día.`
            : steps > 0
              ? `Son ${formatKm(stepsToKm(steps, stride))} km.`
              : 'Escribe el total del día, no lo que has sumado desde la última vez.'}
        </p>
      </div>

      <div className="quick">
        {QUICK.map((n) => (
          <button key={n} type="button" className="button" onClick={() => setText(String(Math.min(LIMITS.steps[1], steps + n)))}>
            +{formatInt(n)}
          </button>
        ))}
      </div>

      <button type="submit" className="button primary wide" disabled={tooMany || steps === existing}>
        {steps === 0 && existing > 0 ? 'Borrar los pasos de este día' : 'Guardar'}
      </button>
    </form>
  );
}
