import { routePoint, SITES } from './atlas';
import { curve, distance, pointAlong, type Point } from './geometry';
import { PLACES, ROUTE_KM } from './route';

/**
 * Dónde está cada personaje en cada día de la historia.
 *
 * El día 1 es el 23 de septiembre, cuando Frodo sale de Hobbiton, y el Anillo se destruye el día 185,
 * el 25 de marzo. Las fechas son las del calendario de los libros (Apéndice B), porque las películas no las dan;
 * los hechos son los de las películas. Los días de quienes viajan por su cuenta al principio son aproximados.
 */

export type TravelerId = 'frodo' | 'aragorn' | 'legolas' | 'gimli' | 'gandalf' | 'merry' | 'pippin' | 'boromir';

interface Leg {
  /** Último día del tramo. Empieza donde acaba el anterior. */
  until: number;
  /** Con Frodo por la ruta, o por un camino propio (un solo punto si no se mueve). */
  path: 'route' | Point[];
  text: string;
  /** Nombre del sitio, si el camino es propio. */
  where?: string;
}

export interface Traveler {
  id: TravelerId;
  name: string;
  legs: Leg[];
}

export interface Whereabouts {
  at: Point;
  text: string;
  where: string;
  /** Kilómetro de la ruta, si va por ella. */
  km: number | null;
}

export const LAST_DAY = 185;

/** Kilómetro en el que Frodo termina cada día: [día, km]. Entre dos días anotados avanza de manera uniforme. */
const FRODO_KM: readonly (readonly [day: number, km: number])[] = [
  [0, 0],
  [1, 27],
  [2, 72],
  [3, 115],
  [4, 138],
  [5, 138],
  [6, 165],
  [7, 215],
  [12, 325],
  [14, 385],
  [21, 540],
  [26, 655],
  [28, 735],
  [93, 735],
  [108, 1088],
  [111, 1205],
  [112, 1232],
  [113, 1285],
  [114, 1318],
  [115, 1400],
  [117, 1480],
  [146, 1480],
  [153, 1930],
  [155, 2100],
  [156, 2118],
  [159, 2240],
  [160, 2292],
  [161, 2345],
  [162, 2396],
  [165, 2420],
  [167, 2468],
  [168, 2510],
  [169, 2600],
  [170, 2640],
  [172, 2668],
  [173, 2675],
  [174, 2675],
  [175, 2690],
  [178, 2742],
  [182, 2822],
  [184, 2850],
  [LAST_DAY, ROUTE_KM],
];

export function frodoKm(day: number): number {
  if (day <= 0) return 0;
  const i = FRODO_KM.findIndex(([d]) => d >= day);
  if (i === -1) return ROUTE_KM;
  const [[d0, k0], [d1, k1]] = [FRODO_KM[i - 1], FRODO_KM[i]];
  return k0 + ((k1 - k0) * (day - d0)) / (d1 - d0);
}

/** Momento de la historia en que Frodo llega a un kilómetro, en días y fracción. */
export function storyTimeAt(km: number): number {
  if (km <= 0) return 0;
  const i = FRODO_KM.findIndex(([, k]) => k >= km);
  if (i === -1) return LAST_DAY;
  const [[d0, k0], [d1, k1]] = [FRODO_KM[i - 1], FRODO_KM[i]];
  return d0 + ((d1 - d0) * (km - k0)) / (k1 - k0);
}

/** Día de su viaje en que Frodo pasó por un kilómetro. */
export const frodoDayAt = (km: number) => Math.max(1, Math.ceil(storyTimeAt(km) - 1e-9));

const at = (id: keyof typeof SITES): Point => SITES[id].at;
const BREE = routePoint(215);
const RIVENDELL = routePoint(735);
const MARISH = routePoint(66);
const AMON_HEN = routePoint(2105);
const CROSSROADS = routePoint(2622);
const DOOM = routePoint(ROUTE_KM);

const withFrodo = (until: number, text = 'Viaja con Frodo.'): Leg => ({ until, path: 'route', text });
const stay = (until: number, where: string, point: Point, text: string): Leg => ({ until, path: [point], where, text });
const go = (until: number, where: string, path: Point[], text: string): Leg => ({ until, path, where, text });

/** Aragorn, Legolas y Gimli no se separan desde Amon Hen. */
const hunt: Leg[] = [
  go(160, 'Rohan', [AMON_HEN, [600, 405], [540, 400], [492, 392], [456, 384]], 'Persigue a los Uruk-hai para rescatar a Merry y a Pippin.'),
  stay(161, 'Fangorn', at('fangorn'), 'Encuentra a Gandalf en el bosque de Fangorn.'),
  go(162, 'Edoras', [at('fangorn'), [468, 440], at('edoras')], 'Llega a Edoras con Gandalf.'),
  go(163, 'Abismo de Helm', [at('edoras'), [410, 496], at('helm')], 'Se refugia con la gente de Rohan en el Abismo de Helm.'),
  stay(164, 'Abismo de Helm', at('helm'), 'Defiende el Abismo de Helm.'),
  go(165, 'Isengard', [at('helm'), [345, 462], at('isengard')], 'Encuentra Isengard inundado, y a Merry y a Pippin comiendo.'),
  go(167, 'El Sagrario', [at('isengard'), [372, 470], [424, 503], at('sagrario')], 'Se reúne con el ejército de Rohan.'),
  go(168, 'Senderos de los Muertos', [at('sagrario'), [449, 550], at('erech')], 'Cruza la montaña por los Senderos de los Muertos.'),
  go(173, 'Pelargir', [at('erech'), [528, 628], [600, 696], at('pelargir')], 'Guía al ejército de los muertos hacia los barcos del enemigo.'),
  go(175, 'Minas Tirith', [at('pelargir'), [699, 648], [706, 606], at('minastirith')], 'Remonta el río para salvar Minas Tirith.'),
  stay(177, 'Minas Tirith', at('minastirith'), 'Prepara el último movimiento en Minas Tirith.'),
  go(LAST_DAY, 'La Puerta Negra', [at('minastirith'), at('osgiliath'), CROSSROADS, [742, 540], at('puertanegra')], 'Marcha hacia la Puerta Negra para distraer a Sauron.'),
];

export const TRAVELERS: Traveler[] = [
  {
    id: 'frodo',
    name: 'Frodo y Sam',
    legs: [
      withFrodo(3, 'Cruzan la Comarca por caminos de campo para no llamar la atención.'),
      withFrodo(7, 'Huyen de los Jinetes Negros en dirección a Bree.'),
      withFrodo(14, 'Siguen a Trancos campo a través.'),
      withFrodo(28, 'Frodo está herido, y tienen que llegar a Rivendel cuanto antes.'),
      withFrodo(93, 'Descansan en Rivendel mientras se decide qué hacer con el Anillo.'),
      withFrodo(111, 'Bajan hacia el sur con la Comunidad, al pie de las Montañas Nubladas.'),
      withFrodo(113, 'La nieve les ha cerrado el paso y buscan la entrada de Moria.'),
      withFrodo(115, 'Atraviesan Moria a oscuras.'),
      withFrodo(146, 'Recuperan fuerzas en Lothlórien.'),
      withFrodo(156, 'Bajan el Anduin en barca.'),
      withFrodo(160, 'Dan vueltas entre las rocas de Emyn Muil.'),
      withFrodo(162, 'Cruzan la Ciénaga de los Muertos detrás de Gollum.'),
      withFrodo(166, 'La Puerta Negra está cerrada y buscan otra entrada.'),
      withFrodo(170, 'Atraviesan Ithilien, con ejércitos por todas partes.'),
      withFrodo(175, 'Suben la escalera de Cirith Ungol.'),
      withFrodo(LAST_DAY, 'Cruzan Mordor con las últimas fuerzas que les quedan.'),
    ],
  },
  {
    id: 'gandalf',
    name: 'Gandalf',
    legs: [
      go(5, 'De camino a Isengard', [[0, 0], [72, 36], [150, 128], at('tharbad'), [296, 330], at('isengard')], 'Cabalga hacia Isengard para pedir consejo a Saruman.'),
      stay(17, 'Isengard', at('isengard'), 'Está preso en lo alto de la torre de Isengard.'),
      go(26, 'Sobre las Montañas Nubladas', [at('isengard'), [366, 280], [392, 140], RIVENDELL], 'Ha escapado a lomos de un águila y va a Rivendel.'),
      stay(28, 'Rivendel', RIVENDELL, 'Espera noticias de Frodo en Rivendel.'),
      withFrodo(115, 'Guía a la Comunidad.'),
      stay(160, 'Moria', routePoint(1342), 'Cayó con el Balrog en Moria. Nadie ha vuelto a saber de él.'),
      stay(161, 'Fangorn', at('fangorn'), 'Ha vuelto, vestido de blanco.'),
      go(162, 'Edoras', [at('fangorn'), [468, 440], at('edoras')], 'Libera al rey Théoden del hechizo de Saruman.'),
      go(163, 'Rohan', [at('edoras'), [418, 462], [352, 468]], 'Busca a los jinetes de Éomer antes de que sea tarde.'),
      stay(164, 'Abismo de Helm', at('helm'), 'Llega al Abismo de Helm con refuerzos.'),
      go(165, 'Isengard', [at('helm'), [345, 462], at('isengard')], 'Va a Isengard a hablar con Saruman.'),
      go(169, 'De camino a Minas Tirith', [at('isengard'), [372, 470], [466, 492], [560, 536], [644, 562], at('minastirith')], 'Cabalga a Minas Tirith con Pippin.'),
      stay(177, 'Minas Tirith', at('minastirith'), 'Defiende Minas Tirith.'),
      go(LAST_DAY, 'La Puerta Negra', [at('minastirith'), at('osgiliath'), CROSSROADS, [742, 540], at('puertanegra')], 'Marcha hacia la Puerta Negra con Aragorn.'),
    ],
  },
  {
    id: 'aragorn',
    name: 'Aragorn',
    legs: [stay(6, 'Bree', BREE, 'Vigila los caminos desde Bree, donde lo llaman Trancos.'), withFrodo(28, 'Guía a los hobbits hasta Rivendel.'), withFrodo(115, 'Va con la Comunidad.'), withFrodo(156, 'Guía a la Comunidad desde que falta Gandalf.'), ...hunt],
  },
  {
    id: 'legolas',
    name: 'Legolas',
    legs: [stay(9, 'Bosque Negro', at('bosquenegro'), 'Sigue en casa, en el norte del Bosque Negro.'), go(32, 'De camino a Rivendel', [at('bosquenegro'), [610, -150], [508, -40], [452, -18], RIVENDELL], 'Viaja a Rivendel para el Concilio.'), withFrodo(156, 'Va con la Comunidad.'), ...hunt],
  },
  {
    id: 'gimli',
    name: 'Gimli',
    legs: [go(31, 'De camino a Rivendel', [at('erebor'), at('esgaroth'), [742, -60], [650, -4], [508, 2], [452, -8], RIVENDELL], 'Viene desde Erebor para el Concilio.'), withFrodo(156, 'Va con la Comunidad.'), ...hunt],
  },
  {
    id: 'merry',
    name: 'Merry',
    legs: [
      stay(1, 'La Comarca', MARISH, 'Anda por los huertos del granjero Maggot con Pippin, y no para comprar.'),
      withFrodo(156),
      go(159, 'Rohan', [AMON_HEN, [596, 398], [522, 384], [462, 372]], 'Los Uruk-hai se lo llevan a Isengard con Pippin.'),
      stay(161, 'Fangorn', at('fangorn'), 'Se ha escapado con Pippin e intenta convencer a los Ents.'),
      go(162, 'Fangorn', [at('fangorn'), [394, 396], at('isengard')], 'Marcha hacia Isengard a hombros de Bárbol.'),
      stay(165, 'Isengard', at('isengard'), 'Ha tomado Isengard con los Ents.'),
      go(169, 'El Sagrario', [at('isengard'), [372, 470], [424, 503], at('sagrario')], 'Se une al ejército de Rohan.'),
      go(175, 'De camino a Minas Tirith', [at('sagrario'), [500, 520], [582, 545], [650, 562], at('minastirith')], 'Cabalga a la batalla escondido, con Éowyn.'),
      stay(177, 'Minas Tirith', at('minastirith'), 'Se recupera en Minas Tirith.'),
      go(LAST_DAY, 'La Puerta Negra', [at('minastirith'), at('osgiliath'), CROSSROADS, [742, 540], at('puertanegra')], 'Marcha hacia la Puerta Negra con Aragorn.'),
    ],
  },
  {
    id: 'pippin',
    name: 'Pippin',
    legs: [
      stay(1, 'La Comarca', MARISH, 'Anda por los huertos del granjero Maggot con Merry, y no para comprar.'),
      withFrodo(156),
      go(159, 'Rohan', [AMON_HEN, [596, 398], [522, 384], [462, 372]], 'Los Uruk-hai se lo llevan a Isengard con Merry.'),
      stay(161, 'Fangorn', at('fangorn'), 'Se ha escapado con Merry e intenta convencer a los Ents.'),
      go(162, 'Fangorn', [at('fangorn'), [394, 396], at('isengard')], 'Marcha hacia Isengard a hombros de Bárbol.'),
      stay(165, 'Isengard', at('isengard'), 'Ha tomado Isengard con los Ents.'),
      go(169, 'De camino a Minas Tirith', [at('isengard'), [372, 470], [466, 492], [560, 536], [644, 562], at('minastirith')], 'Cabalga a Minas Tirith con Gandalf.'),
      stay(177, 'Minas Tirith', at('minastirith'), 'Sirve a Denethor en Minas Tirith.'),
      go(LAST_DAY, 'La Puerta Negra', [at('minastirith'), at('osgiliath'), CROSSROADS, [742, 540], at('puertanegra')], 'Marcha hacia la Puerta Negra con Aragorn.'),
    ],
  },
  {
    id: 'boromir',
    name: 'Boromir',
    legs: [
      go(32, 'De camino a Rivendel', [at('tharbad'), [268, 150], [306, 86], [356, 32], RIVENDELL], 'Viaja al norte, a caballo y luego a pie, por un sueño que no entiende.'),
      withFrodo(156, 'Va con la Comunidad.'),
      stay(LAST_DAY, 'Amon Hen', AMON_HEN, 'Murió en Amon Hen defendiendo a Merry y a Pippin.'),
    ],
  },
];

export const travelerById = (id: TravelerId): Traveler => TRAVELERS.find((t) => t.id === id)!;

const KNOWN = PLACES.filter((p) => p.kind === 'place');

/** «Bree», o «entre Bree y Cima de los Vientos». */
export function routeWhere(km: number): string {
  const near = KNOWN.find((p) => Math.abs(p.km - km) < 4);
  if (near) return near.name;
  const i = KNOWN.findIndex((p) => p.km > km);
  return i === -1 ? KNOWN[KNOWN.length - 1].name : `Entre ${KNOWN[i - 1].name} y ${KNOWN[i].name}`;
}

const lines = new WeakMap<Point[], Point[]>();
const smoothLine = (path: Point[]) => {
  let line = lines.get(path);
  if (!line) lines.set(path, (line = curve(path)));
  return line;
};

export function whereabouts(traveler: Traveler, time: number): Whereabouts {
  if (time >= LAST_DAY && traveler.id !== 'boromir') {
    if (traveler.id === 'frodo') return { at: DOOM, km: ROUTE_KM, where: 'Monte del Destino', text: 'Lo han conseguido: el Anillo se destruyó el día 185.' };
    return { at: at('puertanegra'), km: null, where: 'La Puerta Negra', text: 'Vio caer a Sauron desde la Puerta Negra el día 185.' };
  }
  const i = traveler.legs.findIndex((leg) => time <= leg.until);
  const leg = traveler.legs[i === -1 ? traveler.legs.length - 1 : i];
  if (leg.path === 'route') {
    const km = frodoKm(time);
    return { at: routePoint(km), km, where: routeWhere(km), text: leg.text };
  }
  const from = i > 0 ? traveler.legs[i - 1].until : 0;
  return { at: pointAlong(smoothLine(leg.path), (time - from) / (leg.until - from)), km: null, where: leg.where!, text: leg.text };
}

/** Más de lo que nadie recorre en un cuarto de día: es una ausencia, como la de Gandalf entre Moria y Fangorn. */
const GAP = 60;

/** Camino recorrido por un personaje hasta un momento, en trozos continuos. */
export function trackOf(traveler: Traveler, time: number): Point[][] {
  const pieces: Point[][] = [[whereabouts(traveler, 0).at]];
  const end = Math.min(time, LAST_DAY);
  for (let t = 0.25; t < end + 0.25; t += 0.25) {
    const to = whereabouts(traveler, Math.min(t, end)).at;
    const piece = pieces[pieces.length - 1];
    const step = distance(piece[piece.length - 1], to);
    if (step > GAP) pieces.push([to]);
    else if (step > 0) piece.push(to);
  }
  return pieces;
}
