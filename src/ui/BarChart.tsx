import { useLayoutEffect, useRef, useState } from 'react';

export interface Bar {
  id: string;
  /** Etiqueta corta del eje. */
  tick: string;
  /** Nombre completo, para la lectura y la tabla. */
  name: string;
  value: number;
}

interface Props {
  bars: Bar[];
  title: string;
  format: (value: number) => string;
  reference?: { value: number; label: string };
}

const HEIGHT = 190;
const TOP = 26;
const AXIS = 26;
const LEFT = 46;

const tickNumber = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });

/** Marcas del eje: la escala más ajustada al valor con dos, tres o cuatro tramos redondos. */
function niceTicks(value: number): number[] {
  if (value <= 0) return [0, 1];
  let best: number[] = [];
  for (const parts of [2, 3, 4]) {
    const power = 10 ** Math.floor(Math.log10(value / parts));
    const step = power * [1, 2, 2.5, 5, 10].find((s) => s * power * parts >= value)!;
    if (best.length === 0 || step * parts < best[best.length - 1]) best = Array.from({ length: parts + 1 }, (_, i) => i * step);
  }
  return best;
}

/** Columnas de una sola serie. Toca o enfoca una columna para leer su valor. */
export function BarChart({ bars, title, format, reference }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(320);
  const [active, setActive] = useState<number | null>(null);

  useLayoutEffect(() => {
    const box = ref.current!;
    const measure = () => setWidth(box.clientWidth);
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    measure();
    return () => observer.disconnect();
  }, []);

  // Un poco de aire sobre la meta, para que su línea no se confunda con la última marca.
  const ticks = niceTicks(Math.max((reference?.value ?? 0) * 1.05, ...bars.map((b) => b.value)));
  const max = ticks[ticks.length - 1];
  const plot = HEIGHT - TOP;
  const y = (value: number) => TOP + plot * (1 - value / max);
  const slot = (width - LEFT) / bars.length;
  const thick = Math.min(24, slot * 0.62);
  const compact = max >= 10_000;
  const tick = (value: number) => (compact && value > 0 ? `${tickNumber.format(value / 1000)} mil` : tickNumber.format(value));
  const best = bars.reduce((top, b, i) => (b.value > bars[top].value ? i : top), 0);
  const focus = active ?? (bars[best]?.value > 0 ? best : null);

  return (
    <div className="chart" ref={ref}>
      <svg width={width} height={HEIGHT + AXIS} role="group" aria-label={title} onPointerLeave={() => setActive(null)}>
        {ticks.map((value) => (
          <g key={value} className="grid">
            <line x1={LEFT} x2={width} y1={y(value)} y2={y(value)} />
            <text x={LEFT - 8} y={y(value)} textAnchor="end" dominantBaseline="central">
              {tick(value)}
            </text>
          </g>
        ))}
        {bars.map((bar, i) => {
          const x = LEFT + slot * (i + 0.5);
          const top = y(bar.value);
          const r = Math.min(4, HEIGHT - top);
          return (
            <g
              key={bar.id}
              className="bar"
              data-active={active === i}
              tabIndex={0}
              role="img"
              aria-label={`${bar.name}: ${format(bar.value)}`}
              onPointerEnter={() => setActive(i)}
              onPointerDown={() => setActive(i)}
              onFocus={() => setActive(i)}
              onBlur={() => setActive(null)}
            >
              <rect className="bar-hit" x={x - slot / 2} y={TOP} width={slot} height={plot + AXIS} />
              {bar.value > 0 && (
                <path
                  className="bar-fill"
                  d={`M${x - thick / 2} ${HEIGHT}V${top + r}Q${x - thick / 2} ${top} ${x - thick / 2 + r} ${top}H${x + thick / 2 - r}Q${x + thick / 2} ${top} ${x + thick / 2} ${top + r}V${HEIGHT}Z`}
                />
              )}
              <text className="bar-tick" x={x} y={HEIGHT + 17} textAnchor="middle">
                {bar.tick}
              </text>
            </g>
          );
        })}
        {reference && reference.value <= max && (
          <g className="reference" aria-hidden="true">
            <line x1={LEFT} x2={width} y1={y(reference.value)} y2={y(reference.value)} />
            <text x={width} y={y(reference.value) - 7} textAnchor="end">
              {reference.label}
            </text>
          </g>
        )}
      </svg>
      <p className="chart-readout" aria-live="polite">
        {focus === null ? (
          'Sin pasos en este periodo.'
        ) : (
          <>
            <strong>{format(bars[focus].value)}</strong> {bars[focus].name}
            {active === null && ', lo más alto del periodo'}
          </>
        )}
      </p>
    </div>
  );
}
