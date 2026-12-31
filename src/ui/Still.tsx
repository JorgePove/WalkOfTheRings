import { useEffect, useRef } from 'react';
import { hash } from '../domain/random';
import { stageIndexOf, type Place } from '../domain/route';
import { renderStill } from '../scene/scene';

const HOURS = [8.6, 10.5, 17.6, 19.4, 20.2, 22.4];

/** Ilustración fija de un lugar del camino. Se pinta cuando está a punto de verse. */
export function Still({ place, cloak }: { place: Place; cloak: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const paint = () => {
      const width = canvas.clientWidth;
      if (!width) return;
      const hour = HOURS[Math.floor(hash(place.km, 5) * HOURS.length)];
      const date = new Date(2026, 8, 24, Math.floor(hour), (hour % 1) * 60);
      renderStill(canvas, { km: place.km, stage: stageIndexOf(place), date, weather: 'clear', cloak }, width, Math.round(width * 0.56));
    };
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        observer.disconnect();
        paint();
      },
      { rootMargin: '300px' },
    );
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [place, cloak]);

  return <canvas ref={ref} className="still" role="img" aria-label={`Ilustración de ${place.name}`} />;
}
