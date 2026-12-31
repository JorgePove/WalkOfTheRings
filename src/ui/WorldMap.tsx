import { useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode, type Ref } from 'react';
import { routeBetween, WORLD } from '../domain/atlas';
import type { Point } from '../domain/geometry';
import { ROUTE_KM } from '../domain/route';
import { Camera, type View } from '../scene/camera';
import { DAY, drawWorld, NIGHT } from '../scene/worldmap';

/** Resolución del mapa entero que queda de fondo mientras se mueve, en píxeles por milla. */
const BASE_K = 0.9;
const MAX_K = 4.2;
/** Lo que se dibuja de más alrededor de lo visible, para poder arrastrar un poco sin repintar. */
const MARGIN = 0.18;
const TAP = 6;

const pathOf = (points: readonly Point[]) => `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}`;
const WHOLE_ROUTE = pathOf(routeBetween(0, ROUTE_KM));

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

interface PinProps {
  at: Point;
  /** Menos es más importante: decide quién se queda el sitio cuando dos rótulos chocan. */
  rank?: number;
  /** Zoom mínimo para enseñarlo, en píxeles por milla. */
  from?: number;
  /** Siempre visible, y los demás se apartan. */
  solid?: boolean;
  /** Se enseña aunque caiga encima de otro, y no quita sitio a nadie. */
  loose?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

/** Algo clavado en un punto del mapa que no cambia de tamaño con el zoom. */
export function Pin({ at, rank = 0, from = 0, solid, loose, className = '', style, children }: PinProps) {
  return (
    <div className={`pin ${className}`} data-x={at[0]} data-y={at[1]} data-rank={rank} data-from={from} data-solid={solid || undefined} data-loose={loose || undefined} style={style}>
      <div className="pin-body">{children}</div>
    </div>
  );
}

interface Placed {
  el: HTMLElement;
  x: number;
  y: number;
  rank: number;
  from: number;
  solid: boolean;
  loose: boolean;
  /** Caja del contenido respecto al punto, en píxeles. */
  box: [left: number, top: number, right: number, bottom: number];
}

export interface WorldMapHandle {
  camera: Camera;
}

interface Props {
  ref: Ref<WorldMapHandle>;
  night: boolean;
  /** Alto que tapa la interfaz por abajo. */
  inset: number;
  walkedKm: number;
  /** Camino de un personaje, en trozos. */
  track?: Point[][];
  start: (camera: Camera) => View;
  onMove?: (view: View) => void;
  label: string;
  children: ReactNode;
}

export function WorldMap({ ref, night, inset, walkedKm, track, start, onMove, label, children }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const baseRef = useRef<HTMLCanvasElement>(null);
  const sharpRef = useRef<HTMLCanvasElement>(null);
  const routeRef = useRef<SVGGElement>(null);
  const pinsRef = useRef<HTMLDivElement>(null);
  const callbacks = useRef({ onMove });
  callbacks.current = { onMove };

  const engine = useRef<ReturnType<typeof createEngine> | null>(null);
  const insetRef = useRef(inset);
  insetRef.current = inset;

  useLayoutEffect(() => {
    const box = boxRef.current!;
    const made = createEngine(baseRef.current!, sharpRef.current!, routeRef.current!, pinsRef.current!, (view) => callbacks.current.onMove?.(view));
    engine.current = made;
    made.camera.still = reducedMotion();
    let placed = false;
    const fit = () => {
      if (!box.clientWidth || !box.clientHeight) return;
      made.camera.resize(box.clientWidth, box.clientHeight, insetRef.current, placed ? undefined : start);
      placed = true;
    };
    const observer = new ResizeObserver(fit);
    observer.observe(box);
    fit();
    const wheel = (event: WheelEvent) => {
      event.preventDefault();
      made.camera.stop();
      const rect = box.getBoundingClientRect();
      const lines = event.deltaMode === 1 ? 16 : 1;
      const speed = event.ctrlKey ? 0.011 : 0.0018;
      made.camera.zoomAt(Math.exp(-event.deltaY * lines * speed), event.clientX - rect.left, event.clientY - rect.top);
    };
    box.addEventListener('wheel', wheel, { passive: false });
    return () => {
      observer.disconnect();
      box.removeEventListener('wheel', wheel);
      made.destroy();
      engine.current = null;
    };
    // El punto de partida solo se usa al montar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useLayoutEffect(() => {
    const { clientWidth, clientHeight } = boxRef.current!;
    if (clientWidth && clientHeight) engine.current!.camera.resize(clientWidth, clientHeight, inset);
  }, [inset]);

  useLayoutEffect(() => engine.current!.setNight(night), [night]);

  // Los rótulos y los personajes pueden haber cambiado con cualquier dibujado.
  useLayoutEffect(() => engine.current!.refreshPins());

  useImperativeHandle(ref, () => ({
    get camera() {
      return engine.current!.camera;
    },
  }));

  const gesture = useGestures(boxRef, engine);
  const walked = useMemo(() => (walkedKm > 0 ? pathOf(routeBetween(0, walkedKm)) : null), [walkedKm]);
  const trackPath = useMemo(() => track?.map(pathOf).join(''), [track]);

  const onKeyDown = (event: KeyboardEvent) => {
    const { camera } = engine.current!;
    const moves: Record<string, () => void> = {
      ArrowLeft: () => camera.panBy(90, 0),
      ArrowRight: () => camera.panBy(-90, 0),
      ArrowUp: () => camera.panBy(0, 90),
      ArrowDown: () => camera.panBy(0, -90),
      '+': () => camera.zoomAt(1.35),
      '-': () => camera.zoomAt(1 / 1.35),
    };
    if (event.target !== event.currentTarget || !moves[event.key]) return;
    event.preventDefault();
    camera.stop();
    moves[event.key]();
  };

  return (
    <div ref={boxRef} className="world" role="group" aria-label={label} tabIndex={0} onKeyDown={onKeyDown} {...gesture}>
      <canvas ref={baseRef} className="world-layer" aria-hidden="true" />
      <canvas ref={sharpRef} className="world-layer" aria-hidden="true" />
      <svg className="world-route" aria-hidden="true">
        <g ref={routeRef}>
          <path className="route-halo" d={WHOLE_ROUTE} />
          <path className="route-ahead" d={WHOLE_ROUTE} />
          {trackPath && <path className="route-halo" d={trackPath} />}
          {trackPath && <path className="route-track" d={trackPath} />}
          {walked && <path className="route-walked-edge" d={walked} />}
          {walked && <path className="route-walked" d={walked} />}
        </g>
      </svg>
      <div ref={pinsRef} className="world-pins">
        {children}
      </div>
    </div>
  );
}

function createEngine(base: HTMLCanvasElement, sharp: HTMLCanvasElement, route: SVGGElement, pinsRoot: HTMLElement, onMove: (view: View) => void) {
  let night = false;
  /** Zoom con el que están colocados la ruta y los rótulos. */
  let placedK = 0;
  let painted: { left: number; top: number; right: number; bottom: number; k: number } | null = null;
  let pins: Placed[] = [];
  let sorted = 0;
  let timer = 0;
  let baseTimer = 0;

  const seen = () => {
    const { view, width, height, inset } = camera;
    const x = width / 2 / view.k;
    const y = (height - inset) / 2;
    return { left: view.x - x, right: view.x + x, top: view.y - y / view.k, bottom: view.y + (height - y) / view.k };
  };

  const paint = () => {
    const { k } = camera.view;
    const area = seen();
    const mx = (area.right - area.left) * MARGIN;
    const my = (area.bottom - area.top) * MARGIN;
    const left = Math.max(WORLD.left, area.left - mx);
    const top = Math.max(WORLD.top, area.top - my);
    const right = Math.min(WORLD.right, area.right + mx);
    const bottom = Math.min(WORLD.bottom, area.bottom + my);
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    sharp.width = Math.round((right - left) * k * dpr);
    sharp.height = Math.round((bottom - top) * k * dpr);
    sharp.style.width = `${(right - left) * k}px`;
    sharp.style.height = `${(bottom - top) * k}px`;
    const ctx = sharp.getContext('2d')!;
    ctx.setTransform(k * dpr, 0, 0, k * dpr, -left * k * dpr, -top * k * dpr);
    drawWorld(ctx, { left, top, right, bottom }, night ? NIGHT : DAY, 1 / k);
    painted = { left, top, right, bottom, k };
    place();
  };

  const paintBase = () => {
    base.width = Math.round((WORLD.right - WORLD.left) * BASE_K);
    base.height = Math.round((WORLD.bottom - WORLD.top) * BASE_K);
    const ctx = base.getContext('2d')!;
    ctx.setTransform(BASE_K, 0, 0, BASE_K, -WORLD.left * BASE_K, -WORLD.top * BASE_K);
    drawWorld(ctx, WORLD, night ? NIGHT : DAY, 1 / BASE_K);
  };

  const place = () => {
    const { k } = camera.view;
    const [ox, oy] = camera.toScreen([0, 0]);
    base.style.transform = `translate(${ox + WORLD.left * k}px, ${oy + WORLD.top * k}px) scale(${k / BASE_K})`;
    if (painted) sharp.style.transform = `translate(${ox + painted.left * k}px, ${oy + painted.top * k}px) scale(${k / painted.k})`;
    // Al arrastrar solo se mueven las capas enteras; lo de dentro se recoloca cuando cambia el zoom.
    route.ownerSVGElement!.style.transform = pinsRoot.style.transform = `translate(${ox}px, ${oy}px)`;
    if (placedK === k) return;
    placedK = k;
    route.setAttribute('transform', `scale(${k})`);
    for (const pin of pins) pin.el.style.transform = `translate(${pin.x * k}px, ${pin.y * k}px)`;
  };

  /** Enseña los rótulos que caben: primero los importantes, y después los que no los pisan. */
  const declutter = () => {
    const { k } = camera.view;
    sorted = k;
    const taken: number[][] = [];
    for (const pin of pins) {
      const box = [pin.x * k + pin.box[0], pin.y * k + pin.box[1], pin.x * k + pin.box[2], pin.y * k + pin.box[3]];
      const clash = !pin.solid && !pin.loose && taken.some((t) => box[0] < t[2] && box[2] > t[0] && box[1] < t[3] && box[3] > t[1]);
      const shown = pin.solid || (k >= pin.from && !clash);
      pin.el.toggleAttribute('data-off', !shown);
      if (shown && !pin.loose) taken.push(box);
    }
  };

  const camera = new Camera(WORLD, MAX_K, changed, { x: 0, y: 0, k: 1 });

  function changed(view: View) {
    place();
    if (Math.abs(view.k / sorted - 1) > 0.02) declutter();
    const area = seen();
    const covered = painted && painted.k === view.k && painted.left <= Math.max(WORLD.left, area.left) && painted.right >= Math.min(WORLD.right, area.right) && painted.top <= Math.max(WORLD.top, area.top) && painted.bottom >= Math.min(WORLD.bottom, area.bottom);
    clearTimeout(timer);
    if (!covered) timer = window.setTimeout(paint, painted ? 110 : 0);
    onMove(view);
  }

  return {
    camera,
    setNight(next: boolean) {
      if (next === night && painted) return;
      night = next;
      clearTimeout(timer);
      if (camera.width > 1) paint();
      clearTimeout(baseTimer);
      baseTimer = window.setTimeout(paintBase, 60);
    },
    refreshPins() {
      const { k } = camera.view;
      const found = [...pinsRoot.querySelectorAll<HTMLElement>('.pin')].map((el) => ({ el, x: Number(el.dataset.x), y: Number(el.dataset.y) }));
      found.forEach(({ el, x, y }) => {
        el.style.transform = `translate(${x * k}px, ${y * k}px)`;
      });
      pins = found
        .map(({ el, x, y }): Placed => {
          const rect = el.firstElementChild!.getBoundingClientRect();
          const { left: px, top: py } = el.getBoundingClientRect();
          return {
            el,
            x,
            y,
            rank: Number(el.dataset.rank),
            from: Number(el.dataset.from),
            solid: el.dataset.solid !== undefined,
            loose: el.dataset.loose !== undefined,
            box: [rect.left - px, rect.top - py, rect.right - px, rect.bottom - py],
          };
        })
        .sort((a, b) => Number(b.solid) - Number(a.solid) || a.rank - b.rank);
      declutter();
    },
    destroy() {
      camera.stop();
      clearTimeout(timer);
      clearTimeout(baseTimer);
    },
  };
}

type EngineRef = { current: ReturnType<typeof createEngine> | null };

/** Un dedo arrastra, dos hacen zoom y un doble toque acerca. */
function useGestures(boxRef: { current: HTMLDivElement | null }, engine: EngineRef) {
  const state = useRef({ pointers: new Map<number, Point>(), moved: 0, trail: [] as { t: number; x: number; y: number }[], lastTap: { t: 0, x: 0, y: 0 } });

  useEffect(() => {
    const { pointers } = state.current;
    return () => pointers.clear();
  }, []);

  const local = (event: PointerEvent): Point => {
    const rect = boxRef.current!.getBoundingClientRect();
    return [event.clientX - rect.left, event.clientY - rect.top];
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    const s = state.current;
    if (s.pointers.size === 0) s.moved = 0;
    engine.current!.camera.stop();
    s.pointers.set(event.pointerId, local(event));
    s.trail = [];
  };

  const onPointerMove = (event: PointerEvent) => {
    const s = state.current;
    const before = s.pointers.get(event.pointerId);
    if (!before) return;
    const { camera } = engine.current!;
    const now = local(event);
    s.moved += Math.hypot(now[0] - before[0], now[1] - before[1]);
    if (s.moved > TAP && !boxRef.current!.hasPointerCapture(event.pointerId)) boxRef.current!.setPointerCapture(event.pointerId);
    const other = [...s.pointers].find(([id]) => id !== event.pointerId)?.[1];
    s.pointers.set(event.pointerId, now);
    if (!other) {
      camera.panBy(now[0] - before[0], now[1] - before[1]);
      s.trail.push({ t: event.timeStamp, x: now[0], y: now[1] });
      s.trail = s.trail.filter((p) => event.timeStamp - p.t < 90);
      return;
    }
    const spread = (p: Point) => Math.max(12, Math.hypot(p[0] - other[0], p[1] - other[1]));
    const middle = (p: Point): Point => [(p[0] + other[0]) / 2, (p[1] + other[1]) / 2];
    const [m0, m1] = [middle(before), middle(now)];
    camera.panBy(m1[0] - m0[0], m1[1] - m0[1]);
    camera.zoomAt(spread(now) / spread(before), m1[0], m1[1]);
  };

  const onPointerUp = (event: PointerEvent) => {
    const s = state.current;
    const at = s.pointers.get(event.pointerId);
    if (!at) return;
    s.pointers.delete(event.pointerId);
    const { camera } = engine.current!;
    if (s.pointers.size > 0) {
      s.trail = [];
      return;
    }
    if (s.moved > TAP) {
      const [first, last] = [s.trail[0], s.trail.at(-1)];
      if (first && last && last.t - first.t > 12 && event.timeStamp - last.t < 60) camera.fling((last.x - first.x) / (last.t - first.t), (last.y - first.y) / (last.t - first.t));
      return;
    }
    if ((event.target as Element).closest('button')) return;
    const { lastTap } = s;
    if (event.timeStamp - lastTap.t < 320 && Math.hypot(at[0] - lastTap.x, at[1] - lastTap.y) < 30) {
      s.lastTap = { t: 0, x: 0, y: 0 };
      const { view } = camera;
      const k = Math.min(view.k * 2, MAX_K);
      const pull = 1 - view.k / k;
      const [cx, cy] = camera.toScreen([view.x, view.y]);
      camera.flyTo({ k, x: view.x + ((at[0] - cx) / view.k) * pull, y: view.y + ((at[1] - cy) / view.k) * pull }, 320);
    } else {
      s.lastTap = { t: event.timeStamp, x: at[0], y: at[1] };
    }
  };

  const onPointerCancel = (event: PointerEvent) => {
    state.current.pointers.delete(event.pointerId);
    state.current.trail = [];
  };

  /** Soltar después de arrastrar no cuenta como pulsar lo que haya debajo. */
  const onClickCapture = (event: { stopPropagation: () => void; preventDefault: () => void; detail: number }) => {
    if (event.detail > 0 && state.current.moved > TAP) {
      event.stopPropagation();
      event.preventDefault();
    }
  };

  return { onPointerDown, onPointerMove, onPointerUp, onPointerCancel, onClickCapture };
}
