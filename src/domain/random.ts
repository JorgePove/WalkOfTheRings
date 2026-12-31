/** Número pseudoaleatorio en [0, 1) que siempre sale igual para la misma entrada. */
export function hash(n: number, seed = 0): number {
  let h = Math.imul(n | 0, 374761393) ^ Math.imul((seed | 0) + 0x9e3779b9, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
