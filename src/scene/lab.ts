/**
 * Laboratorio de paisajes, solo para desarrollo: http://localhost:5190/lab.html
 * Parámetros: etapas, horas, km, w, h, cols, tiempo. Ejemplo: ?etapas=hills,ash&horas=8,13,23
 * El mapa de la Tierra Media: ?mapa=x,y,k (centro en millas y píxeles por milla), con w, h y noche=1.
 */
import { routeBetween } from '../domain/atlas';
import type { Weather } from '../domain/events';
import { STAGES, stageAt } from '../domain/route';
import '@fontsource/alegreya-sans/700.css';
import '../styles/fonts.css';
import { renderStill } from './scene';
import { DAY, drawWorld, NIGHT } from './worldmap';

const params = new URLSearchParams(location.search);
const list = (name: string, fallback: string) => (params.get(name) ?? fallback).split(',').filter(Boolean);
const width = Number(params.get('w') ?? 390);
const height = Number(params.get('h') ?? 500);
const hours = list('horas', '9,13,20,23').map(Number);
const kms = params.has('km')
  ? list('km', '').map(Number)
  : list('etapas', STAGES.map((s) => s.id).join(',')).map((id) => {
      const stage = STAGES.find((s) => s.id === id)!;
      return stage.from + (stage.to - stage.from) * 0.46;
    });

await document.fonts.load('700 20px "Alegreya Sans"');
const grid = document.querySelector<HTMLDivElement>('#grid')!;
grid.style.gridTemplateColumns = `repeat(${params.get('cols') ?? hours.length}, minmax(0, 1fr))`;

if (params.has('mapa')) {
  await document.fonts.load('20px Ringbearer');
  const [x, y, k] = (params.get('mapa') || '435,270,0.6').split(',').map(Number);
  const canvas = document.createElement('canvas');
  const dpr = window.devicePixelRatio || 1;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  canvas.style.cssText = `width:${width}px;height:${height}px`;
  grid.replaceWith(canvas);
  const ctx = canvas.getContext('2d')!;
  const start = performance.now();
  ctx.setTransform(k * dpr, 0, 0, k * dpr, (width / 2 - x * k) * dpr, (height / 2 - y * k) * dpr);
  drawWorld(ctx, { left: x - width / 2 / k, right: x + width / 2 / k, top: y - height / 2 / k, bottom: y + height / 2 / k }, params.has('noche') ? NIGHT : DAY, 1 / k);
  if (!params.has('limpio')) {
    ctx.strokeStyle = '#c2371e';
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.4 / k;
    ctx.setLineDash([0, 7 / k]);
    ctx.beginPath();
    routeBetween(0, 2863).forEach(([px, py]) => ctx.lineTo(px, py));
    ctx.stroke();
  }
  document.title = `Mapa en ${Math.round(performance.now() - start)} ms`;
}

for (const km of params.has('mapa') ? [] : kms) {
  for (const hour of hours) {
    const date = new Date(2026, 8, 26, Math.floor(hour), (hour % 1) * 60);
    const figure = document.createElement('figure');
    const canvas = document.createElement('canvas');
    const caption = document.createElement('figcaption');
    caption.textContent = `${stageAt(km).name} · km ${Math.round(km)} · ${hour} h`;
    figure.append(canvas, caption);
    grid.append(figure);
    renderStill(canvas, { km, date, weather: (params.get('tiempo') ?? 'clear') as Weather, cloak: '#b5562f' }, width, height);
  }
}
