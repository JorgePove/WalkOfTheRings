import { useEffect, useLayoutEffect, useRef, type PointerEvent } from 'react';
import type { Weather } from '../domain/events';
import { Scene } from '../scene/scene';

interface Props {
  km: number;
  /** Desde dónde empieza a andar al abrir la pantalla. Después sigue desde donde esté. */
  from: number;
  date: Date;
  weather: Weather;
  cloak: string;
  /** Alto que tapa la interfaz por abajo, en píxeles. */
  inset: number;
  label: string;
  onTone?: (tone: 'light' | 'dark') => void;
  onArrive?: () => void;
}

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Paisaje animado a pantalla completa. Se puede arrastrar para mirar alrededor. */
export function Landscape({ km, from, date, weather, cloak, inset, label, onTone, onArrive }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Scene | null>(null);
  const insetRef = useRef(inset);
  const shownKm = useRef<number | null>(null);
  const dragX = useRef<number | null>(null);
  const callbacks = useRef({ onTone, onArrive });
  callbacks.current = { onTone, onArrive };
  insetRef.current = inset;

  useLayoutEffect(() => {
    const canvas = canvasRef.current!;
    const scene = new Scene(canvas);
    sceneRef.current = scene;
    scene.still = reducedMotion();
    scene.onTone = (tone) => callbacks.current.onTone?.(tone);
    scene.onArrive = () => callbacks.current.onArrive?.();
    const fit = () => scene.resize(canvas.clientWidth, canvas.clientHeight, insetRef.current);
    const observer = new ResizeObserver(fit);
    observer.observe(canvas);
    fit();
    scene.start();
    return () => {
      observer.disconnect();
      scene.stop();
      sceneRef.current = null;
      shownKm.current = null;
    };
  }, []);

  useLayoutEffect(() => {
    const canvas = canvasRef.current!;
    sceneRef.current?.resize(canvas.clientWidth, canvas.clientHeight, inset);
  }, [inset]);

  const time = date.getTime();
  useEffect(() => {
    const scene = sceneRef.current!;
    const moved = shownKm.current !== km;
    const start = shownKm.current === null ? from : Math.max(from, scene.position);
    shownKm.current = km;
    const walks = moved && km - start > 0.02 && !scene.still;
    if (walks) scene.walkTo(km, start);
    scene.set({ km, date: new Date(time), weather, cloak });
    if (moved && !walks) callbacks.current.onArrive?.();
    // `from` cambia al llegar y no debe repetir el paseo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [km, time, weather, cloak]);

  const move = (event: PointerEvent) => {
    if (dragX.current === null) return;
    sceneRef.current?.dragBy(event.clientX - dragX.current);
    dragX.current = event.clientX;
  };
  const end = () => {
    dragX.current = null;
    sceneRef.current?.release();
  };

  return (
    <canvas
      ref={canvasRef}
      className="landscape"
      role="img"
      aria-label={label}
      onPointerDown={(event) => {
        dragX.current = event.clientX;
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    />
  );
}
