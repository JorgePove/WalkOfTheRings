import { useEffect, useRef } from 'react';
import { css, lab, shift } from '../scene/color';
import { drawTraveler } from '../scene/traveler';

/** El caminante de cada persona, en pequeño, con el color de su capa. */
export function Walker({ cloak, size = 48 }: { cloak: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const color = lab(cloak);
    drawTraveler(ctx, size * 0.47, size * 0.93, size * 0.8, 0.9, 0.55, 0, {
      cloak,
      cloakLight: css(shift(color, 0.09)),
      cloakShade: css(shift(color, -0.09)),
      leather: '#7d5636',
      leatherShade: '#553824',
      inside: '#2a1f1c',
      scarf: '#e9dcc0',
      wood: '#6a4a30',
      lamp: '#ffd98f',
      lampAmount: 0,
    });
  }, [cloak, size]);

  return <canvas ref={ref} style={{ width: size, height: size }} aria-hidden="true" />;
}
