import { LocateFixed, Users } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTrip } from '../app/trip';
import { formatFullDay, formatInt, formatKm, plural } from '../domain/format';
import { dailyAverage, stepsToKm } from '../domain/journey';
import { PLACES, ROUTE_KM, STAGES, type Place, type Stage } from '../domain/route';
import { drawMapBand } from '../scene/mapband';
import { Sheet } from '../ui/Sheet';
import { Still } from '../ui/Still';
import { Walker } from '../ui/Walker';

const PX_PER_KM = 1.5;
const MIN_STAGE = 290;
const TOP_SPACE = 190;
const BOTTOM_SPACE = 90;
const SANS = '"Alegreya Sans", system-ui, sans-serif';
const SERIF = '"Alegreya Variable", Georgia, serif';

const ruler = document.createElement('canvas').getContext('2d')!;
const textWidth = (text: string, font: string) => {
  ruler.font = font;
  return ruler.measureText(text).width;
};

/** Hueco de una etiqueta: en el lado contrario al que se inclina el sendero, y en dos líneas si no cabe en una. */
interface Spot {
  y: number;
  side: 'left' | 'right';
  room: number;
  height: number;
}

/** Geometría del sendero: la salida queda abajo y el final, arriba. */
function layoutTrail(width: number) {
  const heights = STAGES.map((s, i) => {
    const natural = Math.max(MIN_STAGE, (s.to - s.from) * PX_PER_KM);
    return Math.round(natural + (i === 0 ? BOTTOM_SPACE : 0) + (i === STAGES.length - 1 ? TOP_SPACE : 0));
  });
  const total = heights.reduce((a, b) => a + b, 0);
  let bottom = total;
  const tops = heights.map((h) => (bottom -= h));

  const yOf = (km: number) => {
    const i = Math.max(0, STAGES.findIndex((s) => km <= s.to));
    const stage = STAGES[i];
    const from = tops[i] + heights[i] - (i === 0 ? BOTTOM_SPACE : 0);
    const to = tops[i] + (i === STAGES.length - 1 ? TOP_SPACE : 0);
    return from + ((km - stage.from) / (stage.to - stage.from)) * (to - from);
  };
  const xOf = (y: number) => {
    const d = total - y;
    const swing = Math.sin(d / 118) * 0.62 + Math.sin(d / 71 + 1.9) * 0.3 + Math.sin(d / 263 + 0.6) * 0.32;
    // El último tramo sube recto hacia la montaña.
    const centered = Math.min(1, Math.max(0, (y - TOP_SPACE) / 120));
    return width / 2 + swing * width * 0.25 * centered;
  };
  const line = (fromY: number, toY: number) => {
    const points: string[] = [];
    for (let y = fromY; y > toY; y -= 9) points.push(`${xOf(y).toFixed(1)} ${y.toFixed(1)}`);
    points.push(`${xOf(toY).toFixed(1)} ${toY.toFixed(1)}`);
    return `M${points.join('L')}`;
  };
  const spot = (y: number, needed: number, margin: number): Spot => {
    const x = xOf(y);
    const side = x > width / 2 ? 'left' : 'right';
    const room = (side === 'left' ? x : width - x) - margin;
    return { y, side, room, height: needed > room ? 48 : 26 };
  };

  const labels = PLACES.map((p) => {
    const weight = p.kind === 'place' ? 800 : 500;
    const needed = textWidth(`${p.name} `, `${weight} 16px ${SANS}`) + textWidth(formatInt(p.km), `${weight} 15px ${SANS}`) + 18;
    return spot(yOf(p.km), needed, 28);
  });
  // El rótulo de cada etapa sube desde su comienzo hasta encontrar un hueco entre los lugares.
  const names = STAGES.map((stage) => {
    const needed = textWidth(stage.name, `700 17px ${SERIF}`) + 22;
    let name = spot(yOf(stage.from) - 30, needed, 36);
    while (labels.some((l) => l.side === name.side && Math.abs(l.y - name.y) < (l.height + name.height) / 2 + 3)) name = spot(name.y - 3, needed, 36);
    return name;
  });
  return { heights, tops, total, yOf, xOf, line, labels, names };
}

type TrailLayout = ReturnType<typeof layoutTrail>;

export function MapScreen() {
  const { journey, cloak, profile, demo } = useTrip();
  const boxRef = useRef<HTMLDivElement>(null);
  const hereRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<Place | null>(null);
  const [away, setAway] = useState(false);
  const night = useDarkMode();

  useLayoutEffect(() => {
    const box = boxRef.current!;
    const measure = () => setWidth(box.clientWidth);
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    measure();
    return () => observer.disconnect();
  }, []);

  const layout = useMemo(() => (width ? layoutTrail(width) : null), [width]);
  const hereY = layout?.yOf(journey.km) ?? 0;

  const locate = (behavior: ScrollBehavior) => hereRef.current?.scrollIntoView({ block: 'center', behavior });
  useLayoutEffect(() => {
    if (layout) locate('instant');
  }, [layout]);

  useEffect(() => {
    const here = hereRef.current;
    if (!here) return;
    const observer = new IntersectionObserver(([entry]) => setAway(!entry.isIntersecting));
    observer.observe(here);
    return () => observer.disconnect();
  }, [layout]);

  return (
    <div className="screen map-screen">
      <header className="map-head">
        <h1>El camino</h1>
        <p>
          Km {formatKm(journey.km)} de {formatInt(ROUTE_KM)}
        </p>
      </header>

      <div className="map" ref={boxRef} style={{ height: layout?.total }}>
        {layout && (
          <>
            {STAGES.map((stage, i) => (
              <Band key={stage.id} stage={stage} index={i} layout={layout} width={width} night={night} />
            ))}

            <svg className="map-path" width={width} height={layout.total} aria-hidden="true">
              <path className="path-edge" d={layout.line(layout.yOf(0), layout.yOf(ROUTE_KM))} />
              <path className="path-ahead" d={layout.line(layout.yOf(0), layout.yOf(ROUTE_KM))} />
              {journey.km > 0 && <path className="path-walked" d={layout.line(layout.yOf(0), hereY)} />}
            </svg>
            <div className="map-veil" style={{ height: Math.max(0, hereY - 40) }} />

            {STAGES.map((stage, i) => (
              <p key={stage.id} className="stage-name" style={{ top: layout.names[i].y, [layout.names[i].side]: 16, maxWidth: layout.names[i].room }}>
                {stage.name}
              </p>
            ))}

            <ul className="markers">
              {PLACES.map((place, i) => {
                const { y, side, room } = layout.labels[i];
                const reached = place.km <= journey.km;
                const known = reached || place.kind === 'place' || place === journey.nextPlace;
                return (
                  <li key={place.id} style={{ top: y, left: layout.xOf(y) }}>
                    <button
                      type="button"
                      className="marker"
                      data-kind={place.kind}
                      data-reached={reached}
                      data-side={side}
                      onClick={() => setSelected(place)}
                      aria-label={known ? `${place.name}, km ${formatInt(place.km)}${reached ? '' : ', por alcanzar'}` : `Lugar por descubrir, km ${formatInt(place.km)}`}
                    >
                      <span className="marker-dot" />
                      {known && (
                        <span className="marker-label" style={{ maxWidth: room }}>
                          {place.name} <small>{formatInt(place.km)}</small>
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>

            <div ref={hereRef} className="here" style={{ top: hereY, left: layout.xOf(hereY) }}>
              <Walker cloak={cloak} size={62} />
              <span>{demo ? 'Prueba' : profile.name || 'Tú'}</span>
            </div>
          </>
        )}
      </div>

      {away && (
        <button type="button" className="button primary locate" onClick={() => locate('smooth')}>
          <LocateFixed aria-hidden="true" />
          Mi posición
        </button>
      )}

      <p className="company">
        <Users aria-hidden="true" />
        Por ahora viajas en solitario. Cuando conectemos la app a un servicio online, tus amigos aparecerán en este mismo camino.
      </p>

      <PlaceSheet place={selected} onClose={() => setSelected(null)} />
    </div>
  );
}

function PlaceSheet({ place, onClose }: { place: Place | null; onClose: () => void }) {
  const { journey, cloak, log, startDate, today, stride } = useTrip();
  const arrival = place && journey.arrivals.find((a) => a.place.id === place.id);
  const left = place ? place.km - journey.km : 0;
  const average = dailyAverage(log, startDate, today);
  const days = average ? Math.ceil(left / stepsToKm(average, stride)) : null;
  const known = place && (arrival || place.kind === 'place' || place === journey.nextPlace);

  return (
    <Sheet open={place !== null} onClose={onClose} title={place ? (known ? place.name : 'Por descubrir') : ''}>
      {place && (
        <div className="arrival">
          {arrival ? (
            <>
              <Still place={place} cloak={cloak} />
              <p className="arrival-text">{place.text}</p>
              <p className="muted">
                Kilómetro {formatInt(place.km)}. {place.km === 0 ? 'Saliste' : 'Llegaste'} el {formatFullDay(arrival.date)}.
              </p>
            </>
          ) : (
            <p className="arrival-text">
              Está en el kilómetro {formatInt(place.km)}. Te faltan {formatKm(left)} km
              {days ? `: ${days === 1 ? 'cerca de un día' : `unos ${plural(days, 'día', 'días')}`} a tu ritmo actual.` : '.'}
            </p>
          )}
        </div>
      )}
    </Sheet>
  );
}

function Band({ stage, index, layout, width, night }: { stage: Stage; index: number; layout: TrailLayout; width: number; night: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const top = layout.tops[index];
  const height = layout.heights[index];

  // Cada franja se dibuja al acercarse y libera su memoria al alejarse.
  useEffect(() => {
    const canvas = ref.current!;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          drawMapBand(canvas, {
            id: stage.id,
            above: STAGES[index + 1]?.id,
            below: STAGES[index - 1]?.id,
            width,
            height,
            night,
            pathX: (y) => layout.xOf(top + y),
            finale: index === STAGES.length - 1,
          });
        } else {
          canvas.width = 0;
        }
      },
      { rootMargin: '500px 0px' },
    );
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [stage, index, layout, top, height, width, night]);

  return <canvas ref={ref} className="map-band" style={{ top, width, height }} aria-hidden="true" />;
}

function useDarkMode(): boolean {
  const query = '(prefers-color-scheme: dark)';
  const [dark, setDark] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const change = () => setDark(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);
  return dark;
}
