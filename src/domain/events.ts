import type { DateKey } from './dates';
import { datesAtKm, type DayLog } from './journey';
import { hash } from './random';
import { PLACES, ROUTE_KM, stageAt, type BiomeId } from './route';

/** Sucesos del camino. Son textos originales y no cambian los kilómetros: la distancia es igual para todos. */

export type EventKind = 'clima' | 'campamento' | 'encuentro' | 'atajo' | 'hallazgo';
export type Weather = 'clear' | 'rain' | 'mist' | 'snow';

interface EventTemplate {
  id: string;
  kind: EventKind;
  title: string;
  text: string;
  /** Sin paisajes concretos, vale para cualquier etapa al aire libre. */
  biomes?: BiomeId[];
  weather?: Weather;
}

export interface TrailEvent extends Omit<EventTemplate, 'biomes'> {
  key: string;
  km: number;
}

export interface LivedEvent extends TrailEvent {
  date: DateKey;
}

const POOL: EventTemplate[] = [
  // Cualquier etapa al aire libre
  { id: 'chaparron', kind: 'clima', weather: 'rain', title: 'Chaparrón', text: 'Te pilla en campo abierto. Cuando por fin encuentras dónde meterte, deja de llover.' },
  { id: 'viento', kind: 'clima', title: 'Viento de cara', text: 'Avanzas con la cabeza baja, como si empujaras una puerta.' },
  { id: 'niebla', kind: 'clima', weather: 'mist', title: 'Niebla al amanecer', text: 'Solo ves los diez pasos siguientes. Hoy basta con eso.' },
  { id: 'llovizna', kind: 'clima', weather: 'rain', title: 'Llovizna terca', text: 'No llega a mojar, pero tampoco se va. A media tarde ya le has cogido cariño.' },
  { id: 'hoguera', kind: 'campamento', title: 'Hoguera pequeña', text: 'Leña seca, una piedra plana y el cielo despejado. No hace falta más.' },
  { id: 'grillos', kind: 'campamento', title: 'Noche de grillos', text: 'Cantan hasta que apagas el farol. Después cantan más.' },
  { id: 'sopa', kind: 'campamento', title: 'Sopa de lo que hay', text: 'Una cebolla, media zanahoria y mucha hambre. Te sale la mejor sopa del viaje.' },
  { id: 'botones', kind: 'encuentro', title: 'La vendedora de botones', text: 'Lleva cien botones y ningún abrigo. Te cambia uno de asta por una historia.' },
  { id: 'perro', kind: 'encuentro', title: 'Un perro con prisa', text: 'Camina a tu lado una hora entera y se marcha sin despedirse.' },
  { id: 'cartero', kind: 'encuentro', title: 'El cartero perdido', text: 'Te pregunta por un pueblo que no conoces. Le dibujas el camino que sí conoces.' },
  { id: 'carreta', kind: 'encuentro', title: 'Dos hermanas y una carreta', text: 'Discuten por el mapa. Las dos tienen razón a medias.' },
  { id: 'cabras', kind: 'atajo', title: 'Senda de cabras', text: 'Más corta, más empinada y con público: doce cabras te miran subir.' },
  { id: 'desvio', kind: 'atajo', title: 'El desvío', text: 'Parecía un atajo. No lo era, pero había moras.' },
  { id: 'silbato', kind: 'hallazgo', title: 'Un silbato de madera', text: 'Suena a mirlo. Un mirlo contesta.' },
  { id: 'bota', kind: 'hallazgo', title: 'Una bota sola', text: 'Del pie izquierdo y casi nueva. Te pasas el día imaginando qué ocurrió.' },
  { id: 'moneda', kind: 'hallazgo', title: 'Moneda lisa', text: 'Está tan gastada que ya no vale nada. La guardas justo por eso.' },

  // Colinas verdes
  { id: 'tartas', kind: 'encuentro', biomes: ['hills'], title: 'Concurso de tartas', text: 'Te ponen en el jurado sin preguntar. Votas la de arándanos y te ganas once enemigos.' },
  { id: 'miel', kind: 'hallazgo', biomes: ['hills'], title: 'Miel en la cerca', text: 'Un tarro y una nota: «Para quien vaya lejos».' },
  { id: 'ovejas', kind: 'atajo', biomes: ['hills', 'moor'], title: 'Por el prado de las ovejas', text: 'Cruzas por el medio y ellas te siguen. Llegas al otro lado con cuarenta amigas.' },

  // Bosque
  { id: 'goteras', kind: 'clima', biomes: ['forest', 'golden'], title: 'Goteras del bosque', text: 'Hace una hora que no llueve, pero los árboles aún no se han enterado.' },
  { id: 'buho', kind: 'encuentro', biomes: ['forest', 'pines'], title: 'El búho de las cinco', text: 'Llega siempre a las cinco en punto. Hoy llegas tú antes.' },
  { id: 'setas', kind: 'hallazgo', biomes: ['forest', 'pines'], title: 'Corro de setas', text: 'Crecen en un círculo perfecto. Lo rodeas, por si acaso.' },

  // Páramos
  { id: 'trueno', kind: 'clima', biomes: ['moor'], title: 'Tormenta seca', text: 'Truena toda la tarde y no cae ni una gota.' },
  { id: 'cometa', kind: 'encuentro', biomes: ['moor'], title: 'Una cometa sin dueño', text: 'La cuerda está atada a una piedra. Alguien piensa volver.' },
  { id: 'turba', kind: 'campamento', biomes: ['moor'], title: 'Fuego de turba', text: 'Arde despacio y huele a tierra. Aguanta toda la noche sin que lo mires.' },

  // Pinares
  { id: 'osa', kind: 'encuentro', biomes: ['pines'], title: 'La osa y sus crías', text: 'Esperas sin moverte detrás de un pino hasta que cruzan. Es lo mejor del día.' },
  { id: 'resina', kind: 'hallazgo', biomes: ['pines'], title: 'Una gota de resina', text: 'Dentro hay una hormiga que lleva ahí más tiempo que el camino.' },
  { id: 'tronco', kind: 'atajo', biomes: ['pines', 'canyon'], title: 'El tronco cruzado', text: 'Un pino caído hace de puente. Lo pasas de lado y sin respirar.' },

  // Acebos
  { id: 'mirlos', kind: 'encuentro', biomes: ['holly'], title: 'Asamblea de mirlos', text: 'Se callan todos cuando pasas. Sigues andando y retoman el tema.' },
  { id: 'losa', kind: 'hallazgo', biomes: ['holly'], title: 'Una losa con dibujo', text: 'Un pez, una estrella y una mano. Quien la talló sabía lo que quería decir.' },
  { id: 'escarcha', kind: 'clima', biomes: ['holly'], weather: 'mist', title: 'Primera escarcha', text: 'La hierba cruje al pisarla. El invierno va a tu mismo paso.' },

  // Nieve
  { id: 'ventisca', kind: 'clima', biomes: ['snow'], weather: 'snow', title: 'Ventisca', text: 'El viento borra la senda. Sigues los postes de madera, de uno en uno.' },
  { id: 'iglu', kind: 'campamento', biomes: ['snow'], title: 'Cueva de nieve', text: 'Cavas un hueco, cierras con la mochila y dentro se está casi bien.' },
  { id: 'liebre', kind: 'encuentro', biomes: ['snow'], title: 'Liebre blanca', text: 'Solo la ves cuando se mueve. Ella te lleva viendo toda la mañana.' },

  // Bajo la montaña
  { id: 'veta', kind: 'hallazgo', biomes: ['cave'], title: 'Una veta azul', text: 'La piedra sigue brillando un momento después de apartar el farol.' },
  { id: 'gotas', kind: 'encuentro', biomes: ['cave'], title: 'Gotas con ritmo', text: 'Tres gotas, pausa, dos gotas. Acabas caminando al compás.' },
  { id: 'sinnoche', kind: 'campamento', biomes: ['cave'], title: 'Noche sin noche', text: 'Aquí no oscurece porque nunca amaneció. Duermes cuando te pesan las botas.' },

  // Bosque dorado
  { id: 'ciervo', kind: 'encuentro', biomes: ['golden'], title: 'El ciervo claro', text: 'Te mira, da dos pasos y espera. Te está enseñando por dónde se cruza el arroyo.' },
  { id: 'hoja', kind: 'hallazgo', biomes: ['golden'], title: 'Hoja entera', text: 'Perfecta y del tamaño de tu mano. La guardas entre las páginas del diario.' },
  { id: 'musgo', kind: 'campamento', biomes: ['golden', 'forest'], title: 'Cama de musgo', text: 'Te sientas un momento. Cuando abres los ojos ya es por la mañana.' },

  // Río y cañones
  { id: 'barquera', kind: 'atajo', biomes: ['river'], title: 'La barquera', text: 'Te lleva un trecho y no quiere dinero: quiere saber qué hay río arriba.' },
  { id: 'bruma', kind: 'clima', biomes: ['river', 'canyon'], weather: 'mist', title: 'Bruma del río', text: 'Oyes remos cerca, pero no ves ninguna barca.' },
  { id: 'nutria', kind: 'encuentro', biomes: ['river', 'canyon'], title: 'Una nutria curiosa', text: 'Te sigue por la orilla con una piedra en las patas. No la suelta por nada.' },
  { id: 'botella', kind: 'hallazgo', biomes: ['river', 'canyon'], title: 'Mensaje en una botella', text: 'La tinta se ha corrido y solo se lee una palabra: «casi».' },
  { id: 'eco', kind: 'encuentro', biomes: ['canyon', 'crags'], title: 'El eco educado', text: 'Le das los buenos días y te los devuelve. Le das las gracias y también.' },

  // Roca
  { id: 'flecha', kind: 'atajo', biomes: ['crags'], title: 'Una flecha de tiza', text: 'Señala a la izquierda. Alguien la tachó y dibujó otra hacia la derecha.' },
  { id: 'balcon', kind: 'campamento', biomes: ['crags', 'stairs'], title: 'Balcón de piedra', text: 'Cabes de lado. Las vistas compensan que no puedas darte la vuelta.' },
  { id: 'fosil', kind: 'hallazgo', biomes: ['crags', 'canyon'], title: 'Una caracola de piedra', text: 'Está a mil metros de altura. Alguna vez, todo esto fue playa.' },

  // Ciénagas
  { id: 'ranas', kind: 'encuentro', biomes: ['marsh'], title: 'Coro de ranas', text: 'Se turnan para que nunca haya silencio. Al tercer día ya distingues las voces.' },
  { id: 'vaho', kind: 'clima', biomes: ['marsh'], weather: 'mist', title: 'Vaho espeso', text: 'El farol dibuja una esfera de luz a tu alrededor. Fuera de ella no hay nada.' },
  { id: 'garza', kind: 'atajo', biomes: ['marsh'], title: 'Los pasos de la garza', text: 'Pisas donde pisa ella y no te hundes ni una vez.' },

  // Jardín salvaje
  { id: 'higos', kind: 'hallazgo', biomes: ['garden'], title: 'Higos maduros', text: 'Te comes cuatro, guardas seis y vuelves a por dos más.' },
  { id: 'siesta', kind: 'campamento', biomes: ['garden'], title: 'Siesta a la sombra', text: 'Chicharras, un muro fresco y el sombrero sobre la cara. El camino puede esperar.' },
  { id: 'gato', kind: 'encuentro', biomes: ['garden'], title: 'El gato del olivo', text: 'Ocupa la única rama con sombra. No parece dispuesto a compartirla.' },

  // Escalera y ceniza
  { id: 'aliento', kind: 'encuentro', biomes: ['stairs'], title: 'El descansillo', text: 'Alguien talló un banco a media subida. Le das las gracias en voz alta.' },
  { id: 'ceniza', kind: 'clima', biomes: ['ash'], weather: 'mist', title: 'Nieve gris', text: 'Cae ceniza sin hacer ruido. Te cubres la boca con el pañuelo y sigues.' },
  { id: 'brote', kind: 'hallazgo', biomes: ['ash'], title: 'Un brote verde', text: 'Dos hojas en mitad de la ceniza. Le echas el último trago de agua.' },
  { id: 'tibia', kind: 'campamento', biomes: ['ash'], title: 'Suelo tibio', text: 'Por primera vez en semanas no necesitas hoguera. La tierra ya está caliente.' },
];

const OPEN_AIR = (biome: BiomeId) => biome !== 'cave' && biome !== 'stairs';
/** En un paisaje sin agua que caiga ni niebla, estos sucesos no pegan. */
const GENERIC_EXCLUDED: Partial<Record<BiomeId, string[]>> = {
  ash: ['grillos', 'desvio', 'chaparron', 'llovizna', 'niebla', 'silbato', 'cabras', 'hoguera'],
  snow: ['grillos', 'desvio', 'chaparron', 'llovizna'],
  crags: ['desvio', 'carreta'],
  marsh: ['carreta', 'cabras', 'hoguera'],
};

const FIRST_KM = 5;
const MIN_GAP = 13;
const GAP_RANGE = 12;
const NO_REPEAT = 14;

let cache: { seed: number; events: TrailEvent[] } | null = null;

/** Reparte los sucesos por toda la ruta. Con la misma semilla salen siempre los mismos. */
export function planEvents(seed: number): TrailEvent[] {
  if (cache?.seed === seed) return cache.events;

  const events: TrailEvent[] = [];
  const recent: string[] = [];
  let km = FIRST_KM + hash(0, seed) * 4;

  for (let i = 0; km < ROUTE_KM - 4; i += 1) {
    const biome = stageAt(km).id;
    const excluded = GENERIC_EXCLUDED[biome] ?? [];
    const candidates = POOL.filter((t) => (t.biomes ? t.biomes.includes(biome) : OPEN_AIR(biome) && !excluded.includes(t.id)));
    const fresh = candidates.filter((t) => !recent.includes(t.id));
    const pool = fresh.length ? fresh : candidates;
    // Los sucesos propios de cada paisaje pesan el triple que los genéricos.
    const weighted = pool.flatMap((t) => (t.biomes ? [t, t, t] : [t]));
    const { biomes: _biomes, ...template } = weighted[Math.floor(hash(i, seed + 7) * weighted.length)];

    recent.push(template.id);
    if (recent.length > NO_REPEAT) recent.shift();

    // Que no coincida con la llegada a un lugar.
    const clash = PLACES.some((p) => Math.abs(p.km - km) < 1.5);
    events.push({ ...template, key: `${template.id}-${i}`, km: Math.round((clash ? km + 3 : km) * 10) / 10 });
    km += MIN_GAP + hash(i, seed + 13) * GAP_RANGE;
  }

  cache = { seed, events };
  return events;
}

export function livedEvents(log: DayLog, strideCm: number, startDate: DateKey, seed: number): LivedEvent[] {
  const plan = planEvents(seed);
  const dates = datesAtKm(log, strideCm, startDate, plan.map((e) => e.km));
  return plan.flatMap((event, i) => (dates[i] ? [{ ...event, date: dates[i] }] : []));
}
