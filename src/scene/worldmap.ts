import { WORLD } from '../domain/atlas';
import { curve, type Point } from '../domain/geometry';
import { hash, lerp, sequence } from './noise';
import { COASTLINE, GLYPHS, insidePolygon, ISLANDS, LAKES, LAND, RIVERS, ROADS, WOODLANDS, type Glyph } from './worldart';

/** Mapa de la Tierra Media, dibujado desde cero. Se pinta en millas: quien llama coloca y escala el lienzo. */

type Ctx = CanvasRenderingContext2D;
type Tones = readonly [base: string, light: string, shade: string];

interface Palette {
  land: string;
  sea: string;
  shoal: string;
  foam: string;
  ink: string;
  faint: string;
  river: string;
  road: string;
  rock: Tones;
  dark: Tones;
  snow: string;
  hill: Tones;
  crag: Tones;
  tree: Tones;
  gloom: Tones;
  pine: Tones;
  gold: Tones;
  bush: Tones;
  grass: string;
  reed: string;
  pool: string;
  sand: string;
  wall: Tones;
  roof: Tones;
  slate: Tones;
  door: string;
  lamp: string;
  ember: string;
  ghost: string;
  /** Manchas de color de cada región: verde, trigo, ceniza, arena, hielo, tierra parda. */
  tint: { green: string; wheat: string; ash: string; sand: string; ice: string; brown: string };
  floor: { dark: string; green: string; gold: string };
  stain: string;
  frame: string;
}

export const DAY: Palette = {
  land: '#f0e7cf',
  sea: '#bfd3cb',
  shoal: '#cfded3',
  foam: '#8fb0a8',
  ink: '#4a3f2c',
  faint: '#8b7b5c',
  river: '#6f9c9c',
  road: '#a5835a',
  rock: ['#d6c7a4', '#f3ead2', '#a18c68'],
  dark: ['#93796b', '#b89f8d', '#5d4841'],
  snow: '#fdfaf0',
  hill: ['#dfd8ae', '#efe9cd', '#b9ae7e'],
  crag: ['#bcb19c', '#ded4bf', '#85786a'],
  tree: ['#8ea864', '#b7c98a', '#5f7d48'],
  gloom: ['#5f7f5a', '#87a276', '#3e5a44'],
  pine: ['#64875f', '#8dab7c', '#42634a'],
  gold: ['#dfae3f', '#f3d57d', '#a87a26'],
  bush: ['#a3b071', '#c6cf97', '#74854f'],
  grass: '#a99a56',
  reed: '#7e7f4c',
  pool: '#9db7a4',
  sand: '#c9a869',
  wall: ['#f6eedb', '#fffaf0', '#c9b992'],
  roof: ['#b9673f', '#d58a5c', '#83452a'],
  slate: ['#5d6066', '#83878c', '#3b3d43'],
  door: '#3f7a4c',
  lamp: '#f3b54a',
  ember: '#e2602b',
  ghost: '#7fae8f',
  tint: { green: '#c5d093', wheat: '#e6cf86', ash: '#a99387', sand: '#ecd39c', ice: '#f3f5ee', brown: '#cdb48e' },
  floor: { dark: '#9db287', green: '#bccb8c', gold: '#f0d690' },
  stain: '#b98f55',
  frame: '#4a3f2c',
};

export const NIGHT: Palette = {
  land: '#203330',
  sea: '#101f21',
  shoal: '#162a2b',
  foam: '#3a5c58',
  ink: '#d3bb80',
  faint: '#8d8058',
  river: '#4f8286',
  road: '#8a7347',
  rock: ['#3a4c46', '#5a6d63', '#1c2b28'],
  dark: ['#3b2a2a', '#5b413c', '#1c1415'],
  snow: '#9fb0a2',
  hill: ['#2d433b', '#3d554a', '#1c2f2a'],
  crag: ['#46504b', '#64706a', '#242f2c'],
  tree: ['#3d5f43', '#57794f', '#233f30'],
  gloom: ['#294839', '#3d5f48', '#172d26'],
  pine: ['#2e5142', '#45694f', '#1a3429'],
  gold: ['#c0912f', '#e8c260', '#7c5a1c'],
  bush: ['#4a6043', '#667b52', '#2d422f'],
  grass: '#5f6b45',
  reed: '#6d734a',
  pool: '#2a4a48',
  sand: '#7d6c45',
  wall: ['#8f8a72', '#c7bd98', '#4e5145'],
  roof: ['#8c4d33', '#b36d48', '#57301f'],
  slate: ['#2c3034', '#4c5358', '#15181b'],
  door: '#5a9a66',
  lamp: '#ffd27a',
  ember: '#ff7a35',
  ghost: '#8ff0b8',
  tint: { green: '#2c4a38', wheat: '#4a4a2c', ash: '#33211f', sand: '#443a26', ice: '#3b4f50', brown: '#3c3727' },
  floor: { dark: '#152923', green: '#23402f', gold: '#5a4a22' },
  stain: '#0a1413',
  frame: '#d3bb80',
};

export interface Region {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const trace = (ctx: Ctx, points: readonly Point[], close = false) => {
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  if (close) ctx.closePath();
};
const path = (ctx: Ctx, points: readonly Point[], close = false) => {
  ctx.beginPath();
  trace(ctx, points, close);
};
const ellipse = (ctx: Ctx, x: number, y: number, rx: number, ry: number) => {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
};
const alpha = (hex: string, a: number) => `${hex}${Math.round(Math.min(1, Math.max(0, a)) * 255).toString(16).padStart(2, '0')}`;

/* ------------------------------------------------------------- Relieve y plantas */

function mountain(ctx: Ctx, g: Glyph, [base, light, shade]: Tones, ink: string, line: number, snow: string | null) {
  const { x, y, size: h, seed } = g;
  const next = sequence(seed + 11);
  const w = h * lerp(1.15, 1.5, next());
  const lean = (next() - 0.5) * w * 0.18;
  const top: Point = [x + lean, y - h];
  const slope = (dir: -1 | 1): Point[] => {
    const points: Point[] = [[x + (dir * w) / 2, y]];
    for (const t of [0.24, 0.47, 0.68, 0.86]) {
      points.push([lerp(x + (dir * w) / 2, top[0], t) + (next() - 0.5) * w * 0.05, y - h * t ** 1.22 + (next() - 0.5) * h * 0.07]);
    }
    return points;
  };
  const left = slope(-1);
  const right = slope(1);
  const spine: Point[] = [
    [top[0] + w * 0.03, y - h * 0.74],
    [top[0] - w * 0.05, y - h * 0.5],
    [top[0] + w * 0.07, y - h * 0.26],
    [top[0] - w * 0.02, y],
  ];
  const fade = (color: string, a = 1) => {
    const paint = ctx.createLinearGradient(0, y - h, 0, y);
    paint.addColorStop(0, alpha(color, a));
    paint.addColorStop(0.62, alpha(color, a));
    paint.addColorStop(1, alpha(color, 0));
    return paint;
  };

  const body = ctx.createLinearGradient(0, y - h, 0, y);
  body.addColorStop(0, light);
  body.addColorStop(0.45, base);
  body.addColorStop(0.75, base);
  body.addColorStop(1, alpha(base, 0));
  ctx.fillStyle = body;
  path(ctx, [...left, top, ...[...right].reverse()], true);
  ctx.fill();

  ctx.fillStyle = fade(shade, 0.92);
  path(ctx, [top, ...[...right].reverse(), ...[...spine].reverse()], true);
  ctx.fill();

  if (snow) {
    const cap = (line: Point[]): Point[] => [line[4], line[3]];
    const [l1, l2] = cap(left);
    const [r1, r2] = cap(right);
    ctx.fillStyle = snow;
    path(ctx, [top, l1, l2, [lerp(l2[0], top[0], 0.4), l2[1] + h * 0.07], [lerp(l2[0], top[0], 0.62), l2[1] - h * 0.06], [spine[0][0], l2[1] + h * 0.1], [lerp(top[0], r2[0], 0.45), r2[1] - h * 0.04], [lerp(top[0], r2[0], 0.7), r2[1] + h * 0.06], r2, r1], true);
    ctx.fill();
    ctx.fillStyle = alpha(shade, 0.28);
    path(ctx, [top, r1, r2, [lerp(top[0], r2[0], 0.7), r2[1] + h * 0.06], [lerp(top[0], r2[0], 0.45), r2[1] - h * 0.04], [spine[0][0], l2[1] + h * 0.1]], true);
    ctx.fill();
  }

  ctx.strokeStyle = ink;
  ctx.lineWidth = line;
  ctx.beginPath();
  trace(ctx, [[lerp(left[0][0], left[1][0], 0.45), lerp(left[0][1], left[1][1], 0.45)], ...left.slice(1), top, ...right.slice(1).reverse(), [lerp(right[0][0], right[1][0], 0.45), lerp(right[0][1], right[1][1], 0.45)]]);
  ctx.stroke();

  // Rayado de la ladera en sombra.
  if (h > 13) {
    ctx.lineWidth = line * 0.62;
    ctx.beginPath();
    ctx.moveTo(...top);
    trace(ctx, [top, ...spine.slice(0, 3)]);
    for (let i = 1; i < 4; i += 1) {
      const from = spine[Math.min(2, i - 1)];
      ctx.moveTo(from[0] + w * 0.05, from[1] + h * 0.05);
      ctx.lineTo(from[0] + w * (0.12 + i * 0.03), from[1] + h * (0.17 + i * 0.01));
    }
    ctx.stroke();
  }
}

function tree(ctx: Ctx, g: Glyph, [base, light, shade]: Tones, ink: string, line: number) {
  const { x, y, size: h, seed } = g;
  const w = h * lerp(0.3, 0.38, hash(seed, 41));
  ctx.strokeStyle = ink;
  ctx.lineWidth = h * 0.08;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - h * 0.32);
  ctx.stroke();
  ctx.fillStyle = shade;
  ellipse(ctx, x, y - h * 0.62, w, h * 0.38);
  ctx.fill();
  ctx.lineWidth = line * 0.8;
  ctx.stroke();
  ctx.fillStyle = base;
  ellipse(ctx, x - w * 0.14, y - h * 0.67, w * 0.8, h * 0.31);
  ctx.fill();
  ctx.fillStyle = light;
  ellipse(ctx, x - w * 0.34, y - h * 0.78, w * 0.4, h * 0.14);
  ctx.fill();
}

function pine(ctx: Ctx, g: Glyph, [base, light, shade]: Tones, ink: string, line: number) {
  const { x, y, size } = g;
  const h = size * 1.1;
  const w = h * 0.27;
  const outline: Point[] = [[x, y - h], [x + w * 0.62, y - h * 0.52], [x + w * 0.4, y - h * 0.54], [x + w, y - h * 0.12], [x - w, y - h * 0.12], [x - w * 0.4, y - h * 0.54], [x - w * 0.62, y - h * 0.52]];
  ctx.strokeStyle = ink;
  ctx.lineWidth = h * 0.07;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, y - h * 0.14);
  ctx.stroke();
  ctx.fillStyle = shade;
  path(ctx, outline, true);
  ctx.fill();
  ctx.lineWidth = line * 0.8;
  ctx.stroke();
  ctx.fillStyle = base;
  path(ctx, [[x, y - h], [x + w * 0.1, y - h * 0.5], [x + w * 0.16, y - h * 0.12], [x - w, y - h * 0.12], [x - w * 0.4, y - h * 0.54], [x - w * 0.62, y - h * 0.52]], true);
  ctx.fill();
  ctx.fillStyle = light;
  path(ctx, [[x, y - h], [x - w * 0.1, y - h * 0.58], [x - w * 0.5, y - h * 0.54]], true);
  ctx.fill();
}

function hill(ctx: Ctx, g: Glyph, [base, light, shade]: Tones, ink: string, line: number, rough = false) {
  const { x, y, size: h, seed } = g;
  const w = h * (rough ? lerp(0.8, 1.1, hash(seed, 31)) : lerp(1.7, 2.2, hash(seed, 31)));
  const lean = (hash(seed, 32) - 0.5) * w * 0.3;
  const outline = () => {
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    if (rough) {
      ctx.lineTo(x - w * 0.36, y - h * 0.62);
      ctx.lineTo(x - w * 0.14 + lean * 0.5, y - h * 0.9);
      ctx.lineTo(x + w * 0.12 + lean * 0.5, y - h);
      ctx.lineTo(x + w * 0.33, y - h * 0.56);
      ctx.lineTo(x + w / 2, y);
    } else {
      ctx.bezierCurveTo(x - w * 0.36, y - h * 0.3, x - w * 0.24 + lean, y - h, x + lean * 0.6, y - h);
      ctx.bezierCurveTo(x + w * 0.24 + lean * 0.4, y - h, x + w * 0.36, y - h * 0.3, x + w / 2, y);
    }
  };
  const body = ctx.createLinearGradient(0, y - h, 0, y);
  body.addColorStop(0, light);
  body.addColorStop(0.5, base);
  body.addColorStop(1, alpha(base, 0));
  ctx.fillStyle = body;
  outline();
  ctx.fill();
  const side = ctx.createLinearGradient(x + lean, 0, x + w * 0.42, 0);
  side.addColorStop(0, alpha(shade, 0));
  side.addColorStop(1, alpha(shade, 0.75));
  ctx.fillStyle = side;
  outline();
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = line * 0.85;
  outline();
  ctx.stroke();
}

function tuft(ctx: Ctx, { x, y, size: h, seed }: Glyph, color: string, line: number) {
  ctx.strokeStyle = color;
  ctx.lineWidth = line * 0.8;
  ctx.beginPath();
  for (let i = -1; i <= 1; i += 1) {
    ctx.moveTo(x + i * h * 0.24, y);
    ctx.quadraticCurveTo(x + i * h * 0.3, y - h * 0.4, x + i * h * 0.62, y - h * (0.72 + hash(seed, 40 + i) * 0.25));
  }
  ctx.stroke();
}

function reed(ctx: Ctx, g: Glyph, p: Palette, line: number) {
  const { x, y, size: h, seed } = g;
  if (hash(seed, 50) > 0.55) {
    ctx.fillStyle = p.pool;
    ellipse(ctx, x, y - h * 0.05, h * 0.95, h * 0.24);
    ctx.fill();
  }
  ctx.strokeStyle = p.reed;
  ctx.lineWidth = line;
  ctx.beginPath();
  ctx.moveTo(x - h * 0.7, y);
  ctx.lineTo(x + h * 0.7, y);
  for (const [i, k] of [[-0.3, 0.7], [0, 1], [0.32, 0.62]] as const) {
    ctx.moveTo(x + i * h, y);
    ctx.lineTo(x + i * h * 1.25, y - h * k * lerp(0.8, 1.05, hash(seed, 52)));
  }
  ctx.stroke();
}

/* ------------------------------------------------------------- Sitios con dibujo propio */

/** Dibujos en un espacio de 100 de alto con la base en (0, 0). `line` ya viene en esas unidades. */
type Sketch = (ctx: Ctx, p: Palette, line: number) => void;

const shape = (ctx: Ctx, fill: string, points: Point[], stroke?: string) => {
  ctx.fillStyle = fill;
  path(ctx, points, true);
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
};

const house = (ctx: Ctx, p: Palette, x: number, w: number, h: number, roof: Tones = p.roof) => {
  shape(ctx, p.wall[0], [[x, 0], [x, -h], [x + w * 0.42, -h * 1.75], [x + w * 0.84, -h], [x + w * 0.84, 0]], p.ink);
  shape(ctx, roof[0], [[x - w * 0.08, -h * 0.94], [x + w * 0.42, -h * 1.85], [x + w * 1.5, -h * 1.85], [x + w * 1.72, -h * 0.94], [x + w * 0.9, -h * 0.94], [x + w * 0.42, -h * 1.72]], p.ink);
  shape(ctx, p.wall[2], [[x + w * 0.84, 0], [x + w * 0.84, -h * 0.94], [x + w * 1.62, -h * 0.94], [x + w * 1.62, 0]], p.ink);
  shape(ctx, p.lamp, [[x + w * 0.28, 0], [x + w * 0.28, -h * 0.5], [x + w * 0.56, -h * 0.5], [x + w * 0.56, 0]]);
};

const glow = (ctx: Ctx, x: number, y: number, r: number, color: string, a: number) => {
  const paint = ctx.createRadialGradient(x, y, 0, x, y, r);
  paint.addColorStop(0, alpha(color, a));
  paint.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = paint;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
};

const crenels = (from: number, to: number, y: number, tooth: number): Point[] => {
  const n = Math.max(3, Math.round((to - from) / tooth) | 1);
  const step = (to - from) / n;
  return Array.from({ length: n }, (_, i): Point[] => {
    const up = i % 2 === 0 ? y - Math.abs(tooth) * 0.8 : y;
    return [[from + step * i, up], [from + step * (i + 1), up]];
  }).flat();
};

const SKETCHES: Partial<Record<Glyph['kind'], Sketch>> = {
  hobbit(ctx, p) {
    ctx.fillStyle = p.tree[1];
    ctx.strokeStyle = p.ink;
    ctx.beginPath();
    ctx.moveTo(-104, 0);
    ctx.bezierCurveTo(-78, -20, -62, -74, -4, -74);
    ctx.bezierCurveTo(56, -74, 74, -20, 104, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = alpha(p.tree[2], 0.4);
    ctx.beginPath();
    ctx.moveTo(24, -71);
    ctx.bezierCurveTo(62, -60, 74, -20, 104, 0);
    ctx.lineTo(48, 0);
    ctx.bezierCurveTo(58, -26, 48, -54, 24, -71);
    ctx.fill();
    // Árbol de lo alto.
    ctx.lineWidth *= 1.6;
    ctx.beginPath();
    ctx.moveTo(-22, -70);
    ctx.lineTo(-22, -92);
    ctx.stroke();
    ctx.lineWidth /= 1.6;
    ctx.fillStyle = p.tree[2];
    ellipse(ctx, -22, -104, 25, 20);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.tree[0];
    ellipse(ctx, -27, -108, 18, 13);
    ctx.fill();
    // Puerta redonda y ventanas.
    ctx.fillStyle = p.wall[0];
    ellipse(ctx, -8, -23, 25, 23);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.door;
    ellipse(ctx, -8, -20, 17, 18);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.lamp;
    for (const x of [-52, 38, 62]) {
      ellipse(ctx, x, -18 - (x === 62 ? 1 : 3), 8, 8);
      ctx.fill();
      ctx.stroke();
    }
  },

  village(ctx, p) {
    house(ctx, p, 8, 42, 34);
    house(ctx, p, -84, 38, 32, p.slate);
    house(ctx, p, -36, 46, 42);
  },

  elven(ctx, p) {
    const pavilion = (x: number, w: number, h: number) => {
      ctx.fillStyle = p.wall[0];
      ctx.strokeStyle = p.ink;
      ctx.beginPath();
      ctx.moveTo(x - w / 2, 0);
      ctx.lineTo(x - w / 2, -h);
      ctx.lineTo(x + w / 2, -h);
      ctx.lineTo(x + w / 2, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = p.river;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.62, -h);
      ctx.bezierCurveTo(x - w * 0.3, -h * 1.1, x - w * 0.12, -h * 1.34, x, -h * 1.78);
      ctx.bezierCurveTo(x + w * 0.12, -h * 1.34, x + w * 0.3, -h * 1.1, x + w * 0.62, -h);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const arches = Math.max(1, Math.round(w / 20));
      for (let i = 0; i < arches; i += 1) {
        const cx = x - w / 2 + (w * (i + 0.5)) / arches;
        const half = (w / arches) * 0.3;
        ctx.fillStyle = p.lamp;
        ctx.beginPath();
        ctx.moveTo(cx - half, 0);
        ctx.lineTo(cx - half, -h * 0.5);
        ctx.quadraticCurveTo(cx - half, -h * 0.68, cx, -h * 0.82);
        ctx.quadraticCurveTo(cx + half, -h * 0.68, cx + half, -h * 0.5);
        ctx.lineTo(cx + half, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    };
    pavilion(-52, 38, 34);
    pavilion(50, 42, 38);
    pavilion(0, 58, 52);
  },

  watch(ctx, p) {
    ctx.fillStyle = p.hill[0];
    ctx.strokeStyle = p.ink;
    ctx.beginPath();
    ctx.moveTo(-92, 0);
    ctx.bezierCurveTo(-64, -14, -50, -62, -30, -68);
    ctx.lineTo(30, -68);
    ctx.bezierCurveTo(50, -62, 64, -14, 92, 0);
    ctx.fill();
    ctx.stroke();
    const side = ctx.createLinearGradient(0, 0, 84, 0);
    side.addColorStop(0, alpha(p.hill[2], 0));
    side.addColorStop(1, p.hill[2]);
    ctx.fillStyle = side;
    ctx.beginPath();
    ctx.moveTo(92, 0);
    ctx.bezierCurveTo(64, -14, 50, -62, 30, -68);
    ctx.lineTo(0, -68);
    ctx.lineTo(0, 0);
    ctx.fill();
    for (const [x, h] of [[-30, 22], [-15, 34], [1, 15], [15, 30], [27, 18]] as const) shape(ctx, p.wall[2], [[x - 4, -66], [x - 4, -66 - h], [x + 4, -66 - h * 0.86], [x + 4, -66]], p.ink);
  },

  ruin(ctx, p) {
    shape(ctx, p.wall[0], [[-56, 0], [-56, -58], [-46, -66], [-38, -54], [-38, 0]], p.ink);
    shape(ctx, p.wall[2], [[-8, 0], [-8, -82], [10, -88], [10, 0]], p.ink);
    ctx.fillStyle = p.wall[0];
    ctx.strokeStyle = p.ink;
    ctx.beginPath();
    ctx.moveTo(10, -88);
    ctx.quadraticCurveTo(34, -86, 40, -58);
    ctx.lineTo(28, -56);
    ctx.quadraticCurveTo(24, -72, 10, -74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    shape(ctx, p.wall[0], [[36, 0], [36, -30], [46, -36], [52, -26], [52, 0]], p.ink);
    shape(ctx, p.wall[2], [[-30, 0], [-30, -12], [-14, -14], [-14, 0]], p.ink);
  },

  harbor(ctx, p) {
    ctx.strokeStyle = p.ink;
    ctx.fillStyle = p.wall[0];
    ctx.beginPath();
    ctx.moveTo(2, -100);
    ctx.quadraticCurveTo(50, -66, 44, -24);
    ctx.lineTo(2, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = p.wall[2];
    ctx.beginPath();
    ctx.moveTo(-6, -84);
    ctx.quadraticCurveTo(-36, -58, -40, -24);
    ctx.lineTo(-6, -24);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-2, -108);
    ctx.lineTo(-2, -14);
    ctx.stroke();
    ctx.fillStyle = p.roof[2];
    ctx.beginPath();
    ctx.moveTo(-66, -30);
    ctx.quadraticCurveTo(-52, -14, -44, -14);
    ctx.lineTo(48, -14);
    ctx.quadraticCurveTo(62, -16, 72, -32);
    ctx.quadraticCurveTo(66, 4, 38, 6);
    ctx.lineTo(-32, 6);
    ctx.quadraticCurveTo(-58, 2, -66, -30);
    ctx.fill();
    ctx.stroke();
  },

  moria(ctx, p, line) {
    glow(ctx, 0, -34, 58, p.lamp, 0.55);
    ctx.fillStyle = p.slate[2];
    ctx.strokeStyle = p.ink;
    ctx.beginPath();
    ctx.moveTo(-25, 0);
    ctx.lineTo(-25, -38);
    ctx.arc(0, -38, 25, Math.PI, 0);
    ctx.lineTo(25, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = p.lamp;
    ctx.lineWidth = line * 1.15;
    ctx.beginPath();
    ctx.moveTo(-15, 0);
    ctx.lineTo(-15, -38);
    ctx.arc(0, -38, 15, Math.PI, 0);
    ctx.lineTo(15, 0);
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -50);
    ctx.stroke();
  },

  mallorn(ctx, p) {
    glow(ctx, 0, -62, 78, p.gold[1], 0.6);
    ctx.fillStyle = p.wall[1];
    ctx.strokeStyle = p.ink;
    ctx.beginPath();
    ctx.moveTo(-13, 0);
    ctx.quadraticCurveTo(-5, -30, -5, -62);
    ctx.lineTo(6, -62);
    ctx.quadraticCurveTo(6, -30, 14, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const puffs: [number, number, number][] = [[-27, -56, 21], [27, -58, 21], [-16, -80, 23], [18, -82, 22], [0, -98, 18], [0, -68, 24]];
    ctx.fillStyle = p.gold[2];
    for (const [x, y, r] of puffs) {
      ellipse(ctx, x, y, r, r * 0.82);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = p.gold[0];
    for (const [x, y, r] of puffs) {
      ellipse(ctx, x - r * 0.1, y - r * 0.12, r * 0.88, r * 0.7);
      ctx.fill();
    }
    ctx.fillStyle = p.gold[1];
    for (const [x, y, r] of puffs) {
      ellipse(ctx, x - r * 0.3, y - r * 0.34, r * 0.42, r * 0.3);
      ctx.fill();
    }
    ctx.fillStyle = p.wall[1];
    for (const [x, y] of [[-20, -52], [14, -60], [-2, -80], [27, -72]]) {
      ellipse(ctx, x, y, 2.8, 2.8);
      ctx.fill();
    }
  },

  orthanc(ctx, p) {
    ctx.strokeStyle = p.ink;
    ctx.fillStyle = alpha(p.tint.brown, 0.9);
    ellipse(ctx, 0, -8, 62, 17);
    ctx.fill();
    ctx.lineWidth *= 1.9;
    ctx.stroke();
    ctx.lineWidth /= 1.9;
    shape(ctx, p.slate[0], [[-15, -6], [-11, -70], [-15, -78], [-14, -104], [-7, -86], [-3, -100], [0, -86], [4, -100], [7, -86], [14, -104], [15, -78], [11, -70], [15, -6]], p.ink);
    shape(ctx, p.slate[2], [[3, -6], [2, -84], [4, -98], [7, -86], [14, -104], [15, -78], [11, -70], [15, -6]]);
    ctx.fillStyle = p.lamp;
    for (const y of [-30, -46, -60]) ctx.fillRect(-7, y, 3, 6);
  },

  keep(ctx, p) {
    shape(ctx, p.wall[2], [[-88, 0], ...crenels(-88, -2, -30, 12), [-2, 0]], p.ink);
    shape(ctx, p.wall[0], [[-8, 0], ...crenels(-8, 46, -64, 11), [46, 0]], p.ink);
    shape(ctx, p.wall[2], [[24, 0], [24, -64], [46, -64], [46, 0]]);
    shape(ctx, p.wall[0], [[6, -62], ...crenels(6, 32, -94, 9), [32, -62]], p.ink);
    shape(ctx, p.slate[2], [[2, 0], [2, -18], [9, -26], [16, -18], [16, 0]]);
  },

  hall(ctx, p) {
    ctx.fillStyle = p.hill[0];
    ctx.strokeStyle = p.ink;
    ctx.beginPath();
    ctx.moveTo(-104, 0);
    ctx.bezierCurveTo(-74, -10, -58, -46, -30, -50);
    ctx.lineTo(40, -50);
    ctx.bezierCurveTo(64, -44, 76, -10, 104, 0);
    ctx.fill();
    ctx.stroke();
    house(ctx, p, -78, 18, 14, p.roof);
    house(ctx, p, 44, 18, 14, p.roof);
    shape(ctx, p.wall[0], [[-40, -48], [-40, -68], [48, -68], [48, -48]], p.ink);
    shape(ctx, p.gold[0], [[-52, -64], [-30, -104], [38, -104], [60, -64]], p.ink);
    shape(ctx, p.gold[1], [[-52, -64], [-30, -104], [-6, -104], [-16, -64]]);
    ctx.beginPath();
    ctx.moveTo(-30, -104);
    ctx.lineTo(-40, -114);
    ctx.moveTo(38, -104);
    ctx.lineTo(48, -114);
    ctx.stroke();
    shape(ctx, p.roof[2], [[-2, -48], [-2, -64], [10, -64], [10, -48]]);
  },

  city(ctx, p) {
    const tiers: [number, number, number][] = [[78, 0, 20], [64, -17, 18], [51, -32, 17], [38, -46, 15], [26, -58, 13]];
    for (const [half, y, h] of tiers) {
      ctx.fillStyle = p.wall[0];
      ctx.strokeStyle = p.ink;
      ctx.beginPath();
      ctx.moveTo(-half, y);
      ctx.lineTo(-half * 0.94, y - h);
      ctx.quadraticCurveTo(0, y - h - half * 0.16, half * 0.94, y - h);
      ctx.lineTo(half, y);
      ctx.quadraticCurveTo(0, y + half * 0.12, -half, y);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = alpha(p.wall[2], 0.85);
      ctx.beginPath();
      ctx.moveTo(half * 0.3, y + half * 0.04);
      ctx.lineTo(half * 0.28, y - h - half * 0.07);
      ctx.quadraticCurveTo(half * 0.7, y - h - half * 0.04, half * 0.94, y - h);
      ctx.lineTo(half, y);
      ctx.quadraticCurveTo(half * 0.66, y + half * 0.05, half * 0.3, y + half * 0.04);
      ctx.fill();
    }
    // La roca que parte la ciudad en dos, como la proa de un barco.
    shape(ctx, p.rock[0], [[-5, 10], [-9, -40], [0, -74], [9, -40], [7, 10]], p.ink);
    shape(ctx, p.wall[1], [[-6, -70], [-5, -106], [0, -124], [5, -106], [6, -70]], p.ink);
    ctx.fillStyle = p.lamp;
    for (const [x, y] of [[-52, -9], [-30, -10], [36, -10], [-40, -25], [30, -25], [-24, -39], [22, -39]]) ctx.fillRect(x, y, 4, 5);
  },

  gate(ctx, p) {
    const tower = (x: number) => shape(ctx, p.slate[0], [[x - 15, 0], [x - 12, -78], [x - 18, -84], [x - 16, -104], [x - 7, -90], [x, -108], [x + 7, -90], [x + 16, -104], [x + 18, -84], [x + 12, -78], [x + 15, 0]], p.ink);
    shape(ctx, p.slate[2], [[-60, 0], ...crenels(-60, 60, -52, 11), [60, 0]], p.ink);
    ctx.strokeStyle = p.ember;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -44);
    ctx.stroke();
    tower(-62);
    tower(62);
  },

  doom(ctx, p) {
    glow(ctx, 0, -96, 84, p.ember, 0.6);
    const smoke = (x: number, y: number, r: number, a: number) => {
      ctx.fillStyle = alpha(p.dark[2], a);
      ellipse(ctx, x, y, r, r * 0.72);
      ctx.fill();
    };
    smoke(4, -112, 16, 0.55);
    smoke(16, -130, 21, 0.42);
    smoke(36, -148, 26, 0.3);
    smoke(62, -162, 29, 0.18);
    const body = ctx.createLinearGradient(0, -100, 0, 0);
    body.addColorStop(0, p.dark[0]);
    body.addColorStop(0.7, p.dark[2]);
    body.addColorStop(1, alpha(p.dark[2], 0));
    ctx.fillStyle = body;
    path(ctx, [[-92, 0], [-58, -30], [-34, -66], [-17, -100], [-8, -94], [3, -97], [15, -99], [32, -66], [60, -28], [92, 0]], true);
    ctx.fill();
    ctx.strokeStyle = p.ink;
    path(ctx, [[-76, -14], [-58, -30], [-34, -66], [-17, -100], [-8, -94], [3, -97], [15, -99], [32, -66], [60, -28], [76, -14]]);
    ctx.stroke();
    ctx.strokeStyle = p.ember;
    ctx.lineWidth *= 1.5;
    ctx.beginPath();
    trace(ctx, [[-2, -94], [-8, -76], [2, -60], [-6, -42], [4, -24]]);
    trace(ctx, [[10, -96], [18, -74], [16, -58]]);
    trace(ctx, [[-13, -96], [-24, -72], [-22, -60]]);
    ctx.stroke();
  },

  tower(ctx, p) {
    glow(ctx, 0, -98, 46, p.ember, 0.7);
    shape(ctx, p.slate[2], [[-34, 0], [-28, -30], [-32, -38], [-20, -42], [-16, -66], [-20, -74], [-11, -78], [-9, -94], [-13, -110], [-4, -100], [4, -100], [13, -110], [9, -94], [11, -78], [20, -74], [16, -66], [20, -42], [32, -38], [28, -30], [34, 0]], p.ink);
    shape(ctx, p.slate[0], [[-34, 0], [-28, -30], [-32, -38], [-20, -42], [-16, -66], [-20, -74], [-11, -78], [-9, -94], [-6, -94], [-8, -60], [-14, -30], [-16, 0]]);
    ctx.fillStyle = p.ember;
    for (const [x, y] of [[-3, -30], [3, -48], [-2, -64], [8, -18], [-10, -14]]) ctx.fillRect(x, y, 4, 7);
    ellipse(ctx, 0, -101, 4, 7);
    ctx.fill();
  },

  morgul(ctx, p) {
    glow(ctx, 0, -58, 68, p.ghost, 0.65);
    shape(ctx, p.wall[2], [[-44, 0], ...crenels(-44, 44, -30, 10), [44, 0]], p.ink);
    shape(ctx, p.wall[0], [[-13, -28], [-10, -80], [-16, -88], ...crenels(-16, 16, -96, 7), [16, -88], [10, -80], [13, -28]], p.ink);
    shape(ctx, p.wall[2], [[2, -28], [2, -88], [16, -88], [10, -80], [13, -28]]);
    ctx.fillStyle = p.ghost;
    for (const [x, y] of [[-5, -72], [-5, -54], [-28, -18], [20, -18]]) ctx.fillRect(x, y, 5, 8);
  },
};

function drawGlyph(ctx: Ctx, g: Glyph, p: Palette, px: number) {
  const line = Math.max(0.75, 0.8 * px);
  switch (g.kind) {
    case 'mountain':
      return mountain(ctx, g, p.rock, p.ink, line, g.size > 21 ? p.snow : null);
    case 'lonely':
      return mountain(ctx, g, p.rock, p.ink, line, p.snow);
    case 'darkmountain':
      return mountain(ctx, g, p.dark, p.ink, line, null);
    case 'hill':
      return hill(ctx, g, p.hill, p.ink, line);
    case 'crag':
      return hill(ctx, g, p.crag, p.ink, line, true);
    case 'tree':
      return tree(ctx, g, p.tree, p.ink, line);
    case 'darktree':
      return tree(ctx, g, p.gloom, p.ink, line);
    case 'gold':
      return tree(ctx, g, p.gold, p.ink, line);
    case 'bush':
      return tree(ctx, g, p.bush, p.ink, line);
    case 'pine':
      return pine(ctx, g, p.pine, p.ink, line);
    case 'tuft':
      return tuft(ctx, g, p.grass, line);
    case 'reed':
      return reed(ctx, g, p, line);
    case 'dune':
      ctx.strokeStyle = p.sand;
      ctx.lineWidth = line;
      ctx.beginPath();
      ctx.moveTo(g.x - g.size * 1.6, g.y);
      ctx.quadraticCurveTo(g.x - g.size * 0.4, g.y - g.size * 0.8, g.x + g.size * 0.3, g.y - g.size * 0.1);
      ctx.quadraticCurveTo(g.x + g.size * 0.9, g.y - g.size * 0.5, g.x + g.size * 1.7, g.y);
      return ctx.stroke();
    default: {
      const k = g.size / 100;
      ctx.save();
      ctx.translate(g.x, g.y);
      ctx.scale(k, k);
      ctx.lineWidth = Math.max(0.55, 0.75 * px) / k;
      SKETCHES[g.kind]?.(ctx, p, ctx.lineWidth);
      ctx.restore();
    }
  }
}

/* ------------------------------------------------------------- Papel */

/** Mancha de borde difuminado con la forma de un polígono. Con `until`, se pierde hacia el este. */
function wash(ctx: Ctx, points: Point[], color: string, strength: number, soft: number, until?: [from: number, to: number]) {
  const layers = 6;
  let paint: string | CanvasGradient = alpha(color, strength / layers);
  if (until) {
    paint = ctx.createLinearGradient(until[0], 0, until[1], 0);
    paint.addColorStop(0, alpha(color, strength / layers));
    paint.addColorStop(1, alpha(color, 0));
  }
  ctx.fillStyle = paint;
  ctx.strokeStyle = paint;
  ctx.lineJoin = 'round';
  path(ctx, points, true);
  for (let i = 0; i < layers; i += 1) {
    ctx.lineWidth = Math.max(0.01, (soft * i * 2) / (layers - 1));
    ctx.fill();
    ctx.stroke();
  }
}

const blob = (ctx: Ctx, x: number, y: number, rx: number, ry: number, color: string, a: number) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const paint = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  paint.addColorStop(0, alpha(color, a));
  paint.addColorStop(0.55, alpha(color, a * 0.62));
  paint.addColorStop(1, alpha(color, 0));
  ctx.fillStyle = paint;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();
};

const MORDOR: Point[] = curve([[772, 492], [826, 474], [900, 466], [980, 468], [1070, 486], [1180, 520], [1190, 640], [1180, 740], [1080, 756], [1000, 762], [900, 754], [816, 726], [788, 670], [778, 604], [775, 550], [772, 492]], 5);

const WAVES: Point[] = [];
for (let j = 0; j < 30; j += 1) {
  for (let i = 0; i < 14; i += 1) {
    const n = j * 50 + i;
    const x = WORLD.left + 30 + i * 74 + (hash(n, 61) - 0.5) * 60;
    const y = WORLD.top + 40 + j * 50 + (hash(n, 62) - 0.5) * 40;
    if (hash(n, 63) < 0.5 && !insidePolygon(x, y, LAND) && !insidePolygon(x + 26, y, LAND) && !insidePolygon(x - 26, y, LAND)) WAVES.push([x, y]);
  }
}

const SMOOTH_RIVERS = RIVERS.map((r) => ({ points: curve(r.points, 7), width: r.width }));
const SMOOTH_ROADS = ROADS.map((r) => curve(r, 6));

function drawCompass(ctx: Ctx, p: Palette, x: number, y: number, r: number, line: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = p.ink;
  ctx.lineWidth = line;
  for (const k of [0.62, 0.69]) {
    ellipse(ctx, 0, 0, r * k, r * k);
    ctx.stroke();
  }
  for (const [turn, length, width] of [[Math.PI / 4, 0.6, 0.12], [0, 1, 0.16]] as const) {
    for (let i = 0; i < 4; i += 1) {
      ctx.save();
      ctx.rotate(turn + (i * Math.PI) / 2);
      shape(ctx, p.wall[0], [[0, 0], [-r * width, -r * width], [0, -r * length]], p.ink);
      shape(ctx, i === 0 && turn === 0 ? p.roof[0] : p.ink, [[0, 0], [r * width, -r * width], [0, -r * length]], p.ink);
      ctx.restore();
    }
  }
  ctx.fillStyle = p.ink;
  ctx.font = `${r * 0.36}px Ringbearer, serif`;
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -r * 1.1);
  ctx.restore();
}

function drawFrame(ctx: Ctx, p: Palette, px: number) {
  const { left, top, right, bottom } = WORLD;
  const [w, h] = [right - left, bottom - top];
  const [outer, inner] = [7, 13];
  const line = Math.max(0.9, px);
  ctx.strokeStyle = p.land;
  ctx.lineWidth = inner * 2;
  ctx.strokeRect(left, top, w, h);
  ctx.strokeStyle = p.frame;
  ctx.lineWidth = line;
  ctx.strokeRect(left + outer, top + outer, w - outer * 2, h - outer * 2);
  ctx.strokeRect(left + inner, top + inner, w - inner * 2, h - inner * 2);
  // Escala alterna en el marco: un tramo cada 50 millas.
  ctx.fillStyle = p.frame;
  for (let i = 0; i * 100 + 50 < w - inner * 2; i += 1) {
    ctx.fillRect(left + inner + i * 100, top + outer, 50, inner - outer);
    ctx.fillRect(left + inner + i * 100, bottom - inner, 50, inner - outer);
  }
  for (let i = 0; i * 100 + 50 < h - inner * 2; i += 1) {
    ctx.fillRect(left + outer, top + inner + i * 100, inner - outer, 50);
    ctx.fillRect(right - inner, top + inner + i * 100, inner - outer, 50);
  }
}

/** Dibuja la parte del mapa que cae en `area`. `px` es lo que mide en millas un píxel de pantalla. */
export function drawWorld(ctx: Ctx, area: Region, p: Palette, px: number) {
  const { left, top, right, bottom } = WORLD;
  const [w, h] = [right - left, bottom - top];
  const line = Math.max(0.9, px);
  ctx.save();
  ctx.beginPath();
  ctx.rect(area.left, area.top, area.right - area.left, area.bottom - area.top);
  ctx.clip();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Mar, con líneas de profundidad siguiendo la costa.
  ctx.fillStyle = p.sea;
  ctx.fillRect(left, top, w, h);
  const shores = [COASTLINE, ...ISLANDS];
  const shore = (width: number, color: string) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    shores.forEach((s, i) => trace(ctx, s, i > 0));
    ctx.stroke();
  };
  shore(46, alpha(p.shoal, 0.55));
  shore(26, p.shoal);
  for (const [r, a] of [[21, 0.35], [14, 0.55], [7.5, 0.8]] as const) {
    shore(r * 2, alpha(p.foam, a));
    shore(r * 2 - Math.max(1.1, px * 1.1), p.shoal);
  }
  ctx.strokeStyle = alpha(p.foam, 0.9);
  ctx.lineWidth = line * 0.9;
  ctx.beginPath();
  for (const [x, y] of WAVES) {
    ctx.moveTo(x - 9, y);
    ctx.quadraticCurveTo(x - 4.5, y - 4.5, x, y);
    ctx.quadraticCurveTo(x + 4.5, y - 4.5, x + 9, y);
  }
  ctx.stroke();

  // Tierra y colores de cada región.
  const land = () => {
    ctx.beginPath();
    trace(ctx, LAND, true);
    ISLANDS.forEach((s) => trace(ctx, s, true));
  };
  ctx.fillStyle = p.land;
  land();
  ctx.fill();
  ctx.save();
  land();
  ctx.clip();
  const { tint } = p;
  blob(ctx, 0, 14, 116, 84, tint.green, 0.95);
  blob(ctx, 90, 40, 210, 150, tint.green, 0.5);
  blob(ctx, 330, -30, 130, 90, tint.green, 0.55);
  blob(ctx, -232, -60, 90, 190, tint.green, 0.5);
  blob(ctx, -190, 140, 110, 130, tint.green, 0.45);
  blob(ctx, 80, 300, 180, 130, tint.green, 0.35);
  blob(ctx, 480, 30, 80, 260, tint.green, 0.45);
  blob(ctx, 330, 160, 110, 80, tint.wheat, 0.35);
  blob(ctx, 520, 448, 170, 88, tint.wheat, 0.95);
  blob(ctx, 440, 460, 120, 60, tint.wheat, 0.5);
  blob(ctx, 580, 660, 190, 110, tint.green, 0.6);
  blob(ctx, 720, 600, 62, 150, tint.green, 0.8);
  blob(ctx, 640, 260, 110, 100, tint.brown, 0.75);
  blob(ctx, 712, 456, 66, 48, tint.brown, 0.9);
  blob(ctx, 680, 414, 70, 50, tint.brown, 0.7);
  blob(ctx, 340, -240, 160, 90, tint.brown, 0.4);
  blob(ctx, 930, 40, 300, 190, tint.wheat, 0.5);
  blob(ctx, 860, 300, 260, 150, tint.brown, 0.4);
  blob(ctx, 300, 330, 130, 100, tint.green, 0.4);
  blob(ctx, 290, 610, 150, 90, tint.green, 0.35);
  const north = ctx.createLinearGradient(0, top, 0, -210);
  north.addColorStop(0, tint.ice);
  north.addColorStop(1, alpha(tint.ice, 0));
  ctx.fillStyle = north;
  ctx.fillRect(left, top, w, h);
  const south = ctx.createLinearGradient(0, bottom, 0, 770);
  south.addColorStop(0, tint.sand);
  south.addColorStop(1, alpha(tint.sand, 0));
  ctx.fillStyle = south;
  ctx.fillRect(left, top, w, h);
  wash(ctx, MORDOR, tint.ash, 1.5, 14, [850, 1120]);
  blob(ctx, 856, 545, 130, 84, tint.ash, 0.75);
  blob(ctx, 966, 692, 116, 46, tint.wheat, 0.4);
  WOODLANDS.forEach(({ area: wood, kind }) => wash(ctx, wood, p.floor[kind], 1.35, 5));
  ctx.restore();

  // Sombra interior de la costa y línea de costa.
  shore(line * 1.25, p.ink);

  // Ríos: más anchos cuanto más cerca del mar.
  for (const { points, width } of SMOOTH_RIVERS) {
    const n = points.length;
    ctx.strokeStyle = p.river;
    const chunks = 8;
    for (let i = 0; i < chunks; i += 1) {
      const from = Math.floor(((n - 1) * i) / chunks);
      const to = Math.floor(((n - 1) * (i + 1)) / chunks);
      ctx.lineWidth = Math.max(px * 0.9, lerp(width[0], width[1], (i + 0.5) / chunks));
      ctx.beginPath();
      trace(ctx, points.slice(from, to + 1));
      ctx.stroke();
    }
  }
  for (const lake of LAKES) {
    path(ctx, lake, true);
    ctx.fillStyle = p.shoal;
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (const [r, a] of [[14, 0.35], [7, 0.6]] as const) {
      ctx.strokeStyle = alpha(p.foam, a);
      ctx.lineWidth = r * 2;
      ctx.stroke();
      ctx.strokeStyle = p.shoal;
      ctx.lineWidth = r * 2 - Math.max(1, px);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = p.ink;
    ctx.lineWidth = line * 0.9;
    ctx.stroke();
  }

  // Caminos.
  ctx.strokeStyle = p.road;
  ctx.lineWidth = Math.max(0.9, px * 0.9);
  ctx.setLineDash([5, 3.4]);
  ctx.beginPath();
  SMOOTH_ROADS.forEach((road) => trace(ctx, road));
  ctx.stroke();
  ctx.setLineDash([]);

  for (const g of GLYPHS) {
    const reach = g.size * 1.7;
    if (g.x + reach < area.left || g.x - reach > area.right || g.y + 4 < area.top || g.y - reach > area.bottom) continue;
    drawGlyph(ctx, g, p, px);
  }

  drawCompass(ctx, p, -176, 640, 62, line);

  // Papel viejo: manchas, bordes tostados y marco.
  for (let i = 0; i < 16; i += 1) {
    const r = lerp(70, 210, hash(i, 72));
    blob(ctx, lerp(left, right, hash(i, 70)), lerp(top, bottom, hash(i, 71)), r, r * lerp(0.6, 1, hash(i, 73)), p.stain, 0.075);
  }
  const edge = 150;
  for (const [x0, y0, x1, y1] of [[left, 0, left + edge, 0], [right, 0, right - edge, 0], [0, top, 0, top + edge], [0, bottom, 0, bottom - edge]] as const) {
    const burn = ctx.createLinearGradient(x0, y0, x1, y1);
    burn.addColorStop(0, alpha(p.stain, 0.36));
    burn.addColorStop(0.4, alpha(p.stain, 0.1));
    burn.addColorStop(1, alpha(p.stain, 0));
    ctx.fillStyle = burn;
    ctx.fillRect(left, top, w, h);
  }
  drawFrame(ctx, p, px);
  ctx.restore();
}
