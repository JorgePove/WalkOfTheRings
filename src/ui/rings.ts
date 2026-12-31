import { hash } from '../domain/random';

/** Contorno orgánico, como el de un tronco cortado: casi un círculo, pero no del todo. */
export function ringPath(cx: number, cy: number, r: number, seed: number, wobble = 0.03): string {
  const lobes = 5;
  const phase = hash(1, seed) * Math.PI * 2;
  const points = Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    const k =
      1 +
      wobble * (Math.sin(a * 2 + phase) * 0.6 + Math.sin(a * 3 + phase * 1.7) * 0.5 + Math.sin(a * lobes + phase * 2.3) * 0.3);
    return [cx + Math.cos(a) * r * k, cy + Math.sin(a) * r * k];
  });
  return `M${points.map(([x, y]) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}Z`;
}
