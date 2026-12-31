import { hash } from '../domain/random';

export { hash };

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, min = 0, max = 1) => Math.min(max, Math.max(min, x));
export const smooth = (t: number) => t * t * (3 - 2 * t);
export const smoothstep = (from: number, to: number, x: number) => smooth(clamp((x - from) / (to - from)));

/** Ruido suave de una dimensión, en [0, 1]. */
export function noise(x: number, seed: number): number {
  const i = Math.floor(x);
  return lerp(hash(i, seed), hash(i + 1, seed), smooth(x - i));
}

/** Varias octavas de ruido sumadas: colinas con detalle. */
export function fbm(x: number, seed: number, octaves = 3): number {
  let sum = 0;
  let amp = 0.5;
  let total = 0;
  for (let i = 0; i < octaves; i += 1) {
    sum += noise(x * 2 ** i, seed + i * 31) * amp;
    total += amp;
    amp *= 0.5;
  }
  return sum / total;
}

/** Generador con estado para dibujar un objeto siempre igual a partir de su semilla. */
export function sequence(seed: number): () => number {
  let i = 0;
  return () => hash(i++, seed);
}
