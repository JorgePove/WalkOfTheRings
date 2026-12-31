import { useMemo, useState, type PointerEvent } from 'react';
import { formatDay, formatInt, formatKm } from '../domain/format';
import { stepsToKm } from '../domain/journey';
import type { Bucket } from '../domain/stats';
import { ringPath } from './rings';

const CORE = 9;
const OUTER = 134;
const WIDEST = 24;
const BARK = 9;
const SMALLEST = 160;

/** El tronco: un anillo por semana, tan ancho como lo que se ha andado. El de fuera es la semana actual. */
export function TreeRings({ weeks, stride }: { weeks: Bucket[]; stride: number }) {
  const [active, setActive] = useState<number | null>(null);

  const rings = useMemo(() => {
    const best = Math.max(1, ...weeks.map((w) => w.steps));
    const wanted = weeks.map((w) => 1.6 + (w.steps / best) * (WIDEST - 1.6));
    const sum = wanted.reduce((a, b) => a + b, 0);
    const k = Math.min(1, (OUTER - CORE) / sum);
    let r = CORE;
    return wanted.map((width) => (r += width * k));
  }, [weeks]);

  const edge = (rings.at(-1) ?? CORE) + BARK;
  // El dibujo crece con el tronco; el margen cubre las ondas del contorno.
  const half = edge * 1.05;
  const shown = active ?? weeks.length - 1;
  const week = weeks[shown];

  const find = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width - 0.5) * half * 2;
    const y = ((event.clientY - box.top) / box.height - 0.5) * half * 2;
    const distance = Math.hypot(x, y);
    const index = rings.findIndex((r) => distance <= r);
    setActive(index === -1 ? null : index);
  };

  return (
    <figure className="tree">
      <svg
        viewBox={`${-half} ${-half} ${half * 2} ${half * 2}`}
        style={{ width: `min(${Math.round(Math.max(SMALLEST, half * 2))}px, 78vw)` }}
        role="img"
        aria-label={`Tronco con ${weeks.length} ${weeks.length === 1 ? 'anillo' : 'anillos'}, uno por semana de viaje.`}
        onPointerMove={find}
        onPointerDown={find}
        onPointerLeave={() => setActive(null)}
      >
        <path className="tree-bark" d={ringPath(0, 0, edge, 12)} />
        {rings.map((r, i) => <path key={weeks[i].start} className="tree-ring" data-odd={i % 2 === 1} data-active={i === shown} d={ringPath(0, 0, r, 12)} />).reverse()}
        <path className="tree-core" d={ringPath(0, 0, CORE * 0.55, 12)} />
      </svg>
      <figcaption aria-live="polite">
        <strong>{shown === weeks.length - 1 ? 'Esta semana' : `Semana del ${formatDay(week.start)}`}</strong>
        <span>
          {formatInt(week.steps)} pasos, {formatKm(stepsToKm(week.steps, stride))} km
        </span>
      </figcaption>
    </figure>
  );
}
