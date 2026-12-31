/**
 * Laboratorio de paisajes, solo para desarrollo: http://localhost:5190/lab.html
 * Parámetros: etapas, horas, km, w, h, cols, tiempo. Ejemplo: ?etapas=hills,ash&horas=8,13,23
 */
import type { Weather } from '../domain/events';
import { STAGES, stageAt } from '../domain/route';
import '@fontsource/alegreya-sans/700.css';
import { renderStill } from './scene';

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

for (const km of kms) {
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
