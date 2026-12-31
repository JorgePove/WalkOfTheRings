import { lerp } from './noise';

/**
 * Árboles, plantas y objetos del paisaje. Todo se dibuja por código.
 * Cada función pinta con la base en (0, 0) y crece hacia arriba (y negativa) hasta la altura `h`.
 */

export type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export interface Paint {
  base: string;
  light: string;
  shade: string;
  accent: string;
  accentLight: string;
  wood: string;
  woodLight: string;
  /** Luz de ventanas y faroles; su intensidad depende de la hora. */
  lamp: string;
  lampAmount: number;
  side: -1 | 1;
}

type Random = () => number;
type Blob = [x: number, y: number, r: number];
type Draw = (ctx: Ctx, h: number, rnd: Random, p: Paint) => void;

function blobs(ctx: Ctx, list: Blob[], color: string, scale = 1, dx = 0, dy = 0) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [x, y, r] of list) {
    ctx.moveTo(x + dx + r * scale, y + dy);
    ctx.arc(x + dx, y + dy, r * scale, 0, Math.PI * 2);
  }
  ctx.fill();
}

function polygon(ctx: Ctx, points: [number, number][], color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}

/** Tronco que se estrecha hacia arriba, con un lado iluminado. */
function trunk(ctx: Ctx, height: number, width: number, lean: number, base: string, light: string, side: number) {
  const top = width * 0.55;
  polygon(ctx, [[-width * 0.75, 0], [-width * 0.42, -height * 0.18], [lean - top / 2, -height], [lean + top / 2, -height], [width * 0.42, -height * 0.18], [width * 0.75, 0]], base);
  const s = side;
  polygon(ctx, [[s * width * 0.12, 0], [s * width * 0.62, 0], [s * width * 0.38, -height * 0.18], [lean + (s * top) / 2, -height], [lean + s * top * 0.1, -height]], light);
}

/** Copa hecha de masas redondas: sombra por debajo, color base y toques de luz del lado del sol. */
function canopy(ctx: Ctx, cx: number, cy: number, rx: number, ry: number, rnd: Random, p: Paint, detail = 10) {
  const list: Blob[] = [[cx, cy, Math.min(rx, ry) * 0.92]];
  for (let i = 0; i < detail; i += 1) {
    const a = (i / detail) * Math.PI * 2 + rnd() * 0.5;
    const r = Math.min(rx, ry) * lerp(0.34, 0.56, rnd());
    list.push([cx + Math.cos(a) * (rx - r * 0.72), cy + Math.sin(a) * (ry - r * 0.72), r]);
  }
  blobs(ctx, list, p.shade, 1, -p.side * rx * 0.05, ry * 0.08);
  blobs(ctx, list, p.base, 0.93);
  const lights: Blob[] = [];
  for (let i = 0; i < detail * 0.9; i += 1) {
    const a = -Math.PI / 2 + p.side * lerp(-0.45, 1.25, rnd());
    const d = lerp(0.18, 0.74, rnd());
    lights.push([cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, Math.min(rx, ry) * lerp(0.12, 0.27, rnd())]);
  }
  ctx.globalAlpha = 0.72;
  blobs(ctx, lights, p.light);
  ctx.globalAlpha = 1;
}

function conifer(ctx: Ctx, h: number, rnd: Random, p: Paint, snow = false) {
  trunk(ctx, h * 0.24, h * 0.045, 0, p.wood, p.woodLight, p.side);
  const tiers = 7;
  for (let t = 0; t < tiers; t += 1) {
    const f = t / (tiers - 1);
    const bottom = -h * lerp(0.1, 0.8, f);
    const top = Math.max(-h, bottom - h * lerp(0.3, 0.2, f));
    const half = h * lerp(0.235, 0.05, f ** 0.9) * lerp(0.88, 1.1, rnd());
    const teeth = 5;
    const edge: [number, number][] = [];
    for (let i = 0; i <= teeth * 2; i += 1) {
      const u = i / (teeth * 2);
      const x = lerp(half, -half, u);
      const droop = Math.abs(x / half) * h * 0.024;
      edge.push([x, bottom + droop + (i % 2 ? -h * 0.022 * lerp(0.6, 1.3, rnd()) : 0)]);
    }
    polygon(ctx, [[0, top], ...edge], t % 2 ? p.base : p.shade);
    const lit = edge.filter(([x]) => x * p.side >= 0);
    ctx.globalAlpha = 0.6;
    polygon(ctx, p.side > 0 ? [[0, top], ...lit] : [[0, top], [0, bottom], ...lit], p.light);
    ctx.globalAlpha = 1;
    if (snow) {
      const y = lerp(top, bottom, 0.74);
      polygon(ctx, [[0, top - h * 0.008], [half * 0.86, y], [half * 0.42, y - h * 0.012], [half * 0.1, y + h * 0.018], [-half * 0.4, y - h * 0.014], [-half * 0.86, y]], p.accent);
    }
  }
}

function branch(ctx: Ctx, x: number, y: number, angle: number, length: number, width: number, depth: number, rnd: Random) {
  const x2 = x + Math.cos(angle) * length;
  const y2 = y + Math.sin(angle) * length;
  const bend = (rnd() - 0.5) * length * 0.3;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo((x + x2) / 2 + bend, (y + y2) / 2, x2, y2);
  ctx.stroke();
  if (!depth) return;
  const forks = rnd() > 0.35 ? 2 : 3;
  for (let i = 0; i < forks; i += 1) {
    const spread = lerp(-0.85, 0.85, i / (forks - 1)) + (rnd() - 0.5) * 0.4;
    branch(ctx, x2, y2, angle + spread, length * lerp(0.52, 0.76, rnd()), width * 0.62, depth - 1, rnd);
  }
}

function blades(ctx: Ctx, h: number, rnd: Random, count: number, spread: number, colors: string[]) {
  for (let i = 0; i < count; i += 1) {
    const x = lerp(-spread, spread, (i + rnd()) / count);
    const tall = h * lerp(0.5, 1, rnd());
    const tip = x + (x / spread) * h * 0.22 + (rnd() - 0.5) * h * 0.24;
    const w = h * 0.028;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(x - w, 0);
    ctx.quadraticCurveTo(x - w * 0.4, -tall * 0.6, tip, -tall);
    ctx.quadraticCurveTo(x + w * 1.4, -tall * 0.5, x + w, 0);
    ctx.fill();
  }
}

function lampGlow(ctx: Ctx, x: number, y: number, r: number, p: Paint) {
  if (p.lampAmount < 0.05) return;
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, p.lamp);
  g.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = 0.5 * p.lampAmount;
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();
}

function stone(ctx: Ctx, h: number, rnd: Random, p: Paint, halfWidth: number, snowy: boolean) {
  const n = 7;
  const outline: [number, number][] = [];
  for (let i = 0; i <= n; i += 1) {
    const a = Math.PI - (i / n) * Math.PI;
    const r = i === 0 || i === n ? 1 : lerp(0.78, 1.06, rnd());
    outline.push([Math.cos(a) * halfWidth * r, -Math.sin(a) * h * r]);
  }
  polygon(ctx, [...outline, [halfWidth * 0.9, h * 0.06], [-halfWidth * 0.9, h * 0.06]], p.base);
  const ridge: [number, number] = [p.side * halfWidth * 0.1, -h * 0.5];
  const lit = p.side > 0 ? outline.slice(Math.floor(n / 2)) : outline.slice(0, Math.ceil(n / 2) + 1);
  polygon(ctx, [ridge, ...lit, [p.side * halfWidth * 0.3, h * 0.04]], p.light);
  ctx.globalAlpha = 0.5;
  polygon(ctx, [[-p.side * halfWidth * 0.9, h * 0.05], [-p.side * halfWidth * 0.75, -h * 0.4], [-p.side * halfWidth * 0.2, -h * 0.12], [p.side * halfWidth * 0.1, h * 0.05]], p.shade);
  ctx.globalAlpha = 1;
  if (snowy) {
    const cap = outline.slice(2, n - 1);
    const under = [...cap].reverse().map(([x, y], i): [number, number] => [x * 0.94, y + h * (i % 2 ? 0.12 : 0.22)]);
    polygon(ctx, [...cap, ...under], p.accent);
  }
}

const DRAW = {
  round(ctx, h, rnd, p) {
    const lean = (rnd() - 0.5) * h * 0.08;
    trunk(ctx, h * 0.52, h * 0.07, lean, p.wood, p.woodLight, p.side);
    canopy(ctx, lean, -h * 0.64, h * lerp(0.28, 0.35, rnd()), h * lerp(0.29, 0.35, rnd()), rnd, p, 11);
  },
  bush(ctx, h, rnd, p) {
    canopy(ctx, 0, -h * 0.42, h * lerp(0.65, 0.95, rnd()), h * 0.52, rnd, p, 8);
  },
  holly(ctx, h, rnd, p) {
    trunk(ctx, h * 0.3, h * 0.06, 0, p.wood, p.woodLight, p.side);
    canopy(ctx, 0, -h * 0.36, h * 0.31, h * 0.24, rnd, p, 9);
    canopy(ctx, (rnd() - 0.5) * h * 0.06, -h * 0.66, h * 0.23, h * 0.24, rnd, p, 9);
    canopy(ctx, 0, -h * 0.87, h * 0.12, h * 0.13, rnd, p, 6);
    const berries: Blob[] = [];
    for (let i = 0; i < 26; i += 1) {
      const y = lerp(0.2, 0.92, rnd());
      berries.push([(rnd() - 0.5) * h * 0.56 * (1.08 - y), -h * y, Math.max(0.8, h * 0.014)]);
    }
    blobs(ctx, berries, p.accent);
  },
  pine: (ctx, h, rnd, p) => conifer(ctx, h, rnd, p),
  snowpine: (ctx, h, rnd, p) => conifer(ctx, h, rnd, p, true),
  poplar(ctx, h, rnd, p) {
    trunk(ctx, h * 0.3, h * 0.05, 0, p.wood, p.woodLight, p.side);
    for (let i = 0; i < 4; i += 1) canopy(ctx, (rnd() - 0.5) * h * 0.03, -h * lerp(0.3, 0.86, i / 3), h * lerp(0.15, 0.075, i / 3), h * 0.16, rnd, p, 6);
  },
  cypress(ctx, h, rnd, p) {
    trunk(ctx, h * 0.12, h * 0.04, 0, p.wood, p.woodLight, p.side);
    const w = h * lerp(0.085, 0.115, rnd());
    const flame = (half: number, from: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(from, -h * 0.06);
      ctx.bezierCurveTo(from + half * 1.5, -h * 0.12, from + half * 1.05, -h * 0.62, 0, -h);
      ctx.bezierCurveTo(from - w * 0.7, -h * 0.66, from - w * 0.5, -h * 0.2, from, -h * 0.06);
      ctx.fill();
    };
    ctx.fillStyle = p.shade;
    ctx.beginPath();
    ctx.moveTo(0, -h * 0.05);
    ctx.bezierCurveTo(w * 1.5, -h * 0.1, w * 1.1, -h * 0.62, 0, -h);
    ctx.bezierCurveTo(-w * 1.1, -h * 0.62, -w * 1.5, -h * 0.1, 0, -h * 0.05);
    ctx.fill();
    flame(p.side * w * 0.78, p.side * w * 0.18, p.base);
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = p.light;
    ctx.lineWidth = Math.max(0.6, h * 0.008);
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const y = -h * lerp(0.18, 0.8, i / 5);
      const x = p.side * w * lerp(0.7, 0.2, i / 5);
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x * 0.8, y - h * 0.06, x * 0.4, y - h * 0.12);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  },
  stonepine(ctx, h, rnd, p) {
    const lean = (rnd() - 0.5) * h * 0.18;
    ctx.strokeStyle = p.accent;
    ctx.lineCap = 'round';
    ctx.lineWidth = h * 0.05;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.01);
    ctx.quadraticCurveTo(lean * 0.1, -h * 0.35, lean, -h * 0.66);
    ctx.stroke();
    ctx.lineWidth = h * 0.024;
    ctx.beginPath();
    for (const dx of [-0.26, -0.1, 0.12, 0.27]) {
      ctx.moveTo(lean * 0.7, -h * 0.52);
      ctx.quadraticCurveTo(lean + dx * h * 0.4, -h * 0.68, lean + dx * h, -h * 0.76);
    }
    ctx.stroke();
    for (const [dx, dy, rx] of [[-0.24, -0.78, 0.2], [0.25, -0.78, 0.2], [0, -0.86, 0.29]]) {
      canopy(ctx, lean + dx * h, dy * h, rx * h, h * 0.115, rnd, p, 9);
    }
  },
  olive(ctx, h, rnd, p) {
    ctx.strokeStyle = p.accent;
    ctx.lineCap = 'round';
    ctx.lineWidth = h * 0.12;
    ctx.beginPath();
    ctx.moveTo(-h * 0.03, 0);
    ctx.bezierCurveTo(h * 0.08, -h * 0.16, -h * 0.1, -h * 0.26, h * 0.02, -h * 0.48);
    ctx.stroke();
    for (const [dx, dy] of [[-0.26, -0.58], [0.24, -0.6], [0, -0.76]]) canopy(ctx, dx * h, dy * h, h * 0.25, h * 0.2, rnd, p, 8);
  },
  willow(ctx, h, rnd, p) {
    trunk(ctx, h * 0.6, h * 0.085, h * 0.03, p.wood, p.woodLight, p.side);
    canopy(ctx, 0, -h * 0.72, h * 0.4, h * 0.25, rnd, p, 12);
    ctx.lineCap = 'round';
    for (let i = 0; i < 46; i += 1) {
      const u = (i + rnd()) / 46;
      const x = lerp(-0.44, 0.44, u) * h;
      const top = -h * (0.62 + 0.16 * Math.sqrt(Math.max(0, 1 - (x / (h * 0.46)) ** 2)));
      const length = h * lerp(0.26, 0.56, rnd()) * (1 - Math.abs(x / h) * 0.3);
      const end = Math.min(-h * 0.05, top + length);
      ctx.strokeStyle = x * p.side > h * 0.08 && rnd() > 0.35 ? p.light : rnd() > 0.45 ? p.base : p.shade;
      ctx.globalAlpha = 0.9;
      ctx.lineWidth = h * lerp(0.008, 0.017, rnd());
      ctx.beginPath();
      ctx.moveTo(x * 0.9, top);
      ctx.quadraticCurveTo(x * 1.1, (top + end) / 2, x * 1.08 + (rnd() - 0.5) * h * 0.03, end);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  },
  /** Árbol alto de tronco claro y copa amarilla. */
  golden(ctx, h, rnd, p) {
    const lean = (rnd() - 0.5) * h * 0.05;
    const w = h * 0.036;
    trunk(ctx, h * 0.9, w, lean, p.accent, p.accentLight, p.side);
    ctx.strokeStyle = p.accent;
    ctx.lineCap = 'round';
    const tufts: [number, number, number][] = [];
    for (let i = 0; i < 6; i += 1) {
      const s = i % 2 ? 1 : -1;
      const y = -h * lerp(0.44, 0.84, i / 5);
      const x = lean * (-y / h) + s * h * lerp(0.2, 0.09, i / 5) * lerp(0.8, 1.2, rnd());
      ctx.lineWidth = w * 0.3;
      ctx.beginPath();
      ctx.moveTo(lean * (-y / h), y + h * 0.06);
      ctx.quadraticCurveTo(x * 0.6, y + h * 0.02, x, y - h * 0.02);
      ctx.stroke();
      tufts.push([x, y - h * 0.04, h * lerp(0.13, 0.1, i / 5)]);
    }
    tufts.push([lean, -h * 0.92, h * 0.12]);
    for (const [x, y, r] of tufts) canopy(ctx, x, y, r, r * 0.56, rnd, p, 7);
  },
  /** Tronco enorme de primer plano, con musgo y ramas que salen de cuadro. */
  trunk(ctx, h, rnd, p) {
    const w = h * lerp(0.07, 0.095, rnd());
    ctx.fillStyle = p.base;
    ctx.beginPath();
    ctx.moveTo(-w * 1.5, h * 0.012);
    ctx.quadraticCurveTo(-w * 0.55, -h * 0.05, -w * 0.48, -h * 0.26);
    ctx.lineTo(-w * 0.4, -h);
    ctx.lineTo(w * 0.42, -h);
    ctx.lineTo(w * 0.46, -h * 0.26);
    ctx.quadraticCurveTo(w * 0.55, -h * 0.05, w * 1.5, h * 0.012);
    ctx.fill();
    ctx.globalAlpha = 0.6;
    ctx.fillStyle = p.light;
    ctx.beginPath();
    const s = p.side;
    ctx.moveTo(s * w * 1.45, h * 0.01);
    ctx.quadraticCurveTo(s * w * 0.55, -h * 0.05, s * w * 0.46, -h * 0.26);
    ctx.lineTo(s * w * 0.41, -h);
    ctx.lineTo(s * w * 0.16, -h);
    ctx.quadraticCurveTo(s * w * 0.3, -h * 0.4, s * w * 0.12, -h * 0.12);
    ctx.fill();
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = p.shade;
    ctx.lineWidth = Math.max(1, w * 0.05);
    ctx.beginPath();
    for (let i = 0; i < 7; i += 1) {
      const x = lerp(-0.34, 0.34, rnd()) * w;
      const y = -h * lerp(0.05, 0.7, rnd());
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + w * 0.05, y - h * 0.06, x - w * 0.02, y - h * 0.13);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
    const moss = { ...p, base: p.accent, light: p.accentLight };
    for (let i = 0; i < 3; i += 1) {
      const dir = rnd() > 0.5 ? 1 : -1;
      const y = -h * lerp(0.46, 0.8, (i + rnd()) / 3);
      ctx.strokeStyle = p.base;
      ctx.lineWidth = w * 0.2;
      ctx.beginPath();
      ctx.moveTo(0, y + h * 0.05);
      ctx.quadraticCurveTo(dir * w * 0.9, y, dir * w * 1.6, y - h * 0.03);
      ctx.stroke();
      canopy(ctx, dir * w * 1.9, y - h * 0.03, h * 0.11, h * 0.055, rnd, moss, 9);
    }
  },
  dead(ctx, h, rnd, p) {
    ctx.lineCap = 'round';
    ctx.strokeStyle = p.base;
    branch(ctx, 0, h * 0.01, -Math.PI / 2 + (rnd() - 0.5) * 0.25, h * 0.36, h * 0.055, 4, rnd);
  },
  fern(ctx, h, rnd, p) {
    const fronds = 9;
    ctx.lineCap = 'round';
    for (let i = 0; i < fronds; i += 1) {
      const u = i / (fronds - 1);
      const a = lerp(-2.85, -0.29, u) + (rnd() - 0.5) * 0.16;
      const length = h * lerp(0.72, 1.05, rnd());
      const tipX = Math.cos(a) * length;
      const tipY = Math.sin(a) * length * 0.86;
      const cx = tipX * 0.4;
      const cy = tipY * 1.05 - h * 0.12;
      ctx.strokeStyle = i % 3 === 0 ? p.shade : Math.cos(a) * p.side > 0.1 ? p.light : p.base;
      ctx.lineWidth = h * 0.022;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(cx, cy, tipX, tipY);
      for (let k = 2; k < 10; k += 1) {
        const t = k / 10;
        const x = 2 * (1 - t) * t * cx + t * t * tipX;
        const y = 2 * (1 - t) * t * cy + t * t * tipY;
        const leaf = h * 0.15 * (1 - t * 0.75);
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a + 1.15) * leaf, y + Math.sin(a + 1.15) * leaf);
        ctx.moveTo(x, y);
        ctx.lineTo(x + Math.cos(a - 1.15) * leaf, y + Math.sin(a - 1.15) * leaf);
      }
      ctx.stroke();
    }
  },
  grass: (ctx, h, rnd, p) => blades(ctx, h, rnd, 15, h * 0.5, [p.shade, p.base, p.base, p.light]),
  heather(ctx, h, rnd, p) {
    blades(ctx, h * 0.8, rnd, 15, h * 0.62, [p.shade, p.base]);
    const buds: Blob[] = [];
    const lit: Blob[] = [];
    for (let i = 0; i < 40; i += 1) {
      const x = (rnd() - 0.5) * h * 1.5;
      const y = -h * lerp(0.4, 1, rnd()) * (1 - (Math.abs(x) / h) * 0.45);
      (rnd() > 0.62 ? lit : buds).push([x, y, h * lerp(0.03, 0.062, rnd())]);
    }
    blobs(ctx, buds, p.accent);
    blobs(ctx, lit, p.accentLight);
  },
  reeds(ctx, h, rnd, p) {
    blades(ctx, h * 0.92, rnd, 15, h * 0.34, [p.shade, p.base, p.light]);
    ctx.lineCap = 'round';
    for (let i = 0; i < 4; i += 1) {
      const x = (rnd() - 0.5) * h * 0.5;
      const top = -h * lerp(0.72, 1, rnd());
      ctx.strokeStyle = p.base;
      ctx.lineWidth = h * 0.012;
      ctx.beginPath();
      ctx.moveTo(x * 0.7, 0);
      ctx.lineTo(x, top);
      ctx.stroke();
      ctx.strokeStyle = p.accent;
      ctx.lineWidth = h * 0.045;
      ctx.beginPath();
      ctx.moveTo(x, top + h * 0.03);
      ctx.lineTo(x, top + h * 0.15);
      ctx.stroke();
    }
  },
  rock: (ctx, h, rnd, p) => stone(ctx, h * 0.86, rnd, p, h * lerp(0.62, 0.95, rnd()), p.accent !== p.base),
  menhir(ctx, h, rnd, p) {
    stone(ctx, h, rnd, p, h * lerp(0.17, 0.24, rnd()), false);
    ctx.globalAlpha = 0.35;
    ctx.strokeStyle = p.shade;
    ctx.lineWidth = Math.max(0.7, h * 0.012);
    ctx.beginPath();
    for (let i = 0; i < 3; i += 1) {
      const y = -h * lerp(0.25, 0.7, i / 2);
      ctx.moveTo(-h * 0.1, y);
      ctx.lineTo(h * 0.06, y - h * 0.03);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  },
  /** Muro caído con un arco a medio derrumbar. */
  ruin(ctx, h, rnd, p) {
    const w = h * 1.05;
    const broken = lerp(0.55, 0.8, rnd());
    ctx.fillStyle = p.base;
    ctx.beginPath();
    ctx.moveTo(-w, 0);
    ctx.lineTo(-w, -h * 0.42);
    ctx.lineTo(-w * 0.8, -h * 0.5);
    ctx.lineTo(-w * 0.72, -h * 0.84);
    ctx.lineTo(-w * 0.45, -h);
    ctx.lineTo(-w * 0.1, -h * 0.95);
    ctx.lineTo(w * 0.12, -h * broken);
    ctx.lineTo(w * 0.42, -h * broken * 0.9);
    ctx.lineTo(w * 0.5, -h * 0.4);
    ctx.lineTo(w * 0.78, -h * 0.3);
    ctx.lineTo(w * 0.86, 0);
    ctx.lineTo(w * 0.22, 0);
    ctx.lineTo(w * 0.22, -h * 0.34);
    ctx.arc(-w * 0.12, -h * 0.34, w * 0.34, 0, Math.PI, true);
    ctx.lineTo(-w * 0.46, 0);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 0.55;
    const s = p.side;
    polygon(ctx, s > 0 ? [[w * 0.24, 0], [w * 0.26, -h * 0.5], [w * 0.4, -h * broken * 0.9], [w * 0.5, -h * 0.4], [w * 0.78, -h * 0.3], [w * 0.86, 0]] : [[-w, 0], [-w, -h * 0.42], [-w * 0.8, -h * 0.5], [-w * 0.72, -h * 0.84], [-w * 0.6, -h * 0.9], [-w * 0.62, 0]], p.light);
    ctx.strokeStyle = p.shade;
    ctx.lineWidth = Math.max(0.5, h * 0.012);
    ctx.beginPath();
    for (let i = 0; i < 12; i += 1) {
      const x = lerp(-0.92, -0.5, rnd()) * w * (rnd() > 0.5 ? 1 : -0.75);
      const y = -h * lerp(0.05, 0.36, rnd());
      ctx.moveTo(x, y);
      ctx.lineTo(x + h * 0.14, y);
    }
    ctx.stroke();
    ctx.globalAlpha = 1;
  },
  cottage(ctx, h, rnd, p) {
    const w = h * lerp(0.72, 0.86, rnd());
    const wall = h * 0.42;
    // Chimenea, paredes y tejado de paja.
    polygon(ctx, [[w * 0.36, -h * 0.6], [w * 0.36, -h * 1.02], [w * 0.58, -h * 1.02], [w * 0.58, -h * 0.5]], p.shade);
    polygon(ctx, [[-w, 0], [-w, -wall], [w, -wall], [w, 0]], p.base);
    polygon(ctx, p.side > 0 ? [[w * 0.3, 0], [w * 0.3, -wall], [w, -wall], [w, 0]] : [[-w, 0], [-w, -wall], [-w * 0.3, -wall], [-w * 0.3, 0]], p.light);
    ctx.fillStyle = p.accent;
    ctx.beginPath();
    ctx.moveTo(-w * 1.18, -wall * 0.86);
    ctx.quadraticCurveTo(-w * 0.8, -h * 0.94, -w * 0.5, -h * 0.95);
    ctx.lineTo(w * 0.5, -h * 0.95);
    ctx.quadraticCurveTo(w * 0.8, -h * 0.94, w * 1.18, -wall * 0.86);
    ctx.quadraticCurveTo(0, -wall * 1.12, -w * 1.18, -wall * 0.86);
    ctx.fill();
    ctx.globalAlpha = 0.5;
    polygon(ctx, [[p.side * w * 1.12, -wall * 0.9], [p.side * w * 0.72, -h * 0.9], [p.side * w * 0.1, -h * 0.93], [p.side * w * 0.3, -wall * 1.02]], p.accentLight);
    ctx.globalAlpha = 1;
    ctx.fillStyle = p.wood;
    ctx.fillRect(-w * 0.16, -wall * 0.74, w * 0.32, wall * 0.74);
    for (const x of [-0.62, 0.62]) {
      ctx.fillStyle = p.wood;
      ctx.fillRect(x * w - w * 0.17, -wall * 0.74, w * 0.34, wall * 0.42);
      ctx.globalAlpha = 0.25 + 0.75 * p.lampAmount;
      ctx.fillStyle = p.lamp;
      ctx.fillRect(x * w - w * 0.12, -wall * 0.69, w * 0.24, wall * 0.32);
      ctx.globalAlpha = 1;
      lampGlow(ctx, x * w, -wall * 0.5, h * 0.7, p);
    }
  },
  fence(ctx, h, rnd, p) {
    ctx.strokeStyle = p.base;
    ctx.lineCap = 'round';
    const step = h * 0.95;
    for (let i = -2; i <= 2; i += 1) {
      const x = i * step;
      ctx.lineWidth = h * 0.13;
      ctx.beginPath();
      ctx.moveTo(x, h * 0.04);
      ctx.lineTo(x + (rnd() - 0.5) * h * 0.1, -h);
      ctx.stroke();
      if (i === 2) break;
      ctx.lineWidth = h * 0.08;
      for (const y of [0.42, 0.78]) {
        ctx.beginPath();
        ctx.moveTo(x, -h * (y + (rnd() - 0.5) * 0.08));
        ctx.lineTo(x + step, -h * (y + (rnd() - 0.5) * 0.08));
        ctx.stroke();
      }
    }
  },
  /** Poste que marca la senda cuando la tapa la nieve. */
  post(ctx, h, rnd, p) {
    const lean = (rnd() - 0.5) * h * 0.1;
    polygon(ctx, [[-h * 0.045, 0], [lean - h * 0.04, -h], [lean + h * 0.04, -h], [h * 0.045, 0]], p.base);
    polygon(ctx, [[lean * 0.8 - h * 0.05, -h * 0.72], [lean * 0.86 - h * 0.05, -h * 0.84], [lean * 0.86 + h * 0.05, -h * 0.84], [lean * 0.8 + h * 0.05, -h * 0.72]], '#c9563c');
    blobs(ctx, [[lean, -h, h * 0.06]], '#f2f7fa');
  },
  crystal(ctx, h, rnd, p) {
    const g = ctx.createRadialGradient(0, -h * 0.4, 0, 0, -h * 0.4, h * 1.5);
    g.addColorStop(0, 'rgba(110,230,220,0.34)');
    g.addColorStop(1, 'rgba(110,230,220,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-h * 1.5, -h * 1.9, h * 3, h * 2.2);
    for (let i = 0; i < 5; i += 1) {
      const x = lerp(-0.42, 0.42, i / 4) * h;
      const tall = h * lerp(0.45, 1, rnd()) * (1 - Math.abs(x / h) * 0.6);
      const w = h * lerp(0.07, 0.12, rnd());
      const tip = x + (x / h) * h * 0.5;
      polygon(ctx, [[x - w, 0], [tip - w, -tall * 0.78], [tip, -tall], [tip + w, -tall * 0.78], [x + w, 0]], p.base);
      polygon(ctx, [[x + p.side * w, 0], [tip + p.side * w, -tall * 0.78], [tip, -tall], [x + p.side * w * 0.1, 0]], p.accent);
    }
  },
  lantern(ctx, h, _rnd, p) {
    ctx.strokeStyle = p.base;
    ctx.lineCap = 'round';
    ctx.lineWidth = h * 0.05;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.02);
    ctx.lineTo(0, -h);
    ctx.quadraticCurveTo(h * 0.02, -h * 1.08, h * 0.2, -h * 1.02);
    ctx.stroke();
    const glow = { ...p, lampAmount: Math.max(0.65, p.lampAmount) };
    lampGlow(ctx, h * 0.2, -h * 0.82, h * 1.5, glow);
    ctx.fillStyle = p.accent;
    ctx.fillRect(h * 0.13, -h * 0.93, h * 0.14, h * 0.19);
    ctx.lineWidth = h * 0.025;
    ctx.strokeRect(h * 0.13, -h * 0.93, h * 0.14, h * 0.19);
  },
} satisfies Record<string, Draw>;

export type FloraKind = keyof typeof DRAW;

/** Ancho máximo de cada dibujo respecto a su altura, para reservar espacio. */
const WIDTH: Partial<Record<FloraKind, number>> = {
  bush: 2.4, fern: 2.6, grass: 1.8, heather: 2, rock: 2.2, ruin: 2.3, cottage: 3, fence: 4.4, crystal: 3,
  lantern: 3.4, stonepine: 1.3, willow: 1.2, trunk: 0.8, dead: 1.5, olive: 1.3, golden: 0.75, cypress: 0.4, poplar: 0.5,
};
const HEADROOM: Partial<Record<FloraKind, number>> = { lantern: 1.7, crystal: 1.6, cottage: 1.3, dead: 1.25, fern: 1.25, bush: 1.2 };

export const floraWidth = (kind: FloraKind) => WIDTH[kind] ?? 0.95;
export const floraHeadroom = (kind: FloraKind) => HEADROOM[kind] ?? 1.08;

export function drawFlora(ctx: Ctx, kind: FloraKind, h: number, rnd: Random, paint: Paint) {
  (DRAW[kind] as Draw)(ctx, h, rnd, paint);
}
