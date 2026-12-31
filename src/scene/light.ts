import { lab, mix, type Lab } from './color';
import { clamp, lerp, smooth } from './noise';

/** La luz de la escena a una hora concreta. */
export interface Light {
  zenith: Lab;
  mid: Lab;
  low: Lab;
  horizon: Lab;
  /** Tinte que la luz deja sobre el terreno, y cuánto. */
  ambient: Lab;
  ambientAmount: number;
  /** Color de las zonas iluminadas. */
  glow: Lab;
  /** 0 a pleno día, 1 de noche cerrada. */
  dark: number;
  /** Sol o luna: posición en fracciones del cielo. Se camina hacia el este, así que el sol sale por la derecha. */
  body: { kind: 'sun' | 'moon'; x: number; altitude: number };
  /** Fase de la luna: 0 nueva, 0,5 llena. */
  moonPhase: number;
  /** Lado iluminado: -1 izquierda, 1 derecha. */
  side: -1 | 1;
}

export interface SunTimes {
  sunrise: number;
  sunset: number;
}

const SYNODIC_MONTH = 29.530588853;
const LATITUDE = 40.4;

/** Horas de salida y puesta del sol para una latitud media de España, sin pedir la ubicación. */
export function sunTimes(date: Date): SunTimes {
  const year = date.getFullYear();
  const offset = (d: Date) => -d.getTimezoneOffset() / 60;
  const standard = Math.min(offset(new Date(year, 0, 1)), offset(new Date(year, 6, 1)));
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const longitude = zone === 'Europe/Madrid' ? -3.7 : zone === 'Atlantic/Canary' ? -15.5 : standard * 15;

  const day = Math.floor((date.getTime() - new Date(year, 0, 0).getTime()) / 86_400_000);
  const declination = -23.44 * Math.cos((2 * Math.PI * (day + 10)) / 365);
  const rad = Math.PI / 180;
  const halfDay = Math.acos(clamp(-Math.tan(LATITUDE * rad) * Math.tan(declination * rad), -1, 1)) / rad / 15;
  const noon = 12 + offset(date) - longitude / 15;
  return { sunrise: noon - halfDay, sunset: noon + halfDay };
}

export function moonPhase(date: Date): number {
  const days = (date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86_400_000;
  return (((days % SYNODIC_MONTH) + SYNODIC_MONTH) % SYNODIC_MONTH) / SYNODIC_MONTH;
}

type Key = [zenith: string, mid: string, low: string, horizon: string, ambient: string, amount: number, glow: string, dark: number];

const KEYS: Record<string, Key> = {
  night: ['#0a1230', '#152249', '#243764', '#3d5183', '#1a2654', 0.66, '#a9bdf0', 1],
  blue: ['#1d2b5c', '#474f8a', '#9a7fa4', '#e6a893', '#434a7c', 0.44, '#f3b9a4', 0.62],
  rise: ['#5880b6', '#9eb3cf', '#f1c8a4', '#ffdca6', '#f0a56c', 0.2, '#ffd9a0', 0.14],
  morning: ['#5aa3d8', '#90c5e5', '#c8e4ec', '#f1f3de', '#fff0c8', 0.06, '#fff3cf', 0],
  noon: ['#4797d6', '#82bfe7', '#bddff0', '#e8f4ef', '#ffffff', 0.03, '#fffbe6', 0],
  afternoon: ['#589fd1', '#97c4dc', '#dcdfc9', '#f8e4b8', '#ffdd9a', 0.09, '#ffeab8', 0],
  golden: ['#5c80b2', '#bda1a9', '#f6b57e', '#ffd184', '#ff9a4e', 0.23, '#ffce86', 0.12],
  dusk: ['#2a2f68', '#694c88', '#c8657f', '#f69c79', '#6f4680', 0.42, '#ffb08f', 0.55],
};

function keyframes({ sunrise, sunset }: SunTimes): [number, Key][] {
  const noon = (sunrise + sunset) / 2;
  return [
    [sunrise - 1.5, KEYS.night],
    [sunrise - 0.45, KEYS.blue],
    [sunrise + 0.35, KEYS.rise],
    [sunrise + 1.8, KEYS.morning],
    [noon, KEYS.noon],
    [sunset - 2.1, KEYS.afternoon],
    [sunset - 0.6, KEYS.golden],
    [sunset + 0.3, KEYS.dusk],
    [sunset + 1.4, KEYS.night],
  ];
}

export function lightAt(hour: number, date: Date): Light {
  const times = sunTimes(date);
  const frames = keyframes(times);
  let [a, b] = [frames[frames.length - 1], frames[0]];
  let t = 0;
  for (let i = 0; i < frames.length - 1; i += 1) {
    if (hour >= frames[i][0] && hour < frames[i + 1][0]) {
      [a, b] = [frames[i], frames[i + 1]];
      t = smooth((hour - a[0]) / (b[0] - a[0]));
      break;
    }
  }
  const color = (i: number) => mix(lab(a[1][i] as string), lab(b[1][i] as string), t);
  const value = (i: number) => lerp(a[1][i] as number, b[1][i] as number, t);

  const { sunrise, sunset } = times;
  const isSun = hour > sunrise - 0.35 && hour < sunset + 0.35;
  const nightLength = 24 - (sunset - sunrise);
  const progress = isSun
    ? clamp((hour - sunrise) / (sunset - sunrise))
    : clamp((hour >= sunset ? hour - sunset : hour + 24 - sunset) / nightLength);
  const x = lerp(0.86, 0.14, progress);

  return {
    zenith: color(0),
    mid: color(1),
    low: color(2),
    horizon: color(3),
    ambient: color(4),
    ambientAmount: value(5),
    glow: color(6),
    dark: value(7),
    body: { kind: isSun ? 'sun' : 'moon', x, altitude: Math.sin(Math.PI * progress) },
    moonPhase: moonPhase(date),
    side: x < 0.5 ? -1 : 1,
  };
}
