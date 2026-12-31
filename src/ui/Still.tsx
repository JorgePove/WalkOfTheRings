import { useEffect, useRef } from 'react';
import type { Weather } from '../domain/events';
import type { Point } from '../domain/geometry';
import { hash } from '../domain/random';
import { stageIndexOf, type Place } from '../domain/route';
import { renderStill } from '../scene/scene';
import { DAY, drawWorld, NIGHT } from '../scene/worldmap';
import { useDarkMode } from './useDarkMode';

const HOURS = [8.6, 10.5, 17.6, 19.4, 20.2, 22.4];
const RATIO = 0.56;

/** Lienzo que se pinta una sola vez, cuando está a punto de verse. */
function LazyCanvas({ paint, label }: { paint: (canvas: HTMLCanvasElement, width: number, height: number) => void; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const latest = useRef(paint);
  latest.current = paint;

  useEffect(() => {
    const canvas = ref.current!;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting) || !canvas.clientWidth) return;
        observer.disconnect();
        latest.current(canvas, canvas.clientWidth, Math.round(canvas.clientWidth * RATIO));
      },
      { rootMargin: '300px' },
    );
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  return <canvas ref={ref} className="still" role="img" aria-label={label} />;
}

interface SceneryProps {
  km: number;
  stage: number;
  hour: number;
  weather?: Weather;
  cloak: string;
  label: string;
}

/** Paisaje fijo de un punto del camino, a una hora y con un tiempo. */
export function Scenery({ km, stage, hour, weather = 'clear', cloak, label }: SceneryProps) {
  const date = new Date(2026, 8, 24, Math.floor(hour), (hour % 1) * 60);
  return <LazyCanvas key={`${km}-${hour}-${weather}-${cloak}`} label={label} paint={(canvas, width, height) => renderStill(canvas, { km, stage, date, weather, cloak }, width, height)} />;
}

/** Ilustración de un lugar del camino. */
export function Still({ place, cloak }: { place: Place; cloak: string }) {
  return <Scenery km={place.km} stage={stageIndexOf(place)} hour={HOURS[Math.floor(hash(place.km, 5) * HOURS.length)]} cloak={cloak} label={`Ilustración de ${place.name}`} />;
}

/** Trozo del mapa de la Tierra Media con un punto en el centro. */
export function MapCrop({ at: [x, y], label }: { at: Point; label: string }) {
  const night = useDarkMode();
  return (
    <LazyCanvas
      key={`${x}-${y}-${night}`}
      label={label}
      paint={(canvas, width, height) => {
        const k = 1.25;
        const dpr = Math.min(3, window.devicePixelRatio || 1);
        const palette = night ? NIGHT : DAY;
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        const ctx = canvas.getContext('2d')!;
        const [left, top] = [x - width / 2 / k, y - height / 2 / k];
        ctx.setTransform(k * dpr, 0, 0, k * dpr, -left * k * dpr, -top * k * dpr);
        drawWorld(ctx, { left, top, right: left + width / k, bottom: top + height / k }, palette, 1 / k);
        for (const [r, fill] of [[7.5, palette.land], [5.4, palette.ember], [2, palette.land]] as const) {
          ctx.fillStyle = fill;
          ctx.beginPath();
          ctx.arc(x, y, r / k, 0, Math.PI * 2);
          ctx.fill();
        }
      }}
    />
  );
}
