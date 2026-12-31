import type { Traveler } from '../domain/fellowship';
import type { Point } from '../domain/geometry';

/** Alguien en el mapa: tú, un amigo o un personaje de la historia. */
export interface Token {
  id: string;
  name: string;
  at: Point;
  /** Kilómetro de la ruta, o null si va por otro camino. */
  km: number | null;
  where: string;
  text: string;
  cloak?: string;
  traveler?: Traveler;
  white?: boolean;
}

/** Quienes están tan cerca que en el mapa se dibujan juntos. */
export interface TokenGroup {
  tokens: Token[];
  name: string;
  /** Dónde cabe su nombre sin pisar a otro grupo. */
  side: 'below' | 'above' | 'none';
}

/** Caras que se ven de cada grupo; las demás se cuentan. */
export const FACES = 3;
/** Lo que se monta cada cara sobre la anterior, en píxeles. */
const OVERLAP = 19;
const TALL = 52;
const NAME_TALL = 20;
/** A partir de cuántos personajes juntos se les llama «la Comunidad». */
const WHOLE = 6;
/** Píxeles que pueden montarse dos grupos sin juntarse: más si son personas y personajes, que interesa ver por separado. */
const SLACK = { same: 8, other: 32 };

export const faceSize = (token: Token) => (token.traveler ? 38 : token.id === 'me' ? 58 : 50);

const list = new Intl.ListFormat('es', { type: 'conjunction' });
/** «Frodo y Sam» cuenta como dos nombres al juntarse con otros. */
const namesOf = (token: Token) => (token.traveler ? token.name.split(' y ') : [token.name]);
export const fullNames = (tokens: Token[]) => list.format(tokens.flatMap(namesOf));

export function groupName(tokens: Token[]): string {
  const cast = tokens.filter((t) => t.traveler);
  const people = tokens.filter((t) => !t.traveler).map((t) => t.name);
  if (cast.length >= WHOLE) return people.length ? `${people[0]} y la Comunidad` : 'La Comunidad';
  const names = [...people, ...cast.flatMap(namesOf)];
  const whole = list.format(names);
  // A solas va siempre su nombre: si es largo, lo recorta el rótulo.
  if (names.length === 1 || (names.length <= 3 && whole.length <= 22)) return whole;
  return `${names[0]} y ${names.length - 1} más`;
}

type Box = [left: number, top: number, right: number, bottom: number];
const touches = (a: Box, b: Box, slack = 0) => a[0] < b[2] - slack && a[2] > b[0] + slack && a[1] < b[3] - slack && a[3] > b[1] + slack;

/** Reparte las figuras en grupos según lo cerca que caen en pantalla y busca sitio para cada nombre. */
export function groupTokens(tokens: Token[], k: number, measure: (text: string) => number): TokenGroup[] {
  const faces = (group: Token[]): Box => {
    const shown = group.slice(0, FACES);
    const width = shown.reduce((sum, t) => sum + faceSize(t) + (t.traveler ? 5 : 0), 0) - OVERLAP * (shown.length - 1);
    const [x, y] = [group[0].at[0] * k, group[0].at[1] * k];
    return [x - width / 2, y - TALL, x + width / 2, y];
  };

  const groups = tokens.map((t) => [t]);
  for (let i = 0; i < groups.length; i++) {
    const near = groups.findIndex((other, j) => j > i && touches(faces(groups[i]), faces(other), !groups[i][0].traveler === !other[0].traveler ? SLACK.same : SLACK.other));
    if (near < 0) continue;
    groups[i] = [...groups[i], ...groups[near]].sort((a, b) => tokens.indexOf(a) - tokens.indexOf(b));
    groups.splice(near, 1);
    // Al crecer puede tocar a otros que ya se habían mirado.
    i = -1;
  }

  const taken = groups.map(faces);
  return groups.map((group) => {
    const name = groupName(group);
    const [left, top, right, bottom] = faces(group);
    const [middle, half] = [(left + right) / 2, measure(name) / 2 + 8];
    const spots: [TokenGroup['side'], Box][] = [
      ['below', [middle - half, bottom + 3, middle + half, bottom + 3 + NAME_TALL]],
      ['above', [middle - half, top - NAME_TALL - 2, middle + half, top - 2]],
    ];
    const free = spots.find(([, box]) => !taken.some((t) => touches(box, t)));
    if (free) taken.push(free[1]);
    return { tokens: group, name, side: free?.[0] ?? 'none' };
  });
}
