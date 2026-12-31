import { ChevronDown, LocateFixed, Minus, Plus, Route as RouteIcon, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useTrip } from '../app/trip';
import { cloakColor } from '../data/cloaks';
import { useData } from '../data/store';
import { routePoint } from '../domain/atlas';
import { frodoDayAt, LAST_DAY, routeWhere, storyTimeAt, trackOf, TRAVELERS, whereabouts } from '../domain/fellowship';
import { formatFullDay, formatInt, formatKm } from '../domain/format';
import type { Point } from '../domain/geometry';
import { PLACES, ROUTE_KM, type Place } from '../domain/route';
import { STORY, type StoryEvent } from '../domain/story';
import type { Camera, View } from '../scene/camera';
import { LABELS } from '../scene/worldlabels';
import { CompanySheet } from '../ui/Company';
import { SANS, textWidth } from '../ui/measure';
import { PlaceSheet } from '../ui/PlaceSheet';
import { Portrait } from '../ui/Portrait';
import { isWhite, StorySheet } from '../ui/Story';
import { FACES, faceSize, fullNames, groupTokens, type Token } from '../ui/tokens';
import { useDarkMode } from '../ui/useDarkMode';
import { Walker } from '../ui/Walker';
import { Pin, WorldMap, type WorldMapHandle } from '../ui/WorldMap';
import { mapState } from './mapState';

/** Rectángulo que ocupa la ruta, y sitio para las figuras y los rótulos de los bordes. */
const ROUTE_AREA = { left: 0, right: 838, top: -26, bottom: 595 };
const ROUTE_MARGIN = { left: 46, right: 70, top: 82, bottom: 34 };

/** La ruta entera, con hueco para quienes van por otros caminos. */
function wholeRoute(camera: Camera, tokens: Token[]): View {
  const ys = tokens.map((t) => t.at[1]);
  return camera.fit({ ...ROUTE_AREA, top: Math.min(ROUTE_AREA.top, ...ys), bottom: Math.max(ROUTE_AREA.bottom, ...ys) }, ROUTE_MARGIN);
}

/** Desde qué zoom se nombra cada lugar conocido y con qué prioridad. */
const PLACE_LABELS: Record<string, { rank: number; from: number }> = {
  hobbiton: { rank: 5, from: 0 },
  gamoburgo: { rank: 40, from: 0.95 },
  bree: { rank: 7, from: 0 },
  cima: { rank: 14, from: 0.5 },
  rivendel: { rank: 6, from: 0 },
  moria: { rank: 9, from: 0 },
  lothlorien: { rank: 11, from: 0 },
  amonhen: { rank: 25, from: 0.55 },
  cienaga: { rank: 27, from: 0.8 },
  morgul: { rank: 29, from: 1.05 },
  cirith: { rank: 41, from: 1.6 },
  destino: { rank: 8, from: 0 },
};

const nameWidth = (text: string) => textWidth(text, `700 14px ${SANS}`);

function gapText(token: Token, km: number): string {
  if (token.id === 'me') return `Km ${formatKm(km)}`;
  if (token.km === null) return token.where;
  const gap = token.km - km;
  if (Math.abs(gap) < 0.5) return 'A tu lado';
  return `${formatKm(Math.abs(gap))} km por ${gap > 0 ? 'delante' : 'detrás'}`;
}

function Face({ token, picked }: { token: Token; picked?: boolean }) {
  const size = faceSize(token);
  return (
    <span className={token.traveler ? 'medal' : 'figure'} data-picked={picked}>
      {token.traveler ? <Portrait who={token.traveler.id} white={token.white} size={size} /> : <Walker cloak={token.cloak!} size={size} />}
    </span>
  );
}

/** La Tierra Media entera, con la ruta y quién va por dónde. */
export function WorldView() {
  const { journey, cloak, today, now, dayOf, demo } = useTrip();
  const { companions } = useData();
  const night = useDarkMode();
  const mapRef = useRef<WorldMapHandle>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const cardsRef = useRef<HTMLDivElement>(null);
  /** Lo que tapa la interfaz por abajo, y dónde van los botones del mapa. */
  const [cover, setCover] = useState<{ inset: number; tools: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [compare, setCompare] = useState(mapState.compare);
  const [open, setOpen] = useState(mapState.panel);
  const [picked, setPicked] = useState(mapState.picked);
  const [place, setPlace] = useState<Place | null>(null);
  const [story, setStory] = useState<StoryEvent | null>(null);
  const [inviting, setInviting] = useState(false);
  Object.assign(mapState, { compare, picked, panel: open });

  const { km } = journey;
  const day = dayOf(today);
  const clock = (now.getHours() * 60 + now.getMinutes()) / 1440;
  const time = compare === 'day' ? day - 1 + clock : storyTimeAt(km);

  const tokens = useMemo((): Token[] => {
    const me: Token = { id: 'me', name: demo ? 'Prueba' : 'Tú', at: routePoint(km), km, where: routeWhere(km), text: `Llevas ${formatKm(km)} de ${formatInt(ROUTE_KM)} km.`, cloak };
    const friends = companions.map(
      (c): Token => ({ id: c.id, name: c.name, at: routePoint(c.km), km: c.km, where: routeWhere(c.km), text: `Es su posición del ${formatFullDay(c.updatedAt)}. Con un enlace nuevo se pone al día.`, cloak: cloakColor(c.cloak) }),
    );
    const cast = TRAVELERS.map((traveler): Token => ({ id: traveler.id, name: traveler.name, ...whereabouts(traveler, time), traveler, white: isWhite(time) }));
    return [me, ...friends, ...cast];
  }, [km, cloak, demo, companions, time]);

  const groups = useMemo(() => groupTokens(tokens, zoom, nameWidth), [tokens, zoom]);
  const selected = tokens.find((t) => t.id === picked) ?? null;
  const track = useMemo(() => (selected?.traveler ? trackOf(selected.traveler, time) : undefined), [selected?.traveler, time]);

  // En el móvil el panel tapa el mapa de lado a lado. En pantallas anchas flota en una esquina, sobre el mar.
  useLayoutEffect(() => {
    const measure = () => {
      const box = boxRef.current!.getBoundingClientRect();
      const panel = panelRef.current!.getBoundingClientRect();
      const floating = panel.width < box.width * 0.8;
      const inset = floating ? box.bottom - panel.bottom : box.bottom - panel.top - 22;
      setCover((old) => (old && Math.abs(old.inset - inset) < 1 ? old : { inset, tools: floating ? inset : inset + 34 }));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(boxRef.current!);
    observer.observe(panelRef.current!);
    measure();
    return () => observer.disconnect();
  }, []);

  const start = (camera: Camera) => mapState.camera ?? wholeRoute(camera, tokens);
  const onMove = useCallback((view: View) => {
    mapState.camera = view;
    setZoom(2 ** (Math.round(Math.log2(view.k) * 4) / 4));
  }, []);

  const flyTo = ([x, y]: Point) => {
    const { camera } = mapRef.current!;
    camera.flyTo({ x, y, k: Math.max(camera.view.k, 1.35) });
  };
  const pick = (token: Token) => {
    setPicked(token.id);
    flyTo(token.at);
  };
  // Al comparar con otro momento, la vista sigue a quien se estaba mirando.
  const compared = useRef(compare);
  useEffect(() => {
    if (compared.current === compare) return;
    compared.current = compare;
    if (selected) flyTo(selected.at);
  }, [compare, selected]);
  /** Pulsar varias veces un grupo va pasando por quienes lo forman. */
  const pickFrom = (group: Token[]) => pick(group[(group.findIndex((t) => t.id === picked) + 1) % group.length]);

  useEffect(() => {
    cardsRef.current?.querySelector('[aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }, [picked]);

  return (
    <div className="world-view" ref={boxRef}>
      {/* Hasta saber cuánto tapa el panel no se puede encuadrar el mapa. */}
      {cover && (
        <WorldMap ref={mapRef} night={night} inset={cover.inset} walkedKm={km} track={track} start={start} onMove={onMove} label="Mapa de la Tierra Media. Muévete con las flechas y usa + y − para acercarte o alejarte.">
          {LABELS.map((l) => (
            <Pin key={l.id} at={l.at} rank={l.rank} from={l.from} className={`map-label ${l.kind}`} style={l.turn ? ({ '--turn': `${l.turn}deg` } as CSSProperties) : undefined}>
              {l.text}
            </Pin>
          ))}

          {STORY.map((s) =>
            PLACES.some((p) => p.km === s.km) ? null : (
              <Pin key={s.id} at={routePoint(s.km)} from={1.5} loose>
                <button type="button" className="story-dot" data-reached={s.km <= km} onClick={() => setStory(s)} aria-label={s.km <= km ? s.title : `Suceso por descubrir, km ${formatInt(s.km)}`} />
              </Pin>
            ),
          )}

          {PLACES.map((p) => {
            const reached = p.km <= km;
            const named = PLACE_LABELS[p.id];
            const known = reached || named || p === journey.nextPlace;
            return (
              <Pin key={p.id} at={routePoint(p.km)} from={named ? 0 : 1.9} loose>
                <button type="button" className="place-dot" data-kind={p.kind} data-reached={reached} onClick={() => setPlace(p)} aria-label={`${known ? p.name : 'Lugar por descubrir'}, km ${formatInt(p.km)}`} />
              </Pin>
            );
          })}
          {PLACES.map((p, i) => {
            const named = PLACE_LABELS[p.id];
            if (!named && p.km > km) return null;
            return (
              <Pin key={p.id} at={routePoint(p.km)} rank={named?.rank ?? 80 + i} from={named?.from ?? 2.6} className="map-label place">
                <button type="button" tabIndex={-1} aria-hidden="true" onClick={() => setPlace(p)}>
                  {p.name}
                </button>
              </Pin>
            );
          })}

          {[...groups].reverse().map(({ tokens: members, name, side }) => {
            const [first] = members;
            const extra = members.length - FACES;
            return (
              <Pin key={first.id} at={first.at} solid className="token" style={{ zIndex: first.id === 'me' ? 3 : first.traveler ? 1 : 2 }}>
                <button type="button" className="token-faces" data-tip={members.length > 1 || !!first.traveler} aria-label={`${fullNames(members)}. ${first.where}`} onClick={() => pickFrom(members)}>
                  {members.slice(0, FACES).map((t) => (
                    <Face key={t.id} token={t} picked={t.id === picked} />
                  ))}
                  {extra > 0 && <span className="token-more">+{extra}</span>}
                </button>
                {side !== 'none' && (
                  <span className="token-name" data-side={side} data-me={first.id === 'me'}>
                    {name}
                  </span>
                )}
              </Pin>
            );
          })}
        </WorldMap>
      )}

      <div className="map-tools" style={{ bottom: cover?.tools }}>
        <button type="button" className="zoom" onClick={() => mapRef.current!.camera.zoomAt(1.5)} aria-label="Acercar">
          <Plus aria-hidden="true" />
        </button>
        <button type="button" className="zoom" onClick={() => mapRef.current!.camera.zoomAt(1 / 1.5)} aria-label="Alejar">
          <Minus aria-hidden="true" />
        </button>
        <button type="button" onClick={() => pick(tokens[0])} aria-label="Ir a mi posición">
          <LocateFixed aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => {
            setPicked(null);
            const { camera } = mapRef.current!;
            camera.flyTo(wholeRoute(camera, tokens));
          }}
          aria-label="Ver toda la ruta"
        >
          <RouteIcon aria-hidden="true" />
        </button>
      </div>

      <section className="panel roster" ref={panelRef} aria-label="Quién va por dónde" data-open={open}>
        <button type="button" className="roster-handle" aria-expanded={open} onClick={() => setOpen(!open)} aria-label={open ? 'Encoger el panel' : 'Desplegar el panel'}>
          <ChevronDown aria-hidden="true" />
        </button>
        {open && (
          <>
            <div className="segments" role="group" aria-label="Comparar con la Comunidad">
              <button type="button" aria-pressed={compare === 'day'} onClick={() => setCompare('day')}>
                El mismo día
              </button>
              <button type="button" aria-pressed={compare === 'place'} onClick={() => setCompare('place')}>
                En este mismo punto
              </button>
            </div>
            <p className="roster-text" aria-live="polite">
              {selected ? (
                <>
                  <strong>{selected.name}</strong> · {selected.where}
                  <br />
                  {selected.text}
                </>
              ) : compare === 'day' ? (
                day > LAST_DAY ? (
                  `Llevas ${formatInt(day)} días de viaje. La Comunidad acabó el suyo el día ${LAST_DAY}.`
                ) : (
                  `Hoy es tu día ${formatInt(day)} de viaje. Así iban los demás en su día ${formatInt(day)}, desde que Frodo salió de casa.`
                )
              ) : (
                `Frodo pasó por aquí en su día ${formatInt(frodoDayAt(km))}, y los demás estaban donde ves. Tú vas por el día ${formatInt(day)}.`
              )}
            </p>
          </>
        )}
        <div className="cards" ref={cardsRef}>
          {tokens.map((t) => (
            <button key={t.id} type="button" className="card" aria-pressed={t.id === picked} onClick={() => (t.id === picked ? setPicked(null) : pick(t))}>
              <Face token={t} />
              <span>
                <strong>{t.name}</strong>
                <small>{gapText(t, km)}</small>
              </span>
            </button>
          ))}
          <button type="button" className="card invite-card" onClick={() => setInviting(true)}>
            <UserPlus aria-hidden="true" />
            <span>
              <strong>Compañía</strong>
              <small>Invita y añade a gente</small>
            </span>
          </button>
        </div>
      </section>

      <PlaceSheet place={place} onClose={() => setPlace(null)} />
      <StorySheet story={story} onClose={() => setStory(null)} />
      <CompanySheet open={inviting} onClose={() => setInviting(false)} />
    </div>
  );
}
