import { LocateFixed, UserPlus } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useTrip } from '../app/trip';
import { cloakColor } from '../data/cloaks';
import { useData } from '../data/store';
import { routePoint } from '../domain/atlas';
import { frodoKm } from '../domain/fellowship';
import { formatInt, formatKm } from '../domain/format';
import { PLACES, ROUTE_KM, STAGES, type Place, type Stage } from '../domain/route';
import { STORY, type StoryEvent } from '../domain/story';
import { drawMapBand } from '../scene/mapband';
import { CompanySheet } from '../ui/Company';
import { SANS, textWidth, TITLE } from '../ui/measure';
import { PlaceSheet } from '../ui/PlaceSheet';
import { Portrait } from '../ui/Portrait';
import { StorySheet } from '../ui/Story';
import { useDarkMode } from '../ui/useDarkMode';
import { Walker } from '../ui/Walker';
import { openWorldAt, showMap, useMapView, useMapVisits } from './mapState';
import { WorldView } from './WorldView';

const PX_PER_KM = 1.5;
const MIN_STAGE = 290;
const TOP_SPACE = 190;
const BOTTOM_SPACE = 90;
/** Separación mínima entre dos figuras al lado del sendero. */
const FIGURE_GAP = 74;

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
    const needed = textWidth(stage.name, `19px ${TITLE}`) + 24;
    let name = spot(yOf(stage.from) - 30, needed, 36);
    while (labels.some((l) => l.side === name.side && Math.abs(l.y - name.y) < (l.height + name.height) / 2 + 3)) name = spot(name.y - 3, needed, 36);
    return name;
  });
  return { heights, tops, total, yOf, xOf, line, labels, names };
}

type TrailLayout = ReturnType<typeof layoutTrail>;

/** El mapa, en sus dos vistas: el sendero hacia arriba y la Tierra Media entera. */
export function MapScreen() {
  const { journey } = useTrip();
  const view = useMapView();
  const visits = useMapVisits();

  return (
    <div className="screen map-screen" data-view={view}>
      <header className="map-head">
        <h1>{view === 'trail' ? 'El camino' : 'Tierra Media'}</h1>
        <p>
          Km {formatKm(journey.km)} de {formatInt(ROUTE_KM)}
        </p>
        <div className="segments" role="group" aria-label="Vista del mapa">
          <button type="button" aria-pressed={view === 'trail'} onClick={() => showMap('trail')}>
            Sendero
          </button>
          <button type="button" aria-pressed={view === 'world'} onClick={() => showMap('world')}>
            Tierra Media
          </button>
        </div>
      </header>
      {view === 'trail' ? <TrailView /> : <WorldView key={visits} />}
    </div>
  );
}

function TrailView() {
  const { journey, cloak, profile, demo, dayOf, today, now } = useTrip();
  const { companions } = useData();
  const boxRef = useRef<HTMLDivElement>(null);
  const hereRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [selected, setSelected] = useState<Place | null>(null);
  const [story, setStory] = useState<StoryEvent | null>(null);
  const [inviting, setInviting] = useState(false);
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

  // Frodo y los amigos, al lado del sendero al que se inclina: en el otro van los rótulos.
  const others = useMemo(() => {
    if (!layout) return [];
    const frodo = frodoKm(dayOf(today) - 1 + (now.getHours() * 60 + now.getMinutes()) / 1440);
    const all = [
      { id: 'frodo', name: 'Frodo y Sam', km: frodo, cloak: null },
      ...companions.map((c) => ({ id: c.id, name: c.name, km: c.km, cloak: cloakColor(c.cloak) })),
    ].sort((a, b) => b.km - a.km);
    let last = -Infinity;
    return all.map((p) => {
      let y = Math.max(layout.yOf(p.km), last + FIGURE_GAP);
      let offset = 46;
      // Al lado de tu figura hace falta más hueco. Si no lo hay, se sitúa delante o detrás.
      if (Math.abs(y - hereY) < FIGURE_GAP) {
        const x = layout.xOf(y);
        if (Math.min(x, width - x) - 34 > 76) offset = 76;
        else y = p.km > journey.km ? hereY - FIGURE_GAP : hereY + FIGURE_GAP;
      }
      last = y;
      const x = layout.xOf(y);
      return { ...p, y, x: x + (x > width / 2 ? 1 : -1) * offset };
    });
  }, [layout, companions, dayOf, today, now, width, hereY, journey.km]);

  return (
    <>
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
              {STORY.map((s) => {
                if (PLACES.some((p) => p.km === s.km)) return null;
                const y = layout.yOf(s.km);
                const reached = s.km <= journey.km;
                return (
                  <li key={s.id} style={{ top: y, left: layout.xOf(y) }}>
                    <button type="button" className="story-dot" data-reached={reached} onClick={() => setStory(s)} aria-label={reached ? s.title : `Suceso por descubrir, km ${formatInt(s.km)}`} />
                  </li>
                );
              })}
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

            {others.map((p) => (
              <button key={p.id} type="button" className="fellow" style={{ top: p.y, left: p.x }} onClick={() => openWorldAt(routePoint(p.km), p.id)} aria-label={`${p.name}, km ${formatInt(p.km)}. Ver en la Tierra Media`}>
                {p.cloak ? <Walker cloak={p.cloak} size={50} /> : <Portrait who="frodo" size={38} />}
                <span>{p.name}</span>
              </button>
            ))}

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

      <div className="company">
        <button type="button" className="button wide" onClick={() => setInviting(true)}>
          <UserPlus aria-hidden="true" />
          Compartir el viaje
        </button>
      </div>

      <PlaceSheet place={selected} onClose={() => setSelected(null)} />
      <StorySheet story={story} onClose={() => setStory(null)} />
      <CompanySheet open={inviting} onClose={() => setInviting(false)} />
    </>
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
