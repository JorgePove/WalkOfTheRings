/** Color en OKLab. Al mezclar en este espacio, las transiciones no pasan por grises sucios. */
export type Lab = readonly [l: number, a: number, b: number];

const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toGamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
const byte = (c: number) => Math.round(Math.min(1, Math.max(0, toGamma(c))) * 255);

const parsed = new Map<string, Lab>();

export function lab(hex: string): Lab {
  const known = parsed.get(hex);
  if (known) return known;
  const n = parseInt(hex.slice(1), 16);
  const r = toLinear(((n >> 16) & 255) / 255);
  const g = toLinear(((n >> 8) & 255) / 255);
  const b = toLinear((n & 255) / 255);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const value: Lab = [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
  parsed.set(hex, value);
  return value;
}

export function css([L, a, b]: Lab, alpha = 1): string {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const r = byte(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
  const g = byte(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
  const bl = byte(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);
  return `rgba(${r},${g},${bl},${alpha})`;
}

export function mix(from: Lab, to: Lab, t: number): Lab {
  return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t];
}

/** Aclara (o, en negativo, oscurece) sin cambiar el tono. */
export function shift(color: Lab, amount: number): Lab {
  return [Math.min(1, Math.max(0, color[0] + amount)), color[1], color[2]];
}
