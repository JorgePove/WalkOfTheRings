import type { Weather } from '../domain/events';
import { PLACES, ROUTE_KM, STAGES, stageIndexAt, type BiomeId } from '../domain/route';
import { BIOMES, type Biome, type Flora, type Ridge } from './biomes';
import { css, lab, mix, shift, type Lab } from './color';
import { drawFlora, floraHeadroom, floraWidth, type Ctx, type FloraKind, type Paint } from './flora';
import { lightAt, type Light } from './light';
import { clamp, fbm, hash, lerp, noise, sequence, smooth, smoothstep } from './noise';
import { drawMesa, drawMountain, drawVolcano, type LandPaint } from './terrain';
import { drawTraveler } from './traveler';

export interface SceneView {
  km: number;
  date: Date;
  weather: Weather;
  /** Color de la capa, en hexadecimal. */
  cloak: string;
  /** Fuerza el paisaje de una etapa, sin fundirlo con la vecina. */
  stage?: number;
}

interface Layer {
  /** Velocidad respecto al suelo: cuanto menor, más lejos parece. */
  parallax: number;
  base: number;
  haze: number;
  seed: number;
}

interface Sprite {
  image: HTMLCanvasElement;
  scale: number;
  height: number;
  ox: number;
  oy: number;
}

/** Lo que hace falta para pintar una posición concreta de la ruta. */
interface Setting {
  index: number;
  biome: Biome;
  id: BiomeId;
  sky: { tint: Lab; amount: number; clouds: number };
  mist: number;
  light: Light;
  hazeColor: Lab;
  ground: Lab;
  path: Lab;
  grass: Lab;
  /** Oscurecimiento al entrar o salir de la montaña. */
  dim: number;
}

const BLEND_KM = 3;
const CAVE_FADE_KM = 1.2;
const STONE_EVERY_KM = 5;
const FONT = '"Alegreya Sans", system-ui, sans-serif';

const CAVE_LIGHT = {
  zenith: lab('#070a14'),
  mid: lab('#10172a'),
  low: lab('#1b2540'),
  horizon: lab('#2c3a5c'),
  ambient: lab('#141b2e'),
  ambientAmount: 0.18,
  glow: lab('#8fb0d8'),
  dark: 1,
};

function canvas(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const element = document.createElement('canvas');
  return [element, element.getContext('2d')!];
}

function polyline(ctx: Ctx, from: number, to: number, step: number, y: (x: number) => number) {
  ctx.lineTo(from, y(from));
  for (let x = from + step; x < to; x += step) ctx.lineTo(x, y(x));
  ctx.lineTo(to, y(to));
}

export class Scene {
  private w = 1;
  private h = 1;
  private dpr = 1;
  /** Alto visible: lo que no tapa la interfaz. */
  private s = 1;
  /** Unidad de escena: escala los dibujos con el tamaño de la pantalla. */
  private u = 1;

  private readonly out: CanvasRenderingContext2D;
  private readonly sky = canvas();
  private readonly land = canvas();
  private readonly front = canvas();
  private readonly overlay = canvas();
  private readonly sprites = new Map<string, Sprite>();
  private clouds: { key: string; images: HTMLCanvasElement[] } = { key: '', images: [] };

  private view: SceneView = { km: 0, date: new Date(), weather: 'clear', cloak: '#5d7a3a' };
  private setting!: Setting;
  private km = 0;
  private look = 0;
  private lookTarget = 0;
  private dragging = false;
  private walk: { from: number; to: number; start: number; duration: number } | null = null;
  private phase = 0;
  private stride = 0;
  private dirty = true;
  private last = 0;
  private raf = 0;

  /** Avisa de si el cielo es claro u oscuro, para que el texto de encima se lea. */
  onTone?: (tone: 'light' | 'dark') => void;
  private tone: 'light' | 'dark' | null = null;
  /** Avisa cuando termina de recorrer el último tramo. */
  onArrive?: () => void;
  /** Sin animación continua: solo se repinta cuando algo cambia. */
  still = false;

  constructor(target: HTMLCanvasElement) {
    this.out = target.getContext('2d')!;
  }

  resize(width: number, height: number, inset: number, dpr = Math.min(2, window.devicePixelRatio || 1)) {
    if (width === this.w && height === this.h && dpr === this.dpr && height - inset === this.s) return;
    this.w = Math.max(1, width);
    this.h = Math.max(1, height);
    this.dpr = dpr;
    this.s = Math.max(120, height - inset);
    this.u = clamp(this.s / 540, 0.42, 1.35);
    for (const c of [this.out.canvas, this.sky[0], this.land[0], this.front[0], this.overlay[0]]) {
      c.width = Math.round(this.w * dpr);
      c.height = Math.round(this.h * dpr);
    }
    this.sprites.clear();
    this.clouds.key = '';
    this.paintOverlay();
    this.dirty = true;
    // Cambiar de tamaño borra el lienzo: se repinta ya, sin dejar un fotograma en blanco.
    if (this.last) this.render(performance.now());
  }

  set(view: SceneView) {
    const minute = (d: Date) => Math.floor(d.getTime() / 120_000);
    const changed = minute(view.date) !== minute(this.view.date) || view.weather !== this.view.weather;
    if (changed) {
      this.sprites.clear();
      this.dirty = true;
    }
    this.view = view;
    if (!this.walk && Math.abs(view.km - this.km) > 0.0001) this.jump(view.km);
  }

  jump(km: number) {
    this.walk = null;
    this.km = km;
    this.dirty = true;
  }

  /** Por dónde va el caminante ahora mismo, también a mitad de un paseo. */
  get position() {
    return this.km;
  }

  /** Recorre el último tramo andando hasta la nueva posición. */
  walkTo(km: number, from: number) {
    const start = Math.max(from, km - 7);
    if (km - start < 0.02) return this.jump(km);
    this.view = { ...this.view, km };
    this.km = start;
    this.walk = { from: start, to: km, start: 0, duration: lerp(1400, 5200, clamp((km - start) / 7)) };
    this.dirty = true;
  }

  dragBy(dx: number) {
    this.dragging = true;
    const kmPx = this.kmPx;
    const min = -Math.min(5, this.km + 1) * kmPx;
    const max = Math.min(5, ROUTE_KM - this.km + 1) * kmPx;
    this.look = this.lookTarget = clamp(this.look - dx, min, max);
    this.dirty = true;
  }

  release() {
    this.dragging = false;
    this.lookTarget = 0;
  }

  start() {
    cancelAnimationFrame(this.raf);
    const tick = (now: number) => {
      this.raf = requestAnimationFrame(tick);
      const moving = this.walk || this.dragging || Math.abs(this.look - this.lookTarget) > 0.5;
      if (!moving && (this.still ? !this.dirty : now - this.last < 31)) return;
      this.render(now);
    };
    this.raf = requestAnimationFrame(tick);
  }

  stop() {
    cancelAnimationFrame(this.raf);
  }

  private get kmPx() {
    return 88 * this.u;
  }

  private get anchor() {
    return this.w * (this.w < 900 ? 0.34 : 0.4);
  }

  /** Desplazamiento de la cámara, en píxeles de suelo. */
  private get camera() {
    return this.km * this.kmPx + this.look - this.anchor;
  }

  render(now: number) {
    const dt = Math.min(64, now - this.last || 16);
    this.last = now;
    this.advance(now, dt);
    if (this.dirty) this.paintStatic();

    const { out, dpr } = this;
    const time = now / 1000;
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.drawImage(this.sky[0], 0, 0);
    out.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.paintClouds(out, time);
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.drawImage(this.land[0], 0, 0);
    out.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.setting.biome.water) this.paintShimmer(out, time);
    this.paintBirds(out, time);
    this.paintTraveler(out, time);
    this.paintParticles(out, time);
    this.paintWeather(out, time);
    out.setTransform(1, 0, 0, 1, 0, 0);
    out.drawImage(this.front[0], 0, 0);
    out.drawImage(this.overlay[0], 0, 0);
    out.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.setting.dim > 0) {
      out.fillStyle = `rgba(4,6,12,${this.setting.dim})`;
      out.fillRect(0, 0, this.w, this.h);
    }
  }

  private advance(now: number, dt: number) {
    if (this.walk) {
      this.walk.start ||= now;
      const t = clamp((now - this.walk.start) / this.walk.duration);
      const before = this.km;
      this.km = lerp(this.walk.from, this.walk.to, smooth(t));
      this.phase += ((this.km - before) * this.kmPx) / (11 * this.u);
      this.dirty = true;
      if (t >= 1) {
        this.walk = null;
        this.onArrive?.();
      }
    }
    this.stride += ((this.walk ? 1 : 0) - this.stride) * Math.min(1, dt / 140);
    if (!this.dragging && Math.abs(this.look - this.lookTarget) > 0.3) {
      this.look += (this.lookTarget - this.look) * Math.min(1, dt / 260);
      if (Math.abs(this.look) < 0.4) this.look = 0;
      this.dirty = true;
    }
  }

  // ---------------------------------------------------------------- Ambiente

  private settle(): Setting {
    const { km, view } = this;
    const forced = view.stage !== undefined;
    const index = view.stage ?? stageIndexAt(km);
    const stage = STAGES[index];
    const hour = view.date.getHours() + view.date.getMinutes() / 60;

    // Cerca de un límite, los colores de las dos etapas se funden.
    const nearStart = !forced && index > 0 && km - stage.from < BLEND_KM;
    const nearEnd = !forced && index < STAGES.length - 1 && stage.to - km < BLEND_KM;
    const other = nearStart ? STAGES[index - 1] : nearEnd ? STAGES[index + 1] : null;
    const distance = nearStart ? km - stage.from : stage.to - km;
    const biome = BIOMES[stage.id];
    const crossing = other !== null && (stage.id === 'cave' || other.id === 'cave');
    const share = other && !crossing ? 0.5 * (1 - smooth(clamp(distance / BLEND_KM))) : 0;
    const neighbour = other ? BIOMES[other.id] : biome;
    const blend = (a: string, b: string) => mix(lab(a), lab(b), share);

    const light: Light = biome.indoor ? { ...lightAt(hour, view.date), ...CAVE_LIGHT } : lightAt(hour, view.date);
    const wet = view.weather === 'rain' ? 0.45 : view.weather === 'snow' ? 0.35 : view.weather === 'mist' ? 0.25 : 0;
    const tint = mix(blend(biome.sky.tint, neighbour.sky.tint), lab('#aab4bd'), wet * 0.7);
    const amount = Math.min(0.85, lerp(biome.sky.amount, neighbour.sky.amount, share) + wet);
    const shadedTint = mix(tint, light.ambient, light.ambientAmount * 1.18);
    const mist = lerp(biome.mist, neighbour.mist, share) + share * 0.9 + (view.weather === 'mist' ? 0.7 : wet * 0.4);

    return {
      index,
      biome,
      id: stage.id,
      sky: { tint: shadedTint, amount, clouds: Math.min(1.4, lerp(biome.sky.clouds, neighbour.sky.clouds, share) + wet) },
      mist,
      light,
      hazeColor: mix(light.horizon, shadedTint, Math.min(0.8, amount * 0.9 + 0.08)),
      ground: blend(biome.ground.color, neighbour.ground.color),
      path: blend(biome.ground.path, neighbour.ground.path),
      grass: blend(biome.ground.grass, neighbour.ground.grass),
      dim: crossing ? 0.72 * (1 - clamp(distance / CAVE_FADE_KM)) : 0,
    };
  }

  /** Aplica la luz de la hora y la bruma de la distancia a un color de día. */
  private grade(color: Lab, haze: number): Lab {
    const { light, hazeColor, mist } = this.setting;
    const lit = mix(color, light.ambient, light.ambientAmount);
    return mix(lit, hazeColor, Math.min(0.92, haze * (0.82 + mist * 0.3)));
  }

  private highlight(color: Lab, amount = 0.075): Lab {
    const { light } = this.setting;
    const strength = lerp(1, 0.55, light.dark);
    return mix(shift(color, amount * strength), light.glow, 0.2 * strength);
  }

  private landPaint(hex: string, haze: number): LandPaint {
    const color = lab(hex);
    return {
      base: css(this.grade(color, haze)),
      light: css(this.grade(this.highlight(color), haze)),
      shade: css(this.grade(shift(color, -0.08), haze)),
      snow: css(this.grade(lab('#fbfdff'), haze * 0.7)),
      snowShade: css(this.grade(lab('#b4c6dd'), haze * 0.8)),
    };
  }

  private floraPaint(flora: Flora, haze: number): Paint {
    const { light } = this.setting;
    const base = lab(flora.color);
    const accent = lab(flora.accent ?? flora.color);
    const wood = lab('#5d4632');
    return {
      base: css(this.grade(base, haze)),
      light: css(this.grade(this.highlight(base, 0.1), haze)),
      shade: css(this.grade(shift(base, -0.09), haze)),
      accent: css(this.grade(accent, haze)),
      accentLight: css(this.grade(this.highlight(accent, 0.08), haze)),
      wood: css(this.grade(wood, haze)),
      woodLight: css(this.grade(this.highlight(wood, 0.1), haze)),
      lamp: '#ffd28a',
      lampAmount: smoothstep(0.3, 0.75, light.dark),
      side: light.body.kind === 'moon' && this.setting.biome.indoor ? -1 : light.side,
    };
  }

  // ---------------------------------------------------------- Capas estáticas

  private paintStatic() {
    this.dirty = false;
    this.setting = this.settle();
    const { sky, land, front, dpr, w, h, setting } = this;
    for (const [, ctx] of [sky, land, front]) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = 1;
    }
    this.paintSky(sky[1]);
    if (setting.biome.indoor) this.paintCave(land[1]);
    else this.paintLand(land[1]);
    this.paintGround(land[1]);
    this.paintFront(front[1]);

    const top = mix(mix(setting.light.zenith, setting.light.mid, 0.4), setting.sky.tint, setting.sky.amount);
    const tone = top[0] > 0.66 ? 'light' : 'dark';
    if (tone !== this.tone) {
      this.tone = tone;
      this.onTone?.(tone);
    }
  }

  private paintSky(ctx: Ctx) {
    const { w, s, u, setting } = this;
    const { light, sky } = setting;
    const bottom = s * 0.72;
    const tinted = (c: Lab, k = 1) => css(mix(c, sky.tint, clamp(sky.amount * k)));
    const g = ctx.createLinearGradient(0, 0, 0, bottom);
    g.addColorStop(0, tinted(light.zenith, 0.8));
    g.addColorStop(0.42, tinted(light.mid));
    g.addColorStop(0.76, tinted(light.low));
    g.addColorStop(1, css(setting.hazeColor));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, this.h);
    if (setting.biome.indoor) return;

    const clear = clamp(1 - sky.amount * 1.25);
    const stars = smoothstep(0.5, 1, light.dark) * clear;
    if (stars > 0.02) {
      const count = Math.round((w * s) / 2600);
      for (let i = 0; i < count; i += 1) {
        const y = hash(i, 11) ** 1.35 * bottom * 0.86;
        const size = lerp(0.35, 1.25, hash(i, 12) ** 3) * Math.max(0.8, u);
        ctx.globalAlpha = stars * lerp(0.25, 0.95, hash(i, 13)) * (1 - y / bottom);
        ctx.fillStyle = hash(i, 14) > 0.75 ? '#ffe6c4' : '#e8efff';
        ctx.beginPath();
        ctx.arc(hash(i, 10) * w, y, size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    const x = light.body.x * w;
    // Ni en lo más alto llega a la franja del título.
    const y = lerp(bottom * 0.94, bottom * 0.31, light.body.altitude);
    if (light.body.kind === 'sun') this.paintSun(ctx, x, y, clear);
    else this.paintMoon(ctx, x, y, clear);
  }

  private paintSun(ctx: Ctx, x: number, y: number, clear: number) {
    const { u, w } = this;
    const { light } = this.setting;
    const reach = Math.max(w * 0.55, 260 * u);
    const g = ctx.createRadialGradient(x, y, 0, x, y, reach);
    const low = 1 - light.body.altitude;
    g.addColorStop(0, css(light.glow, 0.85 * lerp(0.4, 1, clear)));
    g.addColorStop(0.12, css(light.glow, 0.42 * lerp(0.35, 1, clear)));
    g.addColorStop(0.45, css(light.glow, 0.13 + low * 0.1));
    g.addColorStop(1, css(light.glow, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - reach, y - reach, reach * 2, reach * 2);
    ctx.globalAlpha = lerp(0.35, 1, clear);
    ctx.fillStyle = css(mix(light.glow, lab('#fffdf4'), 0.72 - low * 0.35));
    ctx.beginPath();
    ctx.arc(x, y, lerp(17, 25, low) * u, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  private paintMoon(ctx: Ctx, x: number, y: number, clear: number) {
    const { u } = this;
    const { light } = this.setting;
    const phase = light.moonPhase;
    const lit = (1 - Math.cos(phase * 2 * Math.PI)) / 2;
    const r = 17 * u;
    const g = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 8);
    g.addColorStop(0, css(light.glow, 0.34 * lit * clear + 0.05));
    g.addColorStop(1, css(light.glow, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r * 8, y - r * 8, r * 16, r * 16);
    ctx.globalAlpha = lerp(0.3, 1, clear);
    ctx.fillStyle = 'rgba(190,205,240,0.16)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    // Zona iluminada: media circunferencia más la elipse del terminador.
    const waxing = phase < 0.5;
    const bulge = Math.cos(phase * 2 * Math.PI) * r;
    ctx.fillStyle = '#f4f1df';
    ctx.beginPath();
    ctx.arc(x, y, r, -Math.PI / 2, Math.PI / 2, !waxing);
    ctx.ellipse(x, y, Math.abs(bulge), r, 0, Math.PI / 2, -Math.PI / 2, waxing ? bulge > 0 : bulge < 0);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  private layer(name: 'far' | 'mid' | 'near'): Layer {
    const { s, setting } = this;
    const water = setting.biome.water && setting.biome.water.kind !== 'pools';
    const seed = setting.index * 101;
    if (name === 'far') return { parallax: 0.035, base: s * (water ? 0.6 : 0.665), haze: 0.47, seed: seed + 1 };
    if (name === 'mid') return { parallax: 0.11, base: s * (water ? 0.635 : 0.715), haze: 0.27, seed: seed + 2 };
    return { parallax: 0.32, base: s * (water ? 0.66 : 0.77), haze: 0.13, seed: seed + 3 };
  }

  private paintLand(ctx: Ctx) {
    const { setting, s } = this;
    const { biome } = setting;
    for (const name of ['far', 'mid', 'near'] as const) {
      const layer = this.layer(name);
      if (name === 'far' && biome.lava) this.paintVolcano(ctx, layer);
      this.paintRidge(ctx, biome[name], layer, name);
      this.paintMist(ctx, layer.base, name === 'near' ? 0.42 : 0.7);
    }
    if (biome.water && biome.water.kind !== 'pools') this.paintWater(ctx, this.layer('near').base - s * 0.012);
  }

  private paintMist(ctx: Ctx, base: number, strength: number) {
    const { w, s, setting } = this;
    const alpha = clamp(setting.mist * strength * 0.62, 0, 0.88);
    const top = base - s * 0.15;
    const g = ctx.createLinearGradient(0, top, 0, base + s * 0.04);
    g.addColorStop(0, css(setting.hazeColor, 0));
    g.addColorStop(1, css(setting.hazeColor, alpha));
    ctx.fillStyle = g;
    ctx.fillRect(0, top, w, this.h - top);
  }

  private paintVolcano(ctx: Ctx, layer: Layer) {
    const { w, s, km, look } = this;
    const stage = STAGES[STAGES.length - 1];
    const remaining = clamp((ROUTE_KM - km) / (stage.to - stage.from));
    const height = s * lerp(0.52, 0.17, remaining ** 0.8);
    const x = w * lerp(0.68, 0.8, remaining) - look * 0.03;
    const paint = this.landPaint('#5a4248', layer.haze * lerp(0.35, 1.15, remaining));
    drawVolcano(ctx, x, layer.base + s * 0.02, height, 77, paint, this.setting.light.side, lerp(0.72, 1, this.setting.light.dark));
  }

  private hill(ridge: Ridge, layer: Layer, x: number): number {
    const { s, u } = this;
    const [min, max] = ridge.shape === 'hills' ? ridge.height : [ridge.height[0] * 0.16, ridge.height[0] * 0.5];
    return layer.base - s * lerp(min, max, smoothstep(0.22, 0.78, fbm(x / (ridge.spacing * u), layer.seed)));
  }

  private paintRidge(ctx: Ctx, ridge: Ridge, layer: Layer, name: 'far' | 'mid' | 'near') {
    const { w, s, u, setting } = this;
    const origin = this.camera * layer.parallax;
    const paint = this.landPaint(ridge.color, layer.haze);
    const { side } = setting.light;

    if (ridge.shape !== 'hills') {
      const step = ridge.spacing * u;
      const margin = step * 2.2;
      const shapes: { x: number; height: number; seed: number }[] = [];
      for (let i = Math.floor((origin - margin) / step); i <= (origin + w + margin) / step; i += 1) {
        const seed = layer.seed * 1000 + i;
        const height = s * lerp(ridge.height[0], ridge.height[1], hash(1, seed) ** 1.25);
        shapes.push({ x: (i + 0.5 + (hash(2, seed) - 0.5) * 0.7) * step - origin, height, seed });
      }
      shapes.sort((a, b) => b.height - a.height);
      const base = layer.base + s * 0.03;
      for (const { x, height, seed } of shapes) {
        if (ridge.shape === 'mountains') drawMountain(ctx, x, base, height, height * lerp(0.82, 1.2, hash(3, seed)), seed, paint, side, ridge.snow ?? 0);
        else if (ridge.shape === 'mesas') drawMesa(ctx, x, base, height, step * lerp(0.6, 1.05, hash(3, seed)), seed, paint, side);
        else drawMountain(ctx, x, base, height, step * lerp(0.42, 0.78, hash(3, seed)), seed, paint, side, 0, 2.6);
      }
    }

    const y = (sx: number) => this.hill(ridge, layer, sx + origin);
    const g = ctx.createLinearGradient(0, layer.base - s * ridge.height[1], 0, layer.base + s * 0.05);
    g.addColorStop(0, paint.light);
    g.addColorStop(0.75, paint.base);
    ctx.fillStyle = ridge.shape === 'hills' ? g : paint.base;
    ctx.beginPath();
    ctx.moveTo(0, this.h);
    polyline(ctx, 0, w, 5, y);
    ctx.lineTo(w, this.h);
    ctx.fill();

    if (setting.biome.fields && name !== 'far') this.paintFields(ctx, ridge, layer, origin);
    const flora = name === 'far' ? undefined : setting.biome.flora[name];
    if (flora) {
      const depth = s * (name === 'near' ? 0.055 : 0.035);
      this.plant(ctx, flora, origin, layer.seed * 7, layer.haze, (x, i) => this.hill(ridge, layer, x) + hash(i, layer.seed + 5) * depth + u);
    }
  }

  /** Parcelas de cultivo sobre las colinas. */
  private paintFields(ctx: Ctx, ridge: Ridge, layer: Layer, origin: number) {
    const { w, s, u } = this;
    const colors = ['#a9c26a', '#d9c777', '#86b160', '#c3b25d', '#95b872'];
    const step = 104 * u;
    for (let i = Math.floor(origin / step) - 1; i <= (origin + w) / step + 1; i += 1) {
      if (hash(i, layer.seed + 21) > 0.62) continue;
      const x = (i + hash(i, layer.seed + 22) * 0.4) * step;
      const width = step * lerp(0.6, 1.15, hash(i, layer.seed + 23));
      const drop = s * lerp(0.018, 0.05, hash(i, layer.seed + 24));
      const height = s * lerp(0.022, 0.048, hash(i, layer.seed + 25));
      const skew = width * lerp(-0.18, 0.18, hash(i, layer.seed + 26));
      const top = (t: number) => this.hill(ridge, layer, x + width * t) + drop;
      const color = lab(colors[Math.floor(hash(i, layer.seed + 27) * colors.length)]);
      ctx.fillStyle = css(this.grade(color, layer.haze), 0.62);
      ctx.beginPath();
      ctx.moveTo(x - origin, top(0));
      for (let k = 1; k <= 6; k += 1) ctx.lineTo(x + width * (k / 6) - origin, top(k / 6));
      for (let k = 6; k >= 0; k -= 1) ctx.lineTo(x + width * (k / 6) + skew - origin, top(k / 6) + height);
      ctx.fill();
      ctx.strokeStyle = css(this.grade(shift(color, -0.08), layer.haze), 0.5);
      ctx.lineWidth = 0.8 * u;
      ctx.beginPath();
      for (let k = 1; k < 5; k += 1) {
        const t = k / 5;
        ctx.moveTo(x + width * t - origin, top(t));
        ctx.lineTo(x + width * t + skew - origin, top(t) + height);
      }
      ctx.stroke();
    }
  }

  private waterTop = 0;

  private paintWater(ctx: Ctx, top: number) {
    const { w, s, setting } = this;
    const water = setting.biome.water!;
    this.waterTop = top;
    const color = this.grade(lab(water.color), 0.06);
    const sky = mix(setting.light.low, setting.sky.tint, setting.sky.amount);
    const bottom = s * 0.86;
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    g.addColorStop(0, css(mix(color, sky, 0.62)));
    g.addColorStop(0.4, css(mix(color, sky, 0.34)));
    g.addColorStop(1, css(shift(color, -0.05)));
    ctx.fillStyle = g;
    ctx.fillRect(0, top, w, bottom - top);

    // Reflejo de la orilla de enfrente.
    const near = this.layer('near');
    const origin = this.camera * near.parallax;
    const ridge = setting.biome.near;
    ctx.fillStyle = css(this.grade(shift(lab(ridge.color), -0.06), near.haze), 0.4);
    ctx.beginPath();
    ctx.moveTo(0, top);
    for (let x = 0; x <= w; x += 6) {
      const ripple = (noise(x / 9, 5) - 0.5) * s * 0.012;
      ctx.lineTo(x, top + (near.base - this.hill(ridge, near, x + origin)) * 0.8 + ripple);
    }
    ctx.lineTo(w, top);
    ctx.fill();
    ctx.fillStyle = css(mix(color, lab('#ffffff'), 0.5), 0.5);
    ctx.fillRect(0, top, w, Math.max(1, s * 0.0022));
  }

  private groundY(x: number): number {
    const { s, u } = this;
    const v = x / u;
    return s * 0.8 + u * (7 * Math.sin(v / 310) + 4.5 * Math.sin(v / 127 + 1.3) + 5 * (noise(v / 70, 3) - 0.5));
  }

  private paintGround(ctx: Ctx) {
    const { w, h, s, setting, camera } = this;
    const { biome } = setting;
    const y = (sx: number) => this.groundY(sx + camera);
    const ground = this.grade(setting.ground, 0.02);

    // Todo lo que va detrás del camino.
    const g = ctx.createLinearGradient(0, s * 0.78, 0, s * 1.02);
    g.addColorStop(0, css(this.grade(this.highlight(setting.ground, 0.05), 0.03)));
    g.addColorStop(0.35, css(ground));
    g.addColorStop(1, css(shift(ground, -0.1)));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, h);
    polyline(ctx, 0, w, 6, y);
    ctx.lineTo(w, h);
    ctx.fill();

    if (biome.water?.kind === 'pools') this.paintPools(ctx);
    this.paintTufts(ctx, 0);
    this.paintGroundFlora(ctx);
    this.paintMilestones(ctx);
    this.paintPath(ctx);
    if (biome.lava) this.paintCracks(ctx);
    this.paintTufts(ctx, 1);
  }

  private paintPath(ctx: Ctx) {
    const { w, u, camera, setting } = this;
    const upper = (sx: number) => this.groundY(sx + camera) + u * (7 + 3 * noise((sx + camera) / (34 * u), 8));
    const lower = (sx: number) => this.groundY(sx + camera) + u * (29 + 6 * noise((sx + camera) / (46 * u), 9));
    const color = this.grade(setting.path, 0);
    const mid = this.groundY(camera + w / 2);
    const g = ctx.createLinearGradient(0, mid, 0, mid + 34 * u);
    g.addColorStop(0, css(this.grade(this.highlight(setting.path, 0.03), 0.02)));
    g.addColorStop(1, css(shift(color, -0.055)));

    ctx.fillStyle = css(shift(this.grade(setting.ground, 0), -0.09), 0.55);
    ctx.beginPath();
    polyline(ctx, 0, w, 5, (x) => lower(x) - u);
    for (let x = w; x >= 0; x -= 5) ctx.lineTo(x, lower(x) + 4.5 * u);
    ctx.fill();

    ctx.fillStyle = g;
    ctx.beginPath();
    polyline(ctx, 0, w, 5, upper);
    for (let x = w; x >= -5; x -= 5) ctx.lineTo(x, lower(x));
    ctx.fill();

    // Losas o piedras sueltas.
    const paving = setting.biome.ground.paving;
    const step = (paving ? 27 : 19) * u;
    for (let i = Math.floor(camera / step) - 1; i <= (camera + w) / step + 1; i += 1) {
      const rows = paving ? 2 : 1;
      for (let r = 0; r < rows; r += 1) {
        const id = i * 3 + r;
        const x = (i + (paving ? r * 0.5 : hash(id, 61))) * step - camera;
        const top = upper(x);
        const depth = lower(x) - top;
        if (paving) {
          if (hash(id, 62) > 0.86) continue;
          const rowY = top + depth * (0.12 + r * 0.44);
          const slab = step * lerp(0.76, 0.92, hash(id, 63));
          ctx.fillStyle = css(shift(color, hash(id, 64) > 0.5 ? 0.035 : -0.045), 0.85);
          ctx.beginPath();
          ctx.roundRect(x, rowY, slab, depth * 0.36, 3 * u);
          ctx.fill();
        } else {
          const size = u * lerp(0.9, 2.6, hash(id, 65) ** 2);
          ctx.fillStyle = css(shift(color, hash(id, 66) > 0.45 ? -0.085 : 0.05), 0.8);
          ctx.beginPath();
          ctx.ellipse(x, top + depth * lerp(0.12, 0.9, hash(id, 67)), size * 1.5, size, 0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  /** Hierba y flores: `row` 0 por detrás del camino, 1 por delante. */
  private paintTufts(ctx: Ctx, row: 0 | 1) {
    const { w, s, u, camera, setting } = this;
    const { biome } = setting;
    if (biome.indoor) return;
    const grass = [this.grade(shift(setting.grass, -0.03), 0), this.grade(setting.grass, 0), this.grade(this.highlight(setting.grass, 0.06), 0)].map((c) => css(c));
    const flowers = (biome.ground.flowers ?? []).map((c) => css(this.grade(lab(c), 0)));
    const sparse = setting.id === 'ash' || setting.id === 'crags' || setting.id === 'stairs' || setting.id === 'snow';
    const step = (sparse ? 34 : 10) * u;
    for (let i = Math.floor(camera / step) - 2; i <= (camera + w) / step + 2; i += 1) {
      const id = i * 2 + row;
      const x = (i + hash(id, 71)) * step;
      const spread = row ? lerp(36, 92, hash(id, 72) ** 1.3) : lerp(-1, 7, hash(id, 72));
      const y = this.groundY(x) + spread * u;
      if (y > s + 20 * u) continue;
      const size = u * lerp(5, row ? 15 : 10, hash(id, 73));
      ctx.strokeStyle = grass[Math.floor(hash(id, 74) * 3)];
      ctx.lineWidth = 1.5 * u;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let b = -1; b <= 1; b += 1) {
        ctx.moveTo(x - camera + b * 1.6 * u, y);
        ctx.quadraticCurveTo(x - camera + b * 2.2 * u, y - size * 0.6, x - camera + b * size * 0.42 + (hash(id, 75 + b) - 0.5) * size * 0.4, y - size * (b ? 0.8 : 1));
      }
      ctx.stroke();
      if (flowers.length && hash(id, 78) > 0.66) {
        ctx.fillStyle = flowers[Math.floor(hash(id, 79) * flowers.length)];
        ctx.beginPath();
        ctx.arc(x - camera, y - size * 1.05, u * lerp(1.3, 2.7, hash(id, 80)), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private paintPools(ctx: Ctx) {
    const { w, u, camera, setting } = this;
    const water = this.grade(lab(setting.biome.water!.color), 0.05);
    const sky = mix(setting.light.low, setting.sky.tint, setting.sky.amount);
    const step = 150 * u;
    for (let i = Math.floor(camera / step) - 1; i <= (camera + w) / step + 1; i += 1) {
      for (const row of [0, 1]) {
        const id = i * 2 + row;
        if (hash(id, 41) > 0.82) continue;
        const x = (i + hash(id, 42)) * step;
        const y = this.groundY(x) + u * (row ? lerp(52, 78, hash(id, 43)) : lerp(1, 5, hash(id, 43)));
        const rx = u * lerp(38, 88, hash(id, 44)) * (row ? 1.25 : 0.9);
        const ry = u * (row ? lerp(7, 13, hash(id, 45)) : lerp(2.5, 4.5, hash(id, 45)));
        ctx.fillStyle = css(shift(this.grade(setting.ground, 0), -0.1), 0.7);
        ctx.beginPath();
        ctx.ellipse(x - camera, y - ry * 0.12, rx * 1.05, ry * 1.18, 0, 0, Math.PI * 2);
        ctx.fill();
        const g = ctx.createLinearGradient(0, y - ry, 0, y + ry);
        g.addColorStop(0, css(mix(water, sky, 0.35)));
        g.addColorStop(1, css(mix(water, sky, 0.75)));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x - camera, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  private paintCracks(ctx: Ctx) {
    const { w, u, camera, setting } = this;
    const step = 120 * u;
    const heat = lerp(0.55, 1, setting.light.dark);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = Math.floor(camera / step) - 1; i <= (camera + w) / step + 1; i += 1) {
      if (hash(i, 51) > 0.7) continue;
      const x = (i + hash(i, 52)) * step;
      const y = this.groundY(x) + u * lerp(46, 84, hash(i, 53));
      ctx.beginPath();
      ctx.moveTo(x - camera, y);
      for (let k = 1; k <= 6; k += 1) ctx.lineTo(x - camera + k * 9 * u, y + (hash(i * 7 + k, 54) - 0.5) * 11 * u);
      ctx.strokeStyle = `rgba(255,96,40,${0.24 * heat})`;
      ctx.lineWidth = 9 * u;
      ctx.stroke();
      ctx.strokeStyle = `rgba(255,190,96,${0.9 * heat})`;
      ctx.lineWidth = 1.8 * u;
      ctx.stroke();
    }
  }

  private paintGroundFlora(ctx: Ctx) {
    const { w, u, camera, kmPx } = this;
    const { stage: forced } = this.view;
    const from = forced ?? stageIndexAt(Math.max(0, (camera - 200 * u) / kmPx));
    const to = forced ?? stageIndexAt(Math.max(0, (camera + w + 200 * u) / kmPx));
    for (let i = from; i <= to; i += 1) {
      const stage = STAGES[i];
      const flora = BIOMES[stage.id].flora.ground;
      if (!flora) continue;
      const min = i === from ? -Infinity : stage.from * kmPx;
      const max = i === to ? Infinity : stage.to * kmPx;
      this.plant(ctx, flora, camera, 900 + i * 53, 0.015, (x, id) => this.groundY(x) + u * lerp(1, 6, hash(id, 31)), (x, spec) => {
        if (x < min || x > max) return false;
        // Hueco para que los mojones se vean.
        const nearest = this.stoneX(Math.round(x / kmPx / STONE_EVERY_KM) * STONE_EVERY_KM);
        const clear = (spec.size[1] > 100 ? 34 : 24) * u;
        return Math.abs(x - nearest) > clear && !PLACES.some((p) => Math.abs(this.stoneX(p.km) - x) < clear * 1.5);
      });
    }
  }

  /** El mojón queda junto a quien llega, no detrás; el de salida, a su espalda. */
  private stoneX(km: number) {
    return km * this.kmPx + (km > 0 ? 54 : -50) * this.u;
  }

  private paintMilestones(ctx: Ctx) {
    const { w, u, camera, kmPx } = this;
    const first = Math.max(0, Math.floor(camera / kmPx) - 1);
    const last = (camera + w) / kmPx + 1;
    const stone = (km: number, height: number, label: string, strong: boolean) => {
      const x = this.stoneX(km);
      const half = height * 0.36;
      const y = this.groundY(x) + 6 * u;
      const color = lab(strong ? '#d8d3c4' : '#b3b2ab');
      ctx.save();
      ctx.translate(x - camera, y);
      ctx.fillStyle = 'rgba(10,14,24,0.22)';
      ctx.beginPath();
      ctx.ellipse(0, 0, half * 1.35, height * 0.075, 0, 0, Math.PI * 2);
      ctx.fill();
      const slab = (inset: number) => {
        ctx.beginPath();
        ctx.moveTo(-half + inset, 0);
        ctx.lineTo(-half + inset, -height + half);
        ctx.arc(0, -height + half, half - inset, Math.PI, 0);
        ctx.lineTo(half - inset, 0);
        ctx.closePath();
      };
      ctx.fillStyle = css(this.grade(shift(color, -0.1), 0));
      slab(0);
      ctx.fill();
      ctx.translate(this.setting.light.side * height * 0.035, -height * 0.02);
      ctx.fillStyle = css(this.grade(this.highlight(color, 0.03), 0));
      slab(height * 0.035);
      ctx.fill();
      ctx.fillStyle = css(this.grade(lab('#3b3a35'), 0), 0.9);
      ctx.font = `700 ${Math.round(height * (label.length > 3 ? 0.27 : 0.33))}px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, -height * 0.55);
      ctx.restore();
    };
    for (let km = Math.ceil(first / STONE_EVERY_KM) * STONE_EVERY_KM; km <= Math.min(last, ROUTE_KM); km += STONE_EVERY_KM) {
      if (PLACES.some((p) => Math.abs(p.km - km) < 1)) continue;
      stone(km, 27 * u, String(km), false);
    }
    for (const p of PLACES) {
      if (p.km < first || p.km > last) continue;
      stone(p.km, (p.kind === 'place' ? 58 : 42) * u, String(p.km), p.kind === 'place');
    }
  }

  private paintFront(ctx: Ctx) {
    const { w, h, s, u, camera, setting } = this;
    const parallax = 1.45;
    const origin = camera * parallax;
    const y = (x: number) => s + u * (4 - 16 * fbm(x / (190 * u), 17));
    const flora = setting.biome.flora.front;
    if (flora) this.plant(ctx, flora, origin, 3000 + setting.index * 41, -0.001, (x) => y(x) + 8 * u);
    ctx.fillStyle = css(shift(this.grade(setting.grass, 0), -0.17));
    ctx.beginPath();
    ctx.moveTo(0, h);
    polyline(ctx, 0, w, 8, (sx) => y(sx + origin));
    ctx.lineTo(w, h);
    ctx.fill();
  }

  /** Coloca plantas y objetos a lo largo de una capa, siempre en los mismos sitios. */
  private plant(
    ctx: Ctx,
    specs: Flora[],
    origin: number,
    seed: number,
    haze: number,
    yAt: (x: number, id: number) => number,
    accept?: (x: number, spec: Flora) => boolean,
  ) {
    const { w, u } = this;
    const items: { x: number; y: number; size: number; spec: Flora; variant: number }[] = [];
    specs.forEach((spec, k) => {
      const step = spec.every * u;
      const margin = spec.size[1] * u * floraWidth(spec.kind);
      const salt = seed + k * 97;
      for (let i = Math.floor((origin - margin) / step); i <= (origin + w + margin) / step; i += 1) {
        if (hash(i, salt) > (spec.chance ?? 1)) continue;
        const x = (i + hash(i, salt + 1) * 0.85) * step;
        if (accept && !accept(x, spec)) continue;
        items.push({ x, y: yAt(x, i * 5 + k), size: lerp(spec.size[0], spec.size[1], hash(i, salt + 2)) * u, spec, variant: Math.floor(hash(i, salt + 3) * 5) });
      }
    });
    items.sort((a, b) => a.y - b.y);
    for (const { x, y, size, spec, variant } of items) {
      const big = spec.size[1] * u > 150;
      const sprite = this.sprite(spec, big ? variant % 3 : variant, haze);
      const k = size / sprite.height;
      const dw = (sprite.image.width / sprite.scale) * k;
      const dh = (sprite.image.height / sprite.scale) * k;
      if (x - origin + dw < 0 || x - origin - dw > w) continue;
      ctx.drawImage(sprite.image, x - origin - sprite.ox * k, y - sprite.oy * k, dw, dh);
    }
  }

  private sprite(spec: Flora, variant: number, haze: number): Sprite {
    const height = Math.max(4, spec.size[1] * this.u);
    const key = `${spec.kind}|${spec.color}|${variant}|${haze}|${Math.round(height)}`;
    const known = this.sprites.get(key);
    if (known) return known;
    if (this.sprites.size > 220) this.sprites.clear();
    const width = height * floraWidth(spec.kind) * 1.12;
    const tall = height * floraHeadroom(spec.kind);
    const foot = height * 0.1 + 2;
    const [image, ctx] = canvas();
    image.width = Math.ceil(width * this.dpr);
    image.height = Math.ceil((tall + foot) * this.dpr);
    ctx.scale(this.dpr, this.dpr);
    ctx.translate(width / 2, tall);
    const paint = this.floraPaint(spec, haze < 0 ? 0 : haze);
    drawFlora(ctx, spec.kind as FloraKind, height, sequence(variant * 131 + spec.kind.length * 17), paint);
    const sprite = { image, scale: this.dpr, height, ox: width / 2, oy: tall };
    this.sprites.set(key, sprite);
    return sprite;
  }

  // ---------------------------------------------------------- Bajo la montaña

  private paintCave(ctx: Ctx) {
    const { w, s, u, camera } = this;
    const depths = [
      { parallax: 0.06, color: '#2a3a5e', every: 104, width: 46, ceiling: 0.2, floor: 0.7 },
      { parallax: 0.16, color: '#1d2946', every: 180, width: 74, ceiling: 0.14, floor: 0.75 },
      { parallax: 0.38, color: '#131c33', every: 330, width: 112, ceiling: 0.08, floor: 0.8 },
    ];
    depths.forEach(({ parallax, color, every, width, ceiling, floor }, d) => {
      const origin = camera * parallax;
      const base = lab(color);
      const fillColor = css(base);
      const edge = css(mix(shift(base, 0.1), lab('#6fc0cf'), 0.3));
      const step = every * u;

      ctx.fillStyle = fillColor;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let x = 0; x <= w + 4; x += 4) {
        const v = (x + origin) / u;
        const spike = Math.max(0, noise(v / 13, 300 + d) - 0.55) * 2.2;
        ctx.lineTo(x, s * (ceiling * lerp(0.4, 1.1, fbm(v / 120, 310 + d)) + spike * 0.1));
      }
      ctx.lineTo(w, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, this.h);
      for (let x = 0; x <= w + 4; x += 4) {
        const v = (x + origin) / u;
        const spike = Math.max(0, noise(v / 16, 320 + d) - 0.62) * 2;
        ctx.lineTo(x, s * (floor - 0.03 * fbm(v / 90, 330 + d) - spike * 0.07));
      }
      ctx.lineTo(w, this.h);
      ctx.fill();

      for (let i = Math.floor(origin / step) - 1; i <= (origin + w) / step + 1; i += 1) {
        const seed = 340 + d;
        if (hash(i, seed) > 0.7) continue;
        const cx = (i + 0.2 + hash(i, seed + 10) * 0.6) * step - origin;
        const half = (width * u * lerp(0.6, 1.15, hash(i, seed + 20))) / 2;
        const waist = lerp(0.34, 0.62, hash(i, seed + 30));
        const side = (dir: number): [number, number][] =>
          Array.from({ length: 33 }, (_, k) => {
            const t = k / 32;
            const flare = waist + (1 - waist) * Math.abs(t * 2 - 1) ** 2.4 * 1.5;
            const bumps = (noise(t * 7 + i * 31, seed + 40 + dir) - 0.5) * 0.34 + (noise(t * 19 + i * 17, seed + 50 + dir) - 0.5) * 0.09;
            return [cx + dir * half * (flare + bumps), s * lerp(ceiling * 0.5, floor + 0.03, t)];
          });
        const left = side(-1);
        const right = side(1);
        ctx.fillStyle = fillColor;
        ctx.beginPath();
        [...left, ...right.reverse()].forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.fill();
        // Canto iluminado, más ancho donde la roca se abomba.
        ctx.fillStyle = edge;
        ctx.globalAlpha = 0.34;
        ctx.beginPath();
        left.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        for (let k = left.length - 1; k >= 0; k -= 1) {
          const [x, y] = left[k];
          ctx.lineTo(x + half * lerp(0.05, 0.34, noise(k / 4 + i * 9, seed + 60)), y);
        }
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Vetas que brillan en la roca.
      for (let i = Math.floor(origin / (90 * u)) - 1; i <= (origin + w) / (90 * u) + 1; i += 1) {
        if (hash(i, 380 + d) > 0.42) continue;
        const x = (i + hash(i, 390 + d)) * 90 * u - origin;
        const y = s * lerp(ceiling + 0.06, floor - 0.05, hash(i, 400 + d));
        const r = u * lerp(12, 34, hash(i, 410 + d)) * (0.6 + d * 0.3);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(126,238,226,0.5)');
        g.addColorStop(0.16, 'rgba(96,200,206,0.2)');
        g.addColorStop(1, 'rgba(80,170,200,0)');
        ctx.fillStyle = g;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      const haze = ctx.createLinearGradient(0, s * 0.3, 0, s * 0.8);
      haze.addColorStop(0, 'rgba(52,74,120,0)');
      haze.addColorStop(1, `rgba(52,74,120,${0.24 - d * 0.06})`);
      ctx.fillStyle = haze;
      ctx.fillRect(0, s * 0.3, w, this.h);
    });
  }

  // ---------------------------------------------------------------- Animación

  private cloudSprites(): HTMLCanvasElement[] {
    const { setting, u, dpr } = this;
    const { light, sky } = setting;
    const key = `${this.view.date.getHours()}:${Math.floor(this.view.date.getMinutes() / 2)}|${setting.id}|${this.view.weather}|${sky.amount.toFixed(2)}`;
    if (this.clouds.key === key) return this.clouds.images;
    const day = 1 - light.dark;
    const top = mix(mix(light.mid, lab('#ffffff'), 0.3 + 0.55 * day), light.glow, 0.24);
    const bright = css(mix(top, sky.tint, sky.amount * 0.8));
    const middle = css(mix(mix(top, light.low, 0.4), sky.tint, sky.amount * 0.9));
    const under = css(mix(mix(light.low, light.mid, 0.55), sky.tint, sky.amount));
    const images = [0, 1, 2, 3].map((v) => {
      const [image, ctx] = canvas();
      const width = lerp(170, 300, hash(v, 501)) * u;
      const height = width * 0.36;
      image.width = Math.ceil(width * dpr);
      image.height = Math.ceil(height * dpr);
      ctx.scale(dpr, dpr);
      const puffs: [number, number, number][] = [];
      for (let i = 0; i < 9; i += 1) {
        const t = (i + 0.5) / 9;
        const swell = Math.sin(Math.PI * t) ** 0.8;
        const r = height * lerp(0.12, 0.36, swell) * lerp(0.75, 1.1, hash(i + v * 20, 502));
        puffs.push([lerp(0.1, 0.9, t) * width, height * 0.8 - r * 0.72, r]);
      }
      const draw = (color: string, dy: number, k: number) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        for (const [x, y, r] of puffs) {
          ctx.moveTo(x + r * k, y + dy);
          ctx.arc(x, y + dy, r * k, 0, Math.PI * 2);
        }
        ctx.fill();
      };
      ctx.beginPath();
      ctx.rect(0, 0, width, height * 0.82);
      ctx.clip();
      draw(under, height * 0.05, 1);
      draw(middle, -height * 0.015, 0.94);
      draw(bright, -height * 0.07, 0.8);
      return image;
    });
    this.clouds = { key, images };
    return images;
  }

  private paintClouds(ctx: Ctx, time: number) {
    const { w, s, u, dpr, setting } = this;
    if (setting.biome.indoor) return;
    if (setting.biome.lava) this.paintSmoke(ctx, time);
    const images = this.cloudSprites();
    const count = Math.round(setting.sky.clouds * Math.max(4, w / 150));
    const span = w + 420 * u;
    for (let i = 0; i < count; i += 1) {
      const image = images[i % images.length];
      const depth = hash(i, 511);
      const k = lerp(0.42, 1, depth);
      const speed = lerp(2, 6.5, depth) * u;
      const x = ((((hash(i, 512) * span - time * speed - this.camera * 0.012) % span) + span) % span) - 210 * u;
      const y = s * lerp(0.4, 0.07, depth) + (hash(i, 513) - 0.5) * s * 0.09;
      ctx.globalAlpha = lerp(0.55, 0.92, depth) * lerp(1, 0.6, setting.light.dark);
      ctx.drawImage(image, x, y, (image.width / dpr) * k, (image.height / dpr) * k);
    }
    ctx.globalAlpha = 1;
  }

  private paintSmoke(ctx: Ctx, time: number) {
    const { w, s, km, look } = this;
    const stage = STAGES[STAGES.length - 1];
    const remaining = clamp((ROUTE_KM - km) / (stage.to - stage.from));
    const height = s * lerp(0.52, 0.17, remaining ** 0.8);
    const x = w * lerp(0.68, 0.8, remaining) - look * 0.03;
    const top = this.layer('far').base + s * 0.02 - height;
    const color = this.grade(lab('#4c3a40'), 0.12);
    for (let i = 0; i < 16; i += 1) {
      const t = (time * 0.028 + i / 16) % 1;
      const r = height * lerp(0.07, 0.42, t);
      const px = x - height * 1.5 * t ** 1.4 + Math.sin(time * 0.3 + i) * height * 0.02;
      const py = top - height * 0.78 * t ** 0.75;
      const g = ctx.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, css(mix(color, lab('#ff8a4a'), 0.42 * (1 - t) ** 3), 0.55 * Math.sin(Math.PI * Math.min(1, t * 1.15 + 0.06))));
      g.addColorStop(1, css(color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(px - r, py - r, r * 2, r * 2);
    }
  }

  private paintShimmer(ctx: Ctx, time: number) {
    const { w, s, u, camera, setting } = this;
    const water = setting.biome.water!;
    if (water.kind === 'pools') return;
    const top = this.waterTop;
    const depth = s * 0.795 - top;
    const rapids = water.kind === 'rapids';
    ctx.fillStyle = css(mix(setting.light.glow, lab('#ffffff'), 0.5));
    const count = Math.round((w / 11) * (rapids ? 1.5 : 1));
    for (let i = 0; i < count; i += 1) {
      const t = hash(i, 601) ** 1.2;
      const drift = time * lerp(3, 11, t) * u * (rapids ? 4.5 : 1);
      const x = ((((hash(i, 602) * (w + 60) - drift - camera * lerp(0.32, 0.8, t)) % (w + 60)) + w + 60) % (w + 60)) - 30;
      const pulse = 0.5 + 0.5 * Math.sin(time * lerp(0.8, 2.2, hash(i, 603)) + i);
      ctx.globalAlpha = pulse * (rapids ? 0.55 : 0.34) * lerp(1, 0.55, setting.light.dark);
      ctx.fillRect(x, top + depth * (0.06 + t * 0.94), lerp(5, 30, t) * u, lerp(0.7, 1.9, t) * u);
    }
    ctx.globalAlpha = 1;
  }

  private paintBirds(ctx: Ctx, time: number) {
    const { w, s, u, setting } = this;
    if (setting.biome.indoor || setting.biome.lava || setting.light.dark > 0.4 || this.view.weather !== 'clear') return;
    const cycle = 46;
    const t = (time % cycle) / 24;
    if (t > 1) return;
    const flock = Math.floor(time / cycle);
    ctx.strokeStyle = css(mix(setting.light.mid, lab('#1c2836'), 0.62), 0.75);
    ctx.lineWidth = 1.5 * u;
    ctx.lineCap = 'round';
    for (let i = 0; i < 5; i += 1) {
      const x = lerp(-60, w + 60, t) - Math.abs(i - 1.4) * 17 * u;
      const y = s * lerp(0.22, 0.38, hash(flock, 701)) + (i - 2) * 8 * u + Math.sin(time * 0.7 + i) * 5 * u;
      const flap = Math.sin(time * 6 + i * 1.7) * 3.4 * u;
      const span = 6.5 * u;
      ctx.beginPath();
      ctx.moveTo(x - span, y - flap);
      ctx.quadraticCurveTo(x - span * 0.4, y - 1.5 * u, x, y);
      ctx.quadraticCurveTo(x + span * 0.4, y - 1.5 * u, x + span, y - flap);
      ctx.stroke();
    }
  }

  private paintTraveler(ctx: Ctx, time: number) {
    const { u, km, kmPx, camera, setting } = this;
    const { light } = setting;
    const x = km * kmPx;
    const y = this.groundY(x) + 19 * u;
    const cloak = lab(this.view.cloak);
    const keep = (c: Lab) => mix(c, light.ambient, light.ambientAmount * 0.72);
    drawTraveler(ctx, x - camera, y, 66 * u, this.phase, this.stride, time, {
      cloak: css(keep(cloak)),
      cloakLight: css(keep(this.highlight(cloak, 0.08))),
      cloakShade: css(keep(shift(cloak, -0.09))),
      leather: css(keep(lab('#7d5636'))),
      leatherShade: css(keep(lab('#553824'))),
      inside: css(keep(lab('#2a1f1c'))),
      scarf: css(keep(lab('#e9dcc0'))),
      wood: css(keep(lab('#6a4a30'))),
      lamp: '#ffd98f',
      lampAmount: Math.max(setting.biome.indoor ? 1 : 0, smoothstep(0.25, 0.7, light.dark)),
    });
  }

  private paintParticles(ctx: Ctx, time: number) {
    const { w, s, u, setting, camera } = this;
    const kind = setting.biome.particles;
    const snowing = this.view.weather === 'snow';
    if (!kind && !snowing) return;
    const { dark } = setting.light;
    const wrap = (value: number, size: number) => ((value % size) + size) % size;

    if (kind === 'snow' || snowing) {
      ctx.fillStyle = css(this.grade(lab('#ffffff'), 0));
      const count = Math.round((w / 6) * (snowing ? 2.4 : 1));
      for (let i = 0; i < count; i += 1) {
        const depth = hash(i, 801);
        const speed = lerp(16, 52, depth) * u * (snowing ? 1.8 : 1);
        const x = wrap(hash(i, 802) * w - time * speed * (snowing ? 1.5 : 0.35) + Math.sin(time + i) * 8 * u - camera * lerp(0.3, 1, depth), w);
        ctx.globalAlpha = lerp(0.35, 0.95, depth);
        ctx.beginPath();
        ctx.arc(x, wrap(hash(i, 803) * s + time * speed, s), lerp(0.7, 2.3, depth) * u, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (kind === 'leaves') {
      const colors = ['#ffd75e', '#f3b431', '#e59a2c'].map((c) => css(this.grade(lab(c), 0)));
      for (let i = 0; i < Math.round(w / 24); i += 1) {
        const speed = lerp(12, 26, hash(i, 811)) * u;
        const y = wrap(hash(i, 812) * s + time * speed, s * 0.98);
        const x = wrap(hash(i, 813) * w + Math.sin(time * 0.8 + i * 2) * 24 * u - time * 5 * u - camera * 0.7, w);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.sin(time * 1.4 + i) * 1.2);
        ctx.scale(1, Math.abs(Math.cos(time * 1.9 + i * 1.3)) * 0.8 + 0.2);
        ctx.fillStyle = colors[i % 3];
        ctx.beginPath();
        ctx.ellipse(0, 0, 4.6 * u, 2.3 * u, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (kind === 'embers') {
      for (let i = 0; i < Math.round(w / 14); i += 1) {
        const speed = lerp(12, 34, hash(i, 821)) * u;
        const y = s - wrap(hash(i, 822) * s + time * speed, s);
        const x = wrap(hash(i, 823) * w - time * speed * 0.7 + Math.sin(time * 1.1 + i) * 14 * u - camera * 0.6, w);
        const ember = hash(i, 824) > 0.62;
        ctx.globalAlpha = ember ? 0.45 + 0.5 * Math.sin(time * 5 + i) ** 2 : 0.4;
        ctx.fillStyle = ember ? '#ffab5c' : css(this.grade(lab('#a8969a'), 0));
        ctx.beginPath();
        ctx.arc(x, y, lerp(0.8, 2, hash(i, 825)) * u, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      const night = kind === 'fireflies' ? smoothstep(0.35, 0.8, dark) : 0;
      const wisp = kind === 'wisps';
      const strength = wisp ? lerp(0.45, 1, dark) : night;
      if (strength > 0.03) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const count = Math.round(wisp ? w / 62 : w / 17);
        for (let i = 0; i < count; i += 1) {
          const slow = wisp ? 0.16 : 0.42;
          const x = wrap(hash(i, 831) * w + Math.sin(time * slow + i * 3) * 34 * u - camera * 0.75, w);
          const y = s * lerp(0.62, 0.9, hash(i, 832)) + Math.sin(time * slow * 1.7 + i) * 14 * u;
          const pulse = Math.sin(time * lerp(0.6, 1.6, hash(i, 833)) + i * 2) ** 2;
          const r = (wisp ? lerp(14, 28, hash(i, 834)) : 7) * u;
          const g = ctx.createRadialGradient(x, y, 0, x, y, r);
          const rgb = wisp ? '150,232,214' : '232,255,140';
          g.addColorStop(0, `rgba(${rgb},${0.85 * pulse * strength})`);
          g.addColorStop(0.2, `rgba(${rgb},${0.3 * pulse * strength})`);
          g.addColorStop(1, `rgba(${rgb},0)`);
          ctx.fillStyle = g;
          ctx.fillRect(x - r, y - r, r * 2, r * 2);
        }
        ctx.restore();
      } else if (kind === 'pollen') {
        ctx.fillStyle = css(mix(setting.light.glow, lab('#ffffff'), 0.4));
        for (let i = 0; i < Math.round(w / 26); i += 1) {
          const x = wrap(hash(i, 841) * w + time * 6 * u + Math.sin(time * 0.5 + i) * 16 * u - camera * 0.8, w);
          const y = s * lerp(0.5, 0.95, hash(i, 842)) + Math.sin(time * 0.7 + i * 2) * 12 * u;
          ctx.globalAlpha = 0.5 * Math.sin(time * 0.6 + i) ** 2 * (1 - dark);
          ctx.beginPath();
          ctx.arc(x, y, 1.3 * u, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  private paintWeather(ctx: Ctx, time: number) {
    const { w, s, u, setting } = this;
    const { weather } = this.view;
    if (setting.biome.indoor) return;
    if (weather === 'rain') {
      ctx.strokeStyle = css(mix(setting.hazeColor, lab('#ffffff'), 0.35), 0.5);
      ctx.lineCap = 'round';
      ctx.lineWidth = 1.1 * u;
      ctx.beginPath();
      for (let i = 0; i < w / 4.5; i += 1) {
        const depth = hash(i, 901);
        const speed = lerp(420, 760, depth) * u;
        const length = lerp(8, 19, depth) * u;
        const y = ((hash(i, 902) * s + time * speed) % (s + 30)) - 20;
        const x = (((hash(i, 903) * w - time * speed * 0.16 - this.camera) % w) + w) % w;
        ctx.moveTo(x, y);
        ctx.lineTo(x - length * 0.16, y + length);
      }
      ctx.stroke();
    }
    if (weather === 'mist') {
      for (let i = 0; i < 6; i += 1) {
        const width = w * lerp(0.8, 1.5, hash(i, 911));
        const span = w + width;
        const x = ((((hash(i, 912) * span + time * lerp(3, 9, hash(i, 913)) * u) % span) + span) % span) - width;
        const y = s * lerp(0.52, 0.86, hash(i, 914));
        const height = s * 0.15;
        ctx.save();
        ctx.translate(x + width / 2, y);
        ctx.scale(width / 2, height / 2);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, css(setting.hazeColor, 0.6));
        g.addColorStop(1, css(setting.hazeColor, 0));
        ctx.fillStyle = g;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
      }
    }
  }

  /** Grano de papel y viñeta: dan textura de ilustración impresa. */
  private paintOverlay() {
    const [, ctx] = this.overlay;
    const { w, h, dpr } = this;
    const [tile, tctx] = canvas();
    tile.width = tile.height = 160;
    const data = tctx.createImageData(160, 160);
    for (let i = 0; i < data.data.length; i += 4) {
      const v = hash(i, 1001) > 0.5 ? 255 : 0;
      data.data[i] = data.data[i + 1] = data.data[i + 2] = v;
      data.data[i + 3] = hash(i, 1002) * 9;
    }
    tctx.putImageData(data, 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, w * dpr, h * dpr);
    ctx.fillStyle = ctx.createPattern(tile, 'repeat')!;
    ctx.fillRect(0, 0, w * dpr, h * dpr);
  }
}

let studio: { canvas: HTMLCanvasElement; scene: Scene } | null = null;

/** Pinta un fotograma fijo de la ruta en otro lienzo (miniaturas del diario). */
export function renderStill(target: HTMLCanvasElement, view: SceneView, width: number, height: number) {
  studio ??= (() => {
    const element = document.createElement('canvas');
    return { canvas: element, scene: new Scene(element) };
  })();
  const { scene, canvas: source } = studio;
  scene.resize(width, height, 0);
  scene.set(view);
  scene.jump(view.km);
  scene.render(4000);
  target.width = source.width;
  target.height = source.height;
  target.getContext('2d')!.drawImage(source, 0, 0);
}
