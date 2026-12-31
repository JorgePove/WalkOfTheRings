import type { Ctx } from './flora';
import { hash, lerp } from './noise';

/** Montañas, mesetas y riscos. Cada forma es un objeto con su lado de luz, no una simple silueta. */

export interface LandPaint {
  base: string;
  light: string;
  shade: string;
  snow: string;
  snowShade: string;
}

type Point = [number, number];

function fill(ctx: Ctx, points: Point[], color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

/** Ladera irregular que baja de la cumbre a la base. */
function slope(cx: number, base: number, h: number, half: number, dir: -1 | 1, seed: number, rough: number): Point[] {
  const steps = 11;
  const points: Point[] = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const jag = i === 0 || i === steps ? 0 : (hash(i + (dir > 0 ? 40 : 0), seed) - 0.5) * rough;
    points.push([cx + dir * half * (t ** 1.12 + jag * 0.16), base - h * (1 - t) + jag * h * 0.05]);
  }
  return points;
}

export function drawMountain(ctx: Ctx, cx: number, base: number, h: number, half: number, seed: number, p: LandPaint, side: -1 | 1, snow = 0, rough = 1) {
  const left = slope(cx, base, h, half, -1, seed, rough);
  const right = slope(cx, base, h, half, 1, seed, rough);
  fill(ctx, [...[...left].reverse(), ...right.slice(1)], p.base);

  // Arista central: separa la cara iluminada de la que queda en sombra.
  const drift = (hash(90, seed) - 0.5) * half * 0.5 - side * half * 0.1;
  const ridge: Point[] = left.map((_, i) => {
    const t = i / (left.length - 1);
    return [cx + drift * t + (hash(i + 70, seed) - 0.5) * half * 0.2 * Math.min(1, t * 3), base - h * (1 - t)];
  });
  const lit = side > 0 ? right : left;
  fill(ctx, [...lit, ...[...ridge].reverse()], p.light);

  // Contrafuertes en la cara en sombra.
  ctx.globalAlpha = 0.42;
  const dark = side > 0 ? left : right;
  for (let i = 0; i < 3; i += 1) {
    const at = 3 + i * 2;
    const [x, y] = dark[at];
    const [rx, ry] = ridge[at];
    const top: Point = [lerp(rx, x, 0.3 + hash(i, seed + 5) * 0.2), lerp(ry, y, 0.4) - h * 0.08];
    fill(ctx, [top, [top[0] + side * half * 0.05, Math.min(base, top[1] + h * 0.34)], [top[0] - side * half * 0.16, Math.min(base, top[1] + h * 0.3)]], p.light);
  }
  ctx.globalAlpha = 1;

  if (snow > 0.02) {
    const steps = left.length - 1;
    const depth = Math.max(1, Math.round(snow * steps));
    const zigzag = (from: Point, to: Point, count: number, salt: number): Point[] =>
      Array.from({ length: count }, (_, i): Point => {
        const t = (i + 1) / (count + 1);
        const drop = (i % 2 ? 0.02 : 0.13) * h * lerp(0.7, 1.4, hash(i + salt, seed));
        return [lerp(from[0], to[0], t), lerp(from[1], to[1], t) + drop];
      });
    const whole: Point[] = [...left.slice(0, depth + 1).reverse(), ...right.slice(1, depth + 1)];
    fill(ctx, [...whole, ...zigzag(right[depth], left[depth], 7, 200)], p.snowShade);
    const litEdge = lit.slice(0, depth + 1);
    fill(ctx, [...litEdge, ...zigzag(lit[depth], ridge[depth], 3, 220), ...ridge.slice(0, depth + 1).reverse()], p.snow);
  }
}

export function drawMesa(ctx: Ctx, cx: number, base: number, h: number, half: number, seed: number, p: LandPaint, side: -1 | 1) {
  const edge = (dir: -1 | 1): Point[] => {
    const inset = half * lerp(0.42, 0.62, hash(dir + 3, seed));
    return [
      [cx + dir * inset, base - h],
      [cx + dir * (inset + half * 0.05), base - h * 0.72],
      [cx + dir * (inset + half * 0.13), base - h * 0.68],
      [cx + dir * (inset + half * 0.16), base - h * 0.4],
      [cx + dir * (inset + half * 0.27), base - h * 0.35],
      [cx + dir * half * 1.05, base],
    ];
  };
  const left = edge(-1);
  const right = edge(1);
  fill(ctx, [...[...left].reverse(), ...right], p.base);
  const lit = side > 0 ? right : left;
  const split = cx + side * half * lerp(0.02, 0.2, hash(9, seed));
  fill(ctx, [...lit, [split + side * half * 0.14, base], [split, base - h * 0.5], [split - side * half * 0.04, base - h]], p.light);

  // Estratos horizontales.
  ctx.strokeStyle = p.shade;
  ctx.globalAlpha = 0.4;
  ctx.lineWidth = Math.max(0.7, h * 0.012);
  ctx.beginPath();
  for (let i = 1; i < 6; i += 1) {
    const t = i / 6 + (hash(i, seed + 3) - 0.5) * 0.07;
    const y = base - h * (1 - t);
    const w = half * lerp(0.52, 0.86, t);
    ctx.moveTo(cx - w, y);
    ctx.lineTo(cx - w * lerp(0.1, 0.5, hash(i + 20, seed)), y + h * 0.008);
    ctx.moveTo(cx + w * lerp(-0.1, 0.3, hash(i + 30, seed)), y + h * 0.004);
    ctx.lineTo(cx + w, y);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

/** Volcán de cumbre abierta. `heat` enciende el cráter y los regueros de lava. */
export function drawVolcano(ctx: Ctx, cx: number, base: number, h: number, seed: number, p: LandPaint, side: -1 | 1, heat: number) {
  const half = h * 1.35;
  const mouth = h * 0.13;
  const wall = (dir: -1 | 1): Point[] =>
    Array.from({ length: 13 }, (_, i): Point => {
      const t = i / 12;
      const jag = i === 0 || i === 12 ? 0 : (hash(i + (dir > 0 ? 50 : 0), seed) - 0.5) * 0.05;
      return [cx + dir * (mouth + (half - mouth) * (t ** 1.7 + jag)), base - h * (1 - t)];
    });
  const left = wall(-1);
  const right = wall(1);

  const sky = ctx.createRadialGradient(cx, base - h, 0, cx, base - h, h * 1.15);
  sky.addColorStop(0, `rgba(255,150,70,${0.62 * heat})`);
  sky.addColorStop(0.35, `rgba(240,90,50,${0.26 * heat})`);
  sky.addColorStop(1, 'rgba(200,60,40,0)');
  ctx.fillStyle = sky;
  ctx.fillRect(cx - h * 1.2, base - h * 2.2, h * 2.4, h * 2.2);

  const rim: Point[] = [[cx - mouth * 0.4, base - h * 0.965], [cx + mouth * 0.3, base - h * 0.95]];
  fill(ctx, [...[...left].reverse(), ...rim, ...right], p.base);
  const lit = side > 0 ? right : left;
  fill(ctx, [...lit, [cx + side * half * 0.2, base], [cx + side * mouth * 0.7, base - h * 0.5], [cx + side * mouth * 0.3, base - h * 0.95]], p.light);

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let k = 0; k < 4; k += 1) {
    const dir = k % 2 ? 1 : -1;
    const reach = lerp(0.34, 0.82, hash(k, seed + 8));
    ctx.beginPath();
    for (let i = 0; i <= 9; i += 1) {
      const t = (i / 9) * reach;
      const x = cx + dir * (mouth * 0.5 + (half * 0.62 - mouth) * t ** 1.6 * lerp(0.25, 0.9, hash(k + 3, seed))) + (hash(i + k * 12, seed + 9) - 0.5) * h * 0.045;
      const y = base - h * (0.955 - t);
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.strokeStyle = `rgba(255,110,48,${0.32 * heat})`;
    ctx.lineWidth = h * 0.034;
    ctx.stroke();
    ctx.strokeStyle = `rgba(255,206,120,${0.95 * heat})`;
    ctx.lineWidth = h * 0.01;
    ctx.stroke();
  }
}
