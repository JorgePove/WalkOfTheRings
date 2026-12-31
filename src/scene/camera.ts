import type { Point } from '../domain/geometry';
import { clamp, lerp, smooth } from './noise';

/** Punto del mundo que queda en el centro de la parte visible, y píxeles por milla. */
export interface View {
  x: number;
  y: number;
  k: number;
}

interface Bounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const FRICTION = 0.0045;
/** Tope de la inercia, en píxeles por milisegundo: un gesto brusco no debe mandar el mapa a la otra punta. */
const TOP_SPEED = 2;

/** Cámara del mapa: arrastre con inercia, zoom hacia un punto y vuelos suaves, siempre sin perder el papel de vista. */
export class Camera {
  view: View;
  width = 1;
  height = 1;
  /** Alto que tapa la interfaz por abajo. El papel puede acabar justo donde empieza. */
  inset = 0;
  still = false;
  private frame = 0;

  constructor(
    private readonly world: Bounds,
    private readonly maxK: number,
    private readonly onChange: (view: View) => void,
    view: View,
  ) {
    this.view = view;
  }

  /** Con el mínimo se ve el papel entero. */
  get minK() {
    return Math.min(this.width / (this.world.right - this.world.left), (this.height - this.inset) / (this.world.bottom - this.world.top));
  }

  /** Cambia el tamaño visible. La primera vez hace falta decir desde dónde se empieza a mirar. */
  resize(width: number, height: number, inset: number, start?: (camera: Camera) => View) {
    this.width = width;
    this.height = height;
    this.inset = inset;
    this.set(start ? start(this) : this.view);
  }

  private limit({ x, y, k }: View): View {
    const scale = clamp(k, this.minK, this.maxK);
    const halfW = this.width / 2 / scale;
    const halfH = (this.height - this.inset) / 2 / scale;
    return {
      k: scale,
      x: clamp(x, Math.min(this.world.left + halfW, this.world.right - halfW), Math.max(this.world.left + halfW, this.world.right - halfW)),
      y: clamp(y, Math.min(this.world.top + halfH, this.world.bottom - halfH), Math.max(this.world.top + halfH, this.world.bottom - halfH)),
    };
  }

  set(view: View) {
    this.view = this.limit(view);
    this.onChange(this.view);
  }

  /** De punto del mundo a píxeles del contenedor. */
  toScreen([x, y]: Point): Point {
    return [this.width / 2 + (x - this.view.x) * this.view.k, (this.height - this.inset) / 2 + (y - this.view.y) * this.view.k];
  }

  stop() {
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }

  panBy(dx: number, dy: number) {
    const { x, y, k } = this.view;
    this.set({ x: x - dx / k, y: y - dy / k, k });
  }

  /** Multiplica el zoom dejando quieto el punto (px, py) de la pantalla. */
  zoomAt(factor: number, px = this.width / 2, py = (this.height - this.inset) / 2) {
    const { x, y, k } = this.view;
    const next = clamp(k * factor, this.minK, this.maxK);
    const dx = px - this.width / 2;
    const dy = py - (this.height - this.inset) / 2;
    this.set({ k: next, x: x + dx / k - dx / next, y: y + dy / k - dy / next });
  }

  /** Sigue moviéndose al soltar, cada vez más despacio. Velocidades en píxeles por milisegundo. */
  fling(vx: number, vy: number) {
    this.stop();
    const speed = Math.hypot(vx, vy);
    if (this.still || speed < 0.12) return;
    vx *= Math.min(1, TOP_SPEED / speed);
    vy *= Math.min(1, TOP_SPEED / speed);
    let last = performance.now();
    const step = (now: number) => {
      const dt = Math.min(40, now - last);
      last = now;
      const { x, y } = this.view;
      this.panBy(vx * dt, vy * dt);
      const slow = Math.exp(-FRICTION * dt);
      vx *= slow;
      vy *= slow;
      if (Math.hypot(vx, vy) > 0.02 && (this.view.x !== x || this.view.y !== y)) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }

  flyTo(target: View, ms = 900) {
    this.stop();
    const from = this.view;
    const to = this.limit(target);
    const hops = Math.hypot(to.x - from.x, to.y - from.y) * Math.min(from.k, to.k);
    if (this.still || (hops < 1 && Math.abs(to.k / from.k - 1) < 0.01)) return this.set(to);
    // En los viajes largos se aleja un poco a mitad de camino, para ver por dónde pasa.
    const lift = clamp((hops / this.width - 0.8) * 0.22, 0, 0.75);
    const start = performance.now();
    const step = (now: number) => {
      const t = clamp((now - start) / ms);
      const s = smooth(t);
      const k = Math.exp(lerp(Math.log(from.k), Math.log(to.k), s) - lift * Math.sin(Math.PI * s));
      // Recorrido proporcional a lo que se ve: evita que el destino salga disparado al acercarse.
      const pull = Math.abs(to.k - from.k) < 1e-6 ? s : (1 - Math.exp(-Math.log(to.k / from.k) * s)) / (1 - from.k / to.k);
      this.set({ k, x: lerp(from.x, to.x, pull), y: lerp(from.y, to.y, pull) });
      if (t < 1) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }

  /** Encaja un rectángulo del mundo en la parte visible, con márgenes en píxeles. */
  fit({ left, top, right, bottom }: Bounds, margin: Bounds): View {
    const width = this.width - margin.left - margin.right;
    const height = this.height - this.inset - margin.top - margin.bottom;
    const k = Math.max(this.minK, Math.min(width / (right - left), height / (bottom - top)));
    return { x: (left + right - (margin.left - margin.right) / k) / 2, y: (top + bottom - (margin.top - margin.bottom) / k) / 2, k };
  }
}
