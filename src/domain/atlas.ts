import { curve, distance, type Point } from './geometry';
import { ROUTE_KM } from './route';

/**
 * Dónde cae cada kilómetro de la ruta en el mapa de la Tierra Media.
 *
 * Unidades: millas desde Hobbiton. La colocación es propia, hecha con las distancias conocidas y
 * la forma general de la geografía: no se ha calcado ningún mapa publicado.
 */

/** Puntos por los que pasa el sendero: [km, x, y]. */
const TRAIL: readonly (readonly [km: number, x: number, y: number])[] = [
  [0, 0, 0],
  [30, 14, 11],
  [66, 32, 20],
  [95, 46, 20],
  [115, 56, 15],
  [134, 66, 18],
  [155, 78, 22],
  [185, 93, 14],
  [215, 110, 2],
  [260, 134, -11],
  [300, 157, -13],
  [345, 178, -9],
  [385, 196, -2],
  [430, 219, 13],
  [490, 254, 16],
  [540, 291, 2],
  [590, 318, -20],
  [640, 346, -25],
  [690, 373, -12],
  [722, 390, -3],
  [735, 401, -8],
  [790, 398, 20],
  [850, 388, 50],
  [915, 380, 82],
  [980, 373, 112],
  [1045, 367, 140],
  [1130, 368, 164],
  [1168, 380, 171],
  [1215, 397, 174],
  [1252, 388, 186],
  [1285, 380, 197],
  [1306, 393, 201],
  [1328, 409, 203],
  [1350, 424, 204],
  [1392, 446, 208],
  [1438, 469, 208],
  [1480, 492, 207],
  [1500, 508, 214],
  [1535, 524, 224],
  [1600, 540, 250],
  [1668, 552, 282],
  [1735, 572, 313],
  [1800, 591, 341],
  [1862, 609, 364],
  [1930, 624, 383],
  [1995, 633, 398],
  [2055, 640, 411],
  [2105, 645, 427],
  [2112, 653, 428],
  [2148, 664, 420],
  [2196, 677, 415],
  [2245, 688, 421],
  [2290, 697, 431],
  [2325, 706, 441],
  [2360, 718, 451],
  [2398, 738, 463],
  [2418, 753, 476],
  [2430, 754, 488],
  [2476, 741, 520],
  [2530, 733, 548],
  [2588, 731, 574],
  [2622, 736, 591],
  [2640, 749, 594],
  [2658, 757, 589],
  [2675, 765, 584],
  [2692, 773, 576],
  [2720, 777, 552],
  [2745, 786, 527],
  [2765, 800, 521],
  [2800, 824, 529],
  [2825, 838, 543],
  [2850, 829, 556],
  [ROUTE_KM, 818, 560],
];

const STEPS = 10;

/** El sendero, muestreado: cada punto con su kilómetro. */
const SAMPLES: { km: number; at: Point }[] = (() => {
  const line = curve(
    TRAIL.map(([, x, y]) => [x, y] as const),
    STEPS,
  );
  const samples = [{ km: 0, at: line[0] }];
  for (let i = 0; i < TRAIL.length - 1; i += 1) {
    const piece = line.slice(i * STEPS, (i + 1) * STEPS + 1);
    const lengths = piece.slice(1).map((p, j) => distance(piece[j], p));
    const total = lengths.reduce((a, b) => a + b, 0);
    let done = 0;
    lengths.forEach((length, j) => {
      done += length;
      samples.push({ km: TRAIL[i][0] + (TRAIL[i + 1][0] - TRAIL[i][0]) * (done / total), at: piece[j + 1] });
    });
  }
  return samples;
})();

export function routePoint(km: number): Point {
  if (km <= 0) return SAMPLES[0].at;
  const i = SAMPLES.findIndex((s) => s.km >= km);
  if (i === -1) return SAMPLES[SAMPLES.length - 1].at;
  const [a, b] = [SAMPLES[i - 1], SAMPLES[i]];
  const t = (km - a.km) / (b.km - a.km);
  return [a.at[0] + (b.at[0] - a.at[0]) * t, a.at[1] + (b.at[1] - a.at[1]) * t];
}

/** Trozo del sendero entre dos kilómetros, para dibujarlo. */
export function routeBetween(from: number, to: number): Point[] {
  return [routePoint(from), ...SAMPLES.filter((s) => s.km > from && s.km < to).map((s) => s.at), routePoint(to)];
}

/** Lugares del mapa que no están en la ruta de Frodo. Los de la ruta se colocan con `routePoint`. */
export const SITES = {
  puertos: { name: 'Puertos Grises', at: [-181, 12] },
  tharbad: { name: 'Tharbad', at: [232, 212] },
  isengard: { name: 'Isengard', at: [347, 410] },
  helm: { name: 'Abismo de Helm', at: [366, 491] },
  edoras: { name: 'Edoras', at: [456, 500] },
  sagrario: { name: 'El Sagrario', at: [446, 515] },
  erech: { name: 'Erech', at: [452, 588] },
  dolamroth: { name: 'Dol Amroth', at: [517, 740] },
  pelargir: { name: 'Pelargir', at: [690, 692] },
  minastirith: { name: 'Minas Tirith', at: [699, 590] },
  osgiliath: { name: 'Osgiliath', at: [715, 584] },
  puertanegra: { name: 'La Puerta Negra', at: [770, 486] },
  baraddur: { name: 'Barad-dûr', at: [852, 545] },
  dolguldur: { name: 'Dol Guldur', at: [598, 160] },
  bosquenegro: { name: 'Palacio de Thranduil', at: [688, -186] },
  erebor: { name: 'Erebor', at: [752, -214] },
  esgaroth: { name: 'Ciudad del Lago', at: [746, -160] },
  carndum: { name: 'Carn Dûm', at: [334, -262] },
  fornost: { name: 'Fornost', at: [104, -90] },
  fangorn: { name: 'Fangorn', at: [432, 376] },
} as const satisfies Record<string, { name: string; at: Point }>;

export type SiteId = keyof typeof SITES;

/** Límites del papel. */
export const WORLD = { left: -330, top: -470, right: 1200, bottom: 1010 } as const;
