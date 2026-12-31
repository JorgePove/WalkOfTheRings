import type { BiomeId } from '../domain/route';
import { BIOMES } from './biomes';
import { css, lab, mix, shift, type Lab } from './color';
import { drawFlora, type FloraKind, type Paint } from './flora';
import { hash, lerp, noise, sequence } from './noise';
import { drawMesa, drawMountain, drawVolcano, type LandPaint } from './terrain';

/** Franja del mapa que corresponde a una etapa, dibujada con el mismo arte que los paisajes. */

type Decor = [kind: FloraKind, size: number, color: string, weight: number, accent?: string];

interface BandStyle {
  decor: Decor[];
  /** Proporción de huecos que llevan algo. */
  density: number;
  peaks?: { shape: 'mountain' | 'mesa' | 'crag'; color: string; size: number; chance: number; snow?: number };
  water?: string;
  pools?: string;
}

const BANDS: Record<BiomeId, BandStyle> = {
  hills: { density: 0.5, decor: [['round', 26, '#4c8a45', 5], ['cottage', 19, '#efe3c8', 1, '#a8703f'], ['bush', 11, '#5a9a4c', 2], ['fence', 8, '#a98a62', 1]] },
  forest: { density: 0.95, decor: [['round', 34, '#33644a', 6], ['pine', 36, '#2d594a', 3], ['fern', 12, '#3f7a43', 1]] },
  moor: { density: 0.55, decor: [['heather', 13, '#7a6a4a', 6, '#9a5f9e'], ['menhir', 18, '#8b8a8f', 1], ['rock', 11, '#8b8a8f', 1], ['ruin', 20, '#8d8796', 0.4]] },
  pines: { density: 0.8, decor: [['pine', 34, '#2f5f50', 8], ['rock', 12, '#8a8f92', 1]], peaks: { shape: 'mountain', color: '#6f8f96', size: 74, chance: 0.12, snow: 0.3 } },
  holly: { density: 0.45, decor: [['holly', 24, '#3c6340', 3, '#c8372f'], ['bush', 11, '#8b8d4e', 4], ['rock', 12, '#a08f7c', 1], ['ruin', 20, '#a49c8c', 0.5]], peaks: { shape: 'mountain', color: '#8390ab', size: 80, chance: 0.1, snow: 0.45 } },
  snow: { density: 0.35, decor: [['snowpine', 30, '#4d6f73', 4, '#f2f7fa'], ['rock', 13, '#78869a', 2, '#f2f7fa']], peaks: { shape: 'mountain', color: '#8ea1bb', size: 88, chance: 0.24, snow: 0.8 } },
  cave: { density: 0.5, decor: [['rock', 18, '#3d455f', 5], ['crystal', 17, '#3f8f9b', 2, '#9ff0e6']], peaks: { shape: 'crag', color: '#2c3650', size: 58, chance: 0.2 } },
  golden: { density: 0.9, decor: [['golden', 46, '#dfb23c', 8, '#d8d4c8'], ['fern', 11, '#a8963a', 1]] },
  river: { density: 0.45, decor: [['willow', 30, '#7da253', 2], ['poplar', 30, '#5b9056', 3], ['reeds', 15, '#6f8c46', 3, '#7a4f2d'], ['round', 22, '#578a54', 2]], water: '#5b9db6' },
  canyon: { density: 0.35, decor: [['stonepine', 28, '#6b8443', 2, '#7b5238'], ['rock', 14, '#b9785a', 3], ['bush', 10, '#7f8a45', 2]], peaks: { shape: 'mesa', color: '#bd7c5d', size: 60, chance: 0.2 }, water: '#58a9aa' },
  crags: { density: 0.4, decor: [['rock', 18, '#7d828c', 5], ['dead', 20, '#544d49', 1]], peaks: { shape: 'crag', color: '#76808f', size: 72, chance: 0.4 } },
  marsh: { density: 0.55, decor: [['reeds', 18, '#66713c', 6, '#5b4128'], ['dead', 24, '#4b4636', 1.5]], pools: '#8fa294' },
  garden: { density: 0.6, decor: [['cypress', 32, '#456b48', 3], ['olive', 20, '#8b9c74', 4, '#7a6650'], ['stonepine', 28, '#4f7a45', 1, '#8a5c40'], ['heather', 11, '#7c8450', 3, '#8e78c6']] },
  stairs: { density: 0.35, decor: [['rock', 20, '#4b4b68', 4], ['lantern', 20, '#2b2b40', 1, '#ffc46b']], peaks: { shape: 'crag', color: '#4a4a6b', size: 84, chance: 0.5 } },
  ash: { density: 0.35, decor: [['rock', 15, '#4a383a', 5], ['dead', 22, '#2e2224', 1]], peaks: { shape: 'crag', color: '#5b454a', size: 44, chance: 0.12 } },
};

export interface BandInput {
  id: BiomeId;
  above?: BiomeId;
  below?: BiomeId;
  width: number;
  height: number;
  night: boolean;
  /** Posición horizontal del camino a cada altura de la franja. */
  pathX: (y: number) => number;
  /** Dibuja el volcán del final en lo alto. */
  finale?: boolean;
}

export function drawMapBand(canvas: HTMLCanvasElement, input: BandInput) {
  const { id, above, below, width, height, night, pathX } = input;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const style = BANDS[id];
  const seed = Object.keys(BANDS).indexOf(id) * 1009 + 17;
  const tone = (c: Lab) => (night ? mix(c, lab('#131d38'), 0.5) : c);
  const color = (hex: string, delta = 0) => css(tone(shift(lab(hex), delta)));
  const groundOf = (biome: BiomeId) => tone(mix(lab(BIOMES[biome].ground.color), lab('#f4efdf'), 0.2));

  const base = groundOf(id);
  const g = ctx.createLinearGradient(0, 0, 0, height);
  const edge = Math.min(0.3, 70 / height);
  g.addColorStop(0, css(above ? mix(base, groundOf(above), 0.5) : base));
  g.addColorStop(edge, css(base));
  g.addColorStop(1 - edge, css(base));
  g.addColorStop(1, css(below ? mix(base, groundOf(below), 0.5) : base));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, width, height);

  // Manchas suaves de terreno.
  for (let i = 0; i < (width * height) / 9000; i += 1) {
    const x = hash(i, seed) * width;
    const y = lerp(40, height - 40, hash(i, seed + 1));
    const r = lerp(26, 80, hash(i, seed + 2));
    ctx.fillStyle = css(shift(base, hash(i, seed + 3) > 0.5 ? 0.035 : -0.035), 0.55);
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.36, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const bank = (y: number) => {
    const side = pathX(height / 2) > width / 2 ? -1 : 1;
    return pathX(y) + side * (62 + 16 * Math.sin(y / 46 + seed)) + side * 14 * noise(y / 60, seed);
  };
  if (style.water) {
    const river = (half: number, fill: string) => {
      ctx.strokeStyle = fill;
      ctx.lineWidth = half * 2;
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let y = -20; y <= height + 20; y += 6) ctx.lineTo(bank(y), y);
      ctx.stroke();
    };
    river(24, css(shift(base, -0.07)));
    river(21, color(style.water));
    ctx.strokeStyle = color(style.water, 0.1);
    ctx.lineWidth = 1.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < height / 15; i += 1) {
      const y = i * 15 + hash(i, seed + 5) * 9;
      const x = bank(y) + (hash(i, seed + 6) - 0.5) * 28;
      ctx.moveTo(x - 4, y);
      ctx.quadraticCurveTo(x, y - 2.5, x + 4, y);
    }
    ctx.stroke();
  }

  const items: { y: number; draw: () => void }[] = [];
  const land = (hex: string): LandPaint => ({
    base: color(hex),
    light: color(hex, 0.1),
    shade: color(hex, -0.08),
    snow: css(tone(lab('#fbfdff'))),
    snowShade: css(tone(lab('#b9cadf'))),
  });
  const paint = (hex: string, accent = hex): Paint => ({
    base: color(hex),
    light: color(hex, 0.09),
    shade: color(hex, -0.08),
    accent: color(accent),
    accentLight: color(accent, 0.08),
    wood: color('#5d4632'),
    woodLight: color('#5d4632', 0.09),
    lamp: '#ffd28a',
    lampAmount: night ? 0.9 : 0,
    side: 1,
  });

  const cell = 34;
  const total = style.decor.reduce((sum, d) => sum + d[3], 0);
  for (let row = 0; row * cell < height; row += 1) {
    for (let col = 0; col * cell < width; col += 1) {
      const n = row * 64 + col;
      const x = (col + 0.15 + hash(n, seed + 20) * 0.7) * cell;
      const y = (row + 0.15 + hash(n, seed + 21) * 0.7) * cell;
      const gap = Math.abs(x - pathX(y));
      const wet = style.water !== undefined && Math.abs(x - bank(y)) < 34;

      if (style.peaks && hash(n, seed + 22) < style.peaks.chance && gap > 66 && !wet) {
        const size = style.peaks.size * lerp(0.62, 1.1, hash(n, seed + 23));
        if (y - size > 6 && y < height - 4) {
          const { shape, snow = 0, color: hex } = style.peaks;
          items.push({
            y,
            draw: () => {
              if (shape === 'mesa') drawMesa(ctx, x, y, size * 0.72, size * 0.62, seed + n, land(hex), 1);
              else drawMountain(ctx, x, y, size, size * (shape === 'crag' ? 0.36 : 0.66), seed + n, land(hex), 1, snow, shape === 'crag' ? 2.4 : 1);
            },
          });
          continue;
        }
      }
      if (hash(n, seed + 24) > style.density || gap < 30 || wet) continue;

      if (style.pools && hash(n, seed + 25) > 0.7) {
        items.push({
          y: y - 12,
          draw: () => {
            ctx.fillStyle = color(style.pools!);
            ctx.beginPath();
            ctx.ellipse(x, y, lerp(12, 24, hash(n, seed + 26)), 5.5, 0, 0, Math.PI * 2);
            ctx.fill();
          },
        });
        continue;
      }

      let pick = hash(n, seed + 27) * total;
      const [kind, size, hex, , accent] = style.decor.find((d) => (pick -= d[3]) <= 0) ?? style.decor[0];
      const h = size * lerp(0.78, 1.18, hash(n, seed + 28));
      if (y - h < 4 || y > height - 3) continue;
      items.push({
        y,
        draw: () => {
          ctx.save();
          ctx.translate(x, y);
          drawFlora(ctx, kind, h, sequence(seed + n), paint(hex, accent));
          ctx.restore();
        },
      });
    }
  }
  if (input.finale) items.push({ y: 176, draw: () => drawVolcano(ctx, width / 2, 176, 128, 77, land('#5a4248'), 1, night ? 1 : 0.8) });
  items.sort((a, b) => a.y - b.y).forEach((item) => item.draw());
}
