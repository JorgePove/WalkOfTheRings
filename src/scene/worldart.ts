import { routeBetween, WORLD } from '../domain/atlas';
import { curve, distance, type Point } from '../domain/geometry';
import { hash, noise } from './noise';

/**
 * Geografía de la Tierra Media como dibujo propio: costas, ríos, cordilleras, bosques y caminos.
 * Las coordenadas son millas desde Hobbiton (x hacia el este, y hacia el sur), igual que en `atlas.ts`.
 */

const COAST: Point[] = [
  [252, -500], [236, -452], [212, -424], [178, -398], [132, -380], [88, -368], [50, -376], [26, -400], [10, -432], [-18, -450],
  [-52, -444], [-74, -418], [-70, -386], [-48, -358], [-58, -326], [-96, -302], [-138, -276], [-176, -246], [-208, -208], [-238, -168],
  [-264, -122], [-280, -78], [-276, -38], [-260, -12], [-236, 1], [-212, -4], [-192, 2], [-179, 11], [-191, 23], [-213, 29],
  [-238, 38], [-254, 62], [-264, 98], [-259, 138], [-242, 178], [-213, 214], [-176, 246], [-136, 271], [-94, 287], [-54, 297],
  [-23, 301], [0, 317], [15, 342], [12, 371], [25, 392], [52, 394], [79, 385], [104, 397], [133, 420], [161, 449],
  [192, 481], [221, 506], [241, 523], [237, 549], [219, 579], [204, 613], [192, 651], [184, 691], [190, 725], [207, 743],
  [227, 731], [241, 704], [264, 681], [298, 666], [338, 661], [377, 667], [414, 677], [448, 690], [476, 702], [499, 714],
  [508, 734], [513, 752], [534, 758], [557, 749], [585, 745], [611, 749], [631, 760], [650, 773], [674, 783], [695, 801],
  [707, 831], [705, 866], [691, 900], [668, 930], [641, 952], [617, 967], [600, 988], [590, 1040],
];

/** Rompe una línea demasiado limpia: entrantes grandes y suaves, y un temblor pequeño de trazo a mano. */
const roughen = (points: Point[], amount: number, seed: number): Point[] => {
  let run = 0;
  return points.map((p, i) => {
    const before = points[Math.max(0, i - 1)];
    const after = points[Math.min(points.length - 1, i + 1)];
    run += distance(before, p);
    const angle = Math.atan2(after[1] - before[1], after[0] - before[0]);
    const push = ((noise(run / 21, seed) - 0.5) * 2.1 + (noise(run / 7, seed + 1) - 0.5) * 1.1) * amount;
    return [p[0] - Math.sin(angle) * push, p[1] + Math.cos(angle) * push];
  });
};

export const COASTLINE: Point[] = roughen(curve(COAST, 14), 5.2, 5);
export const LAND: Point[] = [...COASTLINE, [WORLD.right + 60, WORLD.bottom + 60], [WORLD.right + 60, WORLD.top - 60]];

const ring = (points: Point[], amount = 0): Point[] => {
  const n = points.length;
  const steps = 8;
  const line = curve([points[n - 1], ...points, points[0], points[1]], steps).slice(steps, -steps);
  return amount ? roughen(line, amount, n * 31) : line;
};

export const ISLANDS: Point[][] = [
  ring([[610, 797], [624, 785], [643, 791], [650, 808], [638, 823], [618, 818]], 2.4),
  ring([[-309, -196], [-297, -203], [-290, -192], [-301, -185]], 1.6),
];

export const LAKES: Point[][] = [
  // Mar de Rhûn
  ring([[1040, 118], [1066, 94], [1104, 86], [1140, 98], [1156, 132], [1150, 172], [1122, 200], [1086, 204], [1058, 182], [1046, 150]], 4),
  // Mar de Núrnen
  ring([[900, 690], [926, 670], [964, 664], [1002, 674], [1018, 692], [996, 710], [954, 716], [918, 708]], 3),
  // Lago Evendim
  ring([[-20, -108], [-4, -120], [14, -116], [22, -102], [8, -92], [-12, -94]], 2),
  // Lago Largo
  ring([[741, -182], [749, -180], [752, -164], [749, -146], [742, -148], [740, -164]]),
  // Nen Hithoel
  ring([[635, 401], [640, 400], [647, 410], [649, 422], [644, 426], [639, 414]], 0.8),
];

interface River {
  points: Point[];
  /** Ancho en el nacimiento y en la desembocadura. */
  width: [number, number];
}

export const RIVERS: River[] = [
  // Lune
  { width: [1, 3.4], points: [[-118, -218], [-122, -162], [-136, -112], [-150, -62], [-164, -20], [-179, 11]] },
  { width: [0.7, 1.4], points: [[-196, -156], [-168, -132], [-136, -112]] },
  // Brandivino
  { width: [1.2, 3.4], points: [[14, -102], [40, -82], [54, -50], [52, -16], [55, 14], [52, 42], [39, 72], [19, 104], [7, 142], [-1, 182], [-10, 232], [-17, 270], [-23, 301]] },
  // Fontegrís (norte) hasta juntarse con el Bruinen
  { width: [0.9, 2.2], points: [[404, -114], [372, -86], [330, -52], [303, -18], [293, 8], [284, 48], [272, 92], [260, 132], [247, 172], [232, 212]] },
  // Bruinen
  { width: [0.8, 1.8], points: [[430, -34], [414, -16], [400, -2], [388, 1], [370, 30], [346, 64], [318, 98], [290, 122], [260, 132]] },
  // Glanduin
  { width: [0.8, 2], points: [[394, 224], [352, 224], [312, 221], [270, 217], [232, 212]] },
  // Aguada Gris
  { width: [2.2, 4.2], points: [[232, 212], [206, 248], [180, 290], [156, 332], [130, 368], [104, 397]] },
  // Isen y Adorn
  { width: [1, 3], points: [[352, 404], [344, 424], [338, 446], [322, 470], [297, 492], [269, 508], [241, 523]] },
  { width: [0.7, 1.5], points: [[334, 538], [302, 520], [269, 508]] },
  // Anduin
  {
    width: [1, 6],
    points: [
      [500, -238], [495, -190], [489, -140], [492, -90], [500, -40], [506, 10], [508, 60], [512, 110], [517, 160], [521, 204], [526, 228], [540, 252], [552, 283], [571, 314], [590, 342], [608, 365], [623, 384], [632, 398], [641, 412], [646, 430],
      [659, 460], [674, 484], [690, 507], [704, 532], [713, 558], [715, 584], [711, 608], [703, 636], [693, 664], [689, 692], [680, 718], [664, 746], [650, 773],
    ],
  },
  // Cauce de Plata
  { width: [0.8, 1.6], points: [[424, 205], [446, 213], [470, 216], [496, 219], [524, 224]] },
  // Limclaro
  { width: [0.8, 1.6], points: [[438, 322], [478, 317], [524, 313], [571, 314]] },
  // Entaguas
  { width: [0.9, 2.4], points: [[410, 392], [440, 420], [470, 446], [510, 467], [556, 487], [606, 498], [650, 496], [682, 496]] },
  { width: [0.6, 1.1], points: [[446, 518], [456, 503], [478, 476], [492, 458]] },
  // Celduin y Carnen
  { width: [0.8, 3], points: [[752, -210], [746, -180], [747, -148], [756, -116], [782, -70], [822, -20], [882, 30], [950, 68], [1008, 98], [1044, 122]] },
  { width: [0.8, 2], points: [[934, -204], [926, -150], [912, -90], [898, -30], [882, 30]] },
  // Río del Bosque
  { width: [0.7, 1.4], points: [[640, -268], [660, -216], [700, -190], [742, -174]] },
  // Sur de Gondor
  { width: [0.7, 1.8], points: [[452, 590], [462, 632], [480, 670], [499, 713]] },
  { width: [0.7, 1.5], points: [[546, 606], [538, 646], [520, 682], [502, 708]] },
  { width: [0.7, 1.8], points: [[600, 608], [604, 650], [606, 700], [612, 749]] },
  { width: [0.6, 1.3], points: [[652, 604], [676, 634], [700, 646]] },
  // Poros y Harnen
  { width: [0.7, 1.6], points: [[790, 700], [756, 702], [722, 712], [684, 710]] },
  { width: [0.7, 1.8], points: [[850, 806], [806, 834], [758, 846], [706, 838]] },
];

export const ROADS: Point[][] = [
  // Gran Camino del Este
  [[-179, 11], [-130, 12], [-84, 9], [-45, 8], [0, 4], [54, 0], [110, 2], [146, 10], [196, 7], [246, 6], [291, 2], [340, 0], [388, -1], [401, -8]],
  // Camino Verde y Camino del Sur
  [[104, -90], [106, -44], [110, 2], [128, 56], [160, 116], [200, 172], [232, 212], [262, 262], [298, 330], [328, 398], [340, 446], [372, 470], [424, 492], [456, 500], [520, 516], [590, 538], [650, 557], [699, 588], [715, 584]],
  // Camino del Norte de Ithilien
  [[770, 486], [752, 510], [740, 546], [734, 591], [733, 640], [726, 690], [722, 760], [716, 830], [730, 900], [760, 1010]],
  [[715, 584], [736, 591], [751, 593]],
];

/* ------------------------------------------------------------- Dibujos sueltos */

export type GlyphKind = 'mountain' | 'darkmountain' | 'hill' | 'crag' | 'tree' | 'darktree' | 'pine' | 'gold' | 'bush' | 'tuft' | 'reed' | 'dune' | LandmarkKind;
export type LandmarkKind = 'hobbit' | 'village' | 'elven' | 'tower' | 'orthanc' | 'city' | 'hall' | 'keep' | 'harbor' | 'ruin' | 'gate' | 'doom' | 'mallorn' | 'morgul' | 'lonely' | 'watch' | 'moria';

export interface Glyph {
  kind: GlyphKind;
  x: number;
  y: number;
  /** Alto en millas. */
  size: number;
  seed: number;
}

const glyphs: Glyph[] = [];
const ROUTE = routeBetween(0, 2863);

const near = (x: number, y: number, points: readonly Point[], within: number) => points.some((p) => distance([x, y], p) < within);

function landmark(kind: LandmarkKind, [x, y]: Point, size: number, clear = size * 0.62) {
  glyphs.push({ kind, x, y, size, seed: 1 });
  clearings.push({ at: [x, y - size * 0.35], r: clear });
}
const clearings: { at: Point; r: number }[] = [];
const blocked = (x: number, y: number) => clearings.some((c) => distance([x, y], c.at) < c.r);

export function insidePolygon(x: number, y: number, polygon: readonly Point[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const [xi, yi] = polygon[i];
    const [xj, yj] = polygon[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/* Lugares con dibujo propio. */
landmark('harbor', [-186, 14], 26);
landmark('hobbit', [-6, 2], 17);
landmark('village', [116, 4], 14);
landmark('ruin', [104, -88], 15);
landmark('watch', [201, -3], 21);
landmark('elven', [410, -4], 22);
landmark('ruin', [234, 214], 14);
landmark('moria', [382, 193], 24, 9);
landmark('mallorn', [495, 212], 28);
landmark('orthanc', [346, 412], 30);
landmark('keep', [368, 494], 19);
landmark('hall', [458, 499], 17);
landmark('city', [694, 592], 32, 22);
landmark('ruin', [719, 582], 12, 9);
landmark('harbor', [694, 694], 20);
landmark('harbor', [519, 742], 20);
landmark('harbor', [-252, 470], 24);
landmark('harbor', [330, 842], 21);
landmark('gate', [768, 488], 20, 15);
landmark('morgul', [754, 594], 22, 12);
landmark('doom', [820, 566], 40, 24);
landmark('tower', [853, 548], 46, 24);
landmark('tower', [598, 168], 30, 21);
landmark('lonely', [753, -206], 40, 27);
landmark('village', [736, -160], 13);
landmark('elven', [690, -184], 18);
landmark('tower', [334, -256], 28, 18);
landmark('ruin', [655, 426], 13, 8);

/* Cordilleras: un pico grande cada pocas millas y otros menores a los lados. */
interface Ridge {
  points: Point[];
  size: number;
  /** Anchura de la cordillera a cada lado de la línea. */
  spread: number;
  every: number;
  kind?: GlyphKind;
}

const RIDGES: Ridge[] = [
  // Montañas Azules
  { size: 26, spread: 17, every: 15, points: [[-142, -262], [-168, -218], [-190, -168], [-206, -112], [-214, -58], [-220, -24]] },
  { size: 24, spread: 14, every: 15, points: [[-214, 58], [-204, 104], [-186, 146], [-160, 184], [-126, 212]] },
  // Montañas Nubladas
  { size: 32, spread: 24, every: 14, points: [[470, -240], [452, -192], [440, -140], [434, -90], [436, -44], [436, 4], [430, 54], [420, 102], [411, 148], [407, 178], [404, 220], [400, 256], [392, 296], [380, 336], [366, 370]] },
  { size: 26, spread: 14, every: 18, points: [[352, -268], [392, -272], [432, -262], [470, -246]] },
  // Montañas Grises
  { size: 26, spread: 15, every: 18, points: [[506, -270], [560, -284], [620, -292], [682, -290], [736, -280], [790, -268]] },
  { size: 18, spread: 8, every: 17, points: [[900, -222], [940, -216], [984, -210], [1016, -202]] },
  // Montañas del Bosque Negro
  { size: 15, spread: 7, every: 13, points: [[622, -84], [654, -78], [688, -70]] },
  // Montañas Blancas
  { size: 31, spread: 17, every: 17, points: [[246, 612], [272, 590], [304, 572], [338, 556], [372, 536], [408, 536], [446, 545], [486, 554], [526, 562], [566, 572], [606, 582], [646, 592], [678, 598]] },
  { size: 24, spread: 11, every: 16, points: [[240, 632], [226, 664], [214, 698]] },
  { size: 21, spread: 8, every: 15, points: [[414, 558], [424, 588], [430, 616]] },
  { size: 20, spread: 8, every: 15, points: [[520, 582], [532, 608]] },
  { size: 19, spread: 7, every: 15, points: [[616, 606], [628, 630]] },
  // Montañas de la Sombra
  { size: 28, spread: 11, every: 12, kind: 'darkmountain', points: [[766, 512], [767, 540], [769, 566]] },
  { size: 29, spread: 13, every: 13, kind: 'darkmountain', points: [[774, 616], [778, 648], [784, 684], [798, 718], [832, 742], [880, 756], [936, 764], [996, 768], [1060, 766], [1116, 756]] },
  // Montañas de Ceniza
  { size: 27, spread: 12, every: 15, kind: 'darkmountain', points: [[792, 482], [830, 474], [876, 470], [922, 468], [968, 470], [1014, 476], [1064, 486], [1108, 500]] },
  { size: 15, spread: 5, every: 11, kind: 'darkmountain', points: [[792, 566], [794, 596], [800, 630]] },
];

RIDGES.forEach(({ points, size, spread, every, kind = 'mountain' }, r) => {
  const line = curve(points, 10);
  let since = every;
  for (let i = 1; i < line.length; i += 1) {
    const [a, b] = [line[i - 1], line[i]];
    since += distance(a, b);
    if (since < every) continue;
    since = 0;
    const seed = r * 997 + i;
    const angle = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const [nx, ny] = [-Math.sin(angle), Math.cos(angle)];
    const put = (offset: number, scale: number, n: number) => {
      const j = seed * 7 + n;
      const x = b[0] + nx * offset + (hash(j, 3) - 0.5) * every * 0.6;
      const y = b[1] + ny * offset + (hash(j, 4) - 0.5) * every * 0.5;
      const h = size * scale * (0.82 + hash(j, 5) * 0.36);
      if (blocked(x, y - h * 0.3)) return;
      // Los picos menores se apartan del sendero; los grandes lo flanquean.
      if (near(x, y - h * 0.25, ROUTE, scale > 0.9 ? 5 : 9)) return;
      glyphs.push({ kind, x, y, size: h, seed: j });
    };
    put(0, 1, 0);
    put(spread, 0.62, 1);
    put(-spread, 0.62, 2);
    if (hash(seed, 9) > 0.45) put(spread * 1.6, 0.42, 3);
    if (hash(seed, 10) > 0.45) put(-spread * 1.6, 0.42, 4);
  }
});

/* Zonas rellenas con un mismo dibujo. */
interface Patch {
  kind: GlyphKind;
  /** Otro dibujo que aparece de vez en cuando, y con qué frecuencia. */
  mix?: [GlyphKind, number];
  area: Point[];
  size: number;
  gap: number;
  density?: number;
}

const MIRKWOOD = ring([[560, -232], [620, -250], [690, -236], [716, -212], [724, -178], [732, -140], [744, -98], [754, -40], [756, 14], [742, 46], [700, 52], [662, 62], [664, 84], [702, 96], [716, 118], [690, 144], [652, 164], [612, 182], [576, 174], [556, 142], [550, 96], [559, 50], [551, 0], [544, -60], [538, -120], [543, -180]], 9);
const FANGORN = ring([[382, 334], [412, 320], [446, 326], [470, 348], [475, 380], [458, 408], [426, 418], [396, 408], [378, 384], [374, 356]], 5);
const LORIEN = ring([[458, 196], [488, 186], [517, 196], [522, 216], [506, 234], [478, 236], [457, 220]]);
const OLD_FOREST = ring([[62, -1], [80, -6], [88, 14], [82, 36], [66, 38], [60, 18]]);

/** Suelo de los bosques, para teñir el papel debajo de los árboles. */
export const WOODLANDS: { area: Point[]; kind: 'dark' | 'green' | 'gold' }[] = [
  { area: MIRKWOOD, kind: 'dark' },
  { area: FANGORN, kind: 'green' },
  { area: LORIEN, kind: 'gold' },
  { area: OLD_FOREST, kind: 'green' },
];

const PATCHES: Patch[] = [
  { kind: 'darktree', mix: ['pine', 0.35], area: MIRKWOOD, size: 13, gap: 9.5 },
  { kind: 'tree', mix: ['pine', 0.12], area: FANGORN, size: 13, gap: 8.6 },
  { kind: 'gold', area: LORIEN, size: 13, gap: 8.4 },
  { kind: 'tree', area: OLD_FOREST, size: 10, gap: 7 },
  { kind: 'tree', area: ring([[118, -16], [136, -20], [141, -2], [128, -6]]), size: 9, gap: 7 },
  { kind: 'pine', mix: ['hill', 0.3], area: ring([[312, -58], [350, -66], [384, -54], [380, -34], [340, -36], [310, -36]]), size: 12, gap: 10, density: 0.85 },
  { kind: 'tree', area: ring([[12, 350], [38, 352], [66, 378], [30, 388], [18, 374]]), size: 10, gap: 7.5 },
  { kind: 'tree', area: ring([[-6, -36], [14, -40], [22, -28], [2, -24]]), size: 9, gap: 7 },
  { kind: 'tree', area: ring([[18, 24], [38, 28], [42, 44], [20, 42]]), size: 8.5, gap: 7, density: 0.8 },
  { kind: 'tree', area: ring([[-244, 96], [-226, 90], [-216, 126], [-226, 154], [-244, 142]]), size: 10, gap: 9, density: 0.7 },
  { kind: 'tree', area: ring([[-262, -112], [-238, -128], [-226, -86], [-250, -62]]), size: 10, gap: 9, density: 0.7 },
  { kind: 'tree', area: ring([[560, 546], [588, 544], [592, 558], [566, 560]]), size: 10, gap: 8 },
  { kind: 'tree', area: ring([[652, 560], [676, 562], [680, 576], [656, 576]]), size: 9, gap: 7.5 },
  // Ithilien
  { kind: 'bush', mix: ['tree', 0.4], area: ring([[724, 512], [752, 506], [752, 560], [750, 624], [754, 676], [724, 680], [718, 620], [722, 560]]), size: 8.5, gap: 11, density: 0.6 },
  // Rhûn
  { kind: 'tree', area: ring([[1004, 150], [1030, 158], [1040, 196], [1012, 210], [994, 180]]), size: 11, gap: 9, density: 0.8 },
  // Colinas
  { kind: 'hill', area: ring([[-26, -146], [20, -152], [26, -132], [-22, -126]]), size: 9, gap: 15, density: 0.8 },
  { kind: 'hill', area: ring([[70, -128], [120, -138], [160, -122], [150, -104], [84, -108]]), size: 10, gap: 16, density: 0.85 },
  { kind: 'hill', area: ring([[186, -84], [208, -84], [212, -20], [190, -20]]), size: 10, gap: 13, density: 0.9 },
  { kind: 'hill', area: ring([[84, 24], [112, 26], [110, 46], [88, 44]]), size: 7, gap: 11, density: 0.9 },
  { kind: 'hill', area: ring([[124, 48], [178, 44], [186, 76], [130, 80]]), size: 8, gap: 15, density: 0.7 },
  { kind: 'hill', area: ring([[-150, -4], [-122, -4], [-122, 22], [-150, 22]]), size: 8, gap: 12, density: 0.7 },
  { kind: 'hill', area: ring([[-70, 16], [-40, 20], [-30, 44], [-62, 40]]), size: 7, gap: 12, density: 0.8 },
  { kind: 'hill', area: ring([[-20, 24], [12, 34], [10, 52], [-20, 46]]), size: 7, gap: 12, density: 0.8 },
  { kind: 'hill', mix: ['pine', 0.2], area: ring([[352, -130], [410, -132], [416, -88], [388, -72], [350, -90]]), size: 13, gap: 16, density: 0.8 },
  { kind: 'hill', area: ring([[286, 268], [360, 262], [368, 330], [340, 372], [300, 340]]), size: 11, gap: 18, density: 0.75 },
  { kind: 'hill', area: ring([[1060, 226], [1130, 222], [1150, 250], [1070, 262]]), size: 11, gap: 17, density: 0.8 },
  { kind: 'hill', area: ring([[250, 556], [300, 536], [322, 544], [280, 566]]), size: 9, gap: 15, density: 0.6 },
  { kind: 'hill', area: ring([[556, 700], [596, 690], [596, 732], [556, 736]]), size: 9, gap: 15, density: 0.6 },
  // Emyn Muil
  { kind: 'crag', area: ring([[654, 392], [688, 388], [712, 412], [710, 434], [684, 444], [660, 436], [652, 414]]), size: 13, gap: 10.5, density: 0.95 },
  { kind: 'crag', area: ring([[606, 392], [626, 400], [632, 426], [612, 430], [600, 410]]), size: 11, gap: 11, density: 0.9 },
  { kind: 'hill', area: ring([[566, 344], [588, 356], [600, 384], [578, 380]]), size: 8, gap: 13, density: 0.6 },
  // Ciénagas y pantanos
  { kind: 'reed', area: ring([[134, -30], [162, -34], [178, -20], [168, -2], [140, 0], [130, -14]]), size: 7, gap: 8, density: 0.85 },
  { kind: 'reed', area: ring([[262, 202], [300, 204], [306, 232], [268, 230]]), size: 7, gap: 9, density: 0.7 },
  { kind: 'reed', area: ring([[700, 434], [734, 438], [746, 460], [724, 474], [698, 462]]), size: 8, gap: 7.5, density: 0.95 },
  { kind: 'reed', area: ring([[664, 468], [692, 470], [706, 492], [680, 500], [656, 490]]), size: 7, gap: 8, density: 0.8 },
  { kind: 'reed', area: ring([[628, 764], [660, 760], [674, 778], [650, 772]]), size: 6, gap: 8, density: 0.7 },
  { kind: 'reed', area: ring([[-6, 60], [28, 64], [22, 90], [-2, 88]]), size: 6, gap: 9, density: 0.6 },
  // Praderas de Rohan y del norte
  { kind: 'tuft', area: ring([[404, 440], [500, 400], [590, 420], [640, 470], [590, 520], [500, 500], [420, 474]]), size: 5.5, gap: 17, density: 0.6 },
  { kind: 'tuft', area: ring([[-30, -20], [44, -24], [48, 60], [-30, 60]]), size: 4.6, gap: 15, density: 0.4 },
  { kind: 'tuft', area: ring([[130, 90], [250, 40], [340, 80], [300, 190], [180, 160]]), size: 5, gap: 23, density: 0.4 },
  { kind: 'tuft', area: ring([[60, 180], [150, 200], [170, 280], [60, 330], [20, 250]]), size: 5, gap: 24, density: 0.4 },
  { kind: 'tuft', area: ring([[780, 60], [980, 120], [980, 360], [760, 360], [740, 180]]), size: 5.5, gap: 30, density: 0.35 },
  { kind: 'tuft', area: ring([[800, -160], [880, -150], [860, 0], [800, -50]]), size: 5.5, gap: 27, density: 0.35 },
  { kind: 'tuft', area: ring([[454, -120], [486, -120], [500, 100], [470, 140], [452, 20]]), size: 5, gap: 19, density: 0.4 },
  // Desiertos del sur
  { kind: 'dune', area: ring([[760, 860], [1100, 830], [1180, 980], [760, 990]]), size: 7, gap: 26, density: 0.6 },
  // Gorgoroth, y los campos que rodean el mar de Núrnen
  { kind: 'darkmountain', area: ring([[874, 508], [960, 502], [1050, 528], [1040, 600], [940, 622], [850, 628], [822, 596], [862, 560]]), size: 8.5, gap: 25, density: 0.42 },
  { kind: 'tuft', area: ring([[880, 660], [960, 644], [1040, 656], [1070, 700], [1030, 730], [930, 734], [876, 716]]), size: 5, gap: 17, density: 0.55 },
];

/** Agua por la que no debe crecer nada: ríos y lagos. */
const riverPoints = RIVERS.flatMap((r) => curve(r.points, 5));

PATCHES.forEach((patch, p) => {
  const xs = patch.area.map(([x]) => x);
  const ys = patch.area.map(([, y]) => y);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const row = patch.gap * 0.78;
  const isTree = ['tree', 'darktree', 'pine', 'gold', 'bush'].includes(patch.kind);
  for (let j = 0; top + j * row < bottom; j += 1) {
    for (let i = 0; left + i * patch.gap < right; i += 1) {
      const n = p * 100_003 + j * 311 + i;
      if (hash(n, 20) > (patch.density ?? 0.94)) continue;
      const x = left + (i + (j % 2) / 2 + (hash(n, 21) - 0.5) * 0.62) * patch.gap;
      const y = top + (j + (hash(n, 22) - 0.5) * 0.6) * row;
      if (!insidePolygon(x, y, patch.area) || blocked(x, y - patch.size * 0.3)) continue;
      if (near(x, y - patch.size * 0.4, ROUTE, isTree ? 5.5 : 6.5)) continue;
      if (near(x, y - 1, riverPoints, isTree ? 4 : 5) || LAKES.some((lake) => insidePolygon(x, y - 1, lake))) continue;
      const kind = patch.mix && hash(n, 23) < patch.mix[1] ? patch.mix[0] : patch.kind;
      glyphs.push({ kind, x, y, size: patch.size * (0.8 + hash(n, 24) * 0.42), seed: n });
    }
  }
});

/** Todo lo que se dibuja de pie, de norte a sur para que lo de delante tape a lo de detrás. */
export const GLYPHS: Glyph[] = glyphs.sort((a, b) => a.y - b.y);

