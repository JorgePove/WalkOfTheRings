import { SITES, type SiteId } from './atlas';
import type { DateKey } from './dates';
import type { Weather } from './events';
import { travelerById, type TravelerId } from './fellowship';
import type { Point } from './geometry';
import { datesAtKm, type DayLog } from './journey';

/** La Comunidad y otros personajes que solo aparecen en los sucesos. */
export type CastId = TravelerId | 'arwen' | 'galadriel' | 'saruman' | 'barbol' | 'gollum' | 'nazgul';

const OTHERS: Record<Exclude<CastId, TravelerId>, string> = { arwen: 'Arwen', galadriel: 'Galadriel', saruman: 'Saruman', barbol: 'Bárbol', gollum: 'Gollum', nazgul: 'los Nazgûl' };
export const castName = (id: CastId): string => (id in OTHERS ? OTHERS[id as keyof typeof OTHERS] : travelerById(id as TravelerId).name);

/**
 * Lo que pasa en la historia en cada punto de la ruta, según las películas.
 *
 * Son resúmenes escritos para esta app: no hay frases ni diálogos copiados.
 * Los kilómetros son aproximados; en docs/RUTA.md se explica de dónde salen.
 */
export interface StoryEvent {
  id: string;
  km: number;
  title: string;
  text: string;
  /** Quién sale, empezando por quien más pesa en la escena. */
  who: CastId[];
  /** Hora y tiempo que hace en la ilustración. */
  scene: [hour: number, weather: Weather];
  /** Ocurre en otro sitio, mientras Frodo pasa por aquí. */
  elsewhere?: { name: string; at: Point };
}

export interface LivedStory {
  story: StoryEvent;
  date: DateKey;
}

const COMPANY: TravelerId[] = ['frodo', 'gandalf', 'aragorn', 'legolas', 'gimli', 'boromir', 'merry', 'pippin'];
const HUNTERS: TravelerId[] = ['aragorn', 'legolas', 'gimli'];

const here = (id: string, km: number, scene: StoryEvent['scene'], title: string, text: string, who: CastId[] = ['frodo']): StoryEvent => ({ id, km, title, text, who, scene });
/** Cómo se dice el sitio detrás de «en». */
const WHERE: Partial<Record<SiteId, string>> = { helm: 'el Abismo de Helm', sagrario: 'el Sagrario', puertanegra: 'la Puerta Negra' };

const elsewhere = (id: string, km: number, site: SiteId | { name: string; at: Point }, title: string, text: string, who: CastId[]): StoryEvent => ({
  id,
  km,
  title,
  text,
  who,
  scene: [12, 'clear'],
  elsewhere: typeof site === 'string' ? { name: WHERE[site] ?? SITES[site].name, at: SITES[site].at } : site,
});

export const STORY: StoryEvent[] = [
  // La Comarca
  here('herencia', 0, [20.4, 'clear'], 'La herencia de Bilbo', 'Bilbo desaparece en plena fiesta de cumpleaños y le deja a Frodo un anillo de oro. Gandalf tarda años en confirmar lo que se temía: es el Anillo de Sauron, y hay que sacarlo de la Comarca.', ['frodo', 'gandalf']),
  here('maizal', 33, [11, 'clear'], 'Más lejos que nunca', 'En mitad de un maizal, Sam cae en la cuenta de que jamás ha estado tan lejos de casa. Frodo lo anima, y siguen los dos.'),
  here('verduras', 62, [16.5, 'clear'], 'Choque entre el maíz', 'Merry y Pippin salen corriendo de un huerto con los brazos llenos de verdura robada y se llevan por delante a Frodo y a Sam. Desde hoy son cuatro.', ['frodo', 'merry', 'pippin']),
  here('jinete', 71, [19.3, 'mist'], 'El primer Jinete Negro', 'Se esconden bajo las raíces de un árbol justo a tiempo. El Nazgûl desmonta, olfatea el aire, y el Anillo tira de la mano de Frodo. Esta vez pasa de largo.', ['nazgul', 'frodo', 'merry', 'pippin']),
  here('balsa', 115, [22, 'mist'], 'La balsa de Gamoburgo', 'Los Jinetes los persiguen hasta el embarcadero. Frodo salta a la balsa en el último momento y los caballos se quedan en la orilla. El puente más cercano está lejos.', ['nazgul', 'frodo', 'merry', 'pippin']),
  // Camino de Bree
  here('bosque-viejo', 125, [10, 'mist'], 'Lo que la película se salta', 'En los libros, el camino sigue por el Bosque Viejo. Allí hay un sauce que atrapa hobbits y una casa donde vive Tom Bombadil, que canta más de lo que habla.', ['frodo', 'merry', 'pippin']),
  elsewhere('saruman', 155, 'isengard', 'La traición de Saruman', 'Gandalf llega a Isengard en busca de consejo y descubre que Saruman se ha cambiado de bando. Pierde el duelo y acaba preso en lo alto de la torre.', ['saruman', 'gandalf']),
  here('poney', 215, [22.4, 'rain'], 'Una noche en El Poney Pisador', 'Gandalf no está. A Frodo se le escurre el Anillo en plena taberna y desaparece delante de todos. Un montaraz al que llaman Trancos los esconde: esa noche, los Nazgûl acuchillan camas vacías.', ['aragorn', 'frodo', 'merry', 'pippin', 'nazgul']),
  here('moscagua', 300, [8.5, 'mist'], 'Mosquitos y ningún desayuno', 'Trancos los lleva por los pantanos de Moscagua para despistar a los Nazgûl. Hay mosquitos de sobra y un solo desayuno al día, y Pippin no sabe qué le parece peor.', ['frodo', 'aragorn', 'merry', 'pippin']),
  here('ataque', 385, [22.8, 'clear'], 'Nazgûl en la cima', 'Una hoguera los delata y los Nazgûl suben a por ellos. Frodo se pone el Anillo, y el Rey Brujo lo hiere en el hombro. Trancos los ahuyenta con fuego, pero la herida es grave.', ['nazgul', 'frodo', 'aragorn', 'merry', 'pippin']),
  elsewhere('aguila', 462, 'isengard', 'Un salto desde la torre', 'Una polilla lleva el aviso y un águila enorme acude a la llamada. Gandalf salta desde lo alto de Isengard y cae sobre su lomo.', ['gandalf']),
  here('trolls', 632, [17.4, 'clear'], 'Tres trolls de piedra', 'Acampan junto a los trolls que quisieron comerse a Bilbo y se convirtieron en piedra al salir el sol. Frodo empeora, y Trancos busca una hierba que frene el veneno.', ['frodo', 'aragorn', 'merry', 'pippin']),
  here('arwen', 652, [23, 'mist'], 'Arwen sale a su encuentro', 'Arwen los encuentra en plena noche. A Frodo le queda poco tiempo, así que lo sube a su caballo y galopa sola hacia el río, con los nueve Nazgûl detrás.', ['arwen', 'frodo', 'aragorn', 'merry', 'pippin']),
  here('vado', 722, [8.2, 'clear'], 'El vado del Bruinen', 'Arwen cruza el agua y planta cara a los Nazgûl. El río se levanta, con forma de caballos de espuma, y los arrastra corriente abajo.', ['arwen', 'frodo', 'nazgul']),
  // De Rivendel a Moria
  here('concilio', 735, [10.5, 'clear'], 'El Concilio de Elrond', 'Frodo despierta a salvo y se reencuentra con Gandalf y con Bilbo. El Concilio decide destruir el Anillo, nadie se pone de acuerdo sobre quién debe llevarlo, y Frodo se ofrece. Otros ocho van con él: nace la Comunidad.', COMPANY),
  here('partida', 752, [8, 'snow'], 'Nueve en camino', 'Salen de Rivendel en pleno invierno. Frodo lleva escondida bajo la ropa una cota de mithril, regalo de Bilbo. Pesa como una pluma y vale más que la Comarca entera.', COMPANY),
  elsewhere('fraguas', 912, 'isengard', 'Las fraguas de Isengard', 'Saruman ha talado los árboles de Isengard para alimentar sus hornos. De los fosos sale una raza nueva de orcos, más grande y más rápida, que no le teme al sol: los Uruk-hai.', ['saruman']),
  here('espias', 1088, [13, 'clear'], 'Espías en el cielo', 'Boromir enseña a manejar la espada a Merry y a Pippin cuando una bandada negra cruza el cielo contra el viento. Son espías de Saruman. El camino del sur está vigilado y solo queda la montaña.', COMPANY),
  here('caradhras', 1232, [12, 'snow'], 'Caradhras cierra el paso', 'Saruman hace caer aludes sobre la montaña. Los hobbits se hunden en la nieve, y Frodo tiene que elegir: irán por debajo, por las minas de Moria.', COMPANY),
  here('puertas', 1285, [21.6, 'clear'], 'La puerta y el acertijo', 'La puerta de Moria pide una palabra y Gandalf las prueba casi todas. Era la más sencilla: «amigo», en élfico. Algo con tentáculos sale del lago y la entrada se derrumba a su espalda.', COMPANY),
  here('balin', 1318, [12, 'clear'], 'La tumba de Balin', 'Gimli encuentra la tumba de su primo. Pippin hace ruido donde no debe, unos tambores responden desde abajo y un troll echa la puerta abajo. La cota de mithril le salva la vida a Frodo.', COMPANY),
  here('puente', 1342, [15, 'clear'], 'El puente de Khazad-dûm', 'Gandalf se planta en mitad del puente para cortarle el paso al Balrog. El puente se rompe, el Balrog cae y lo arrastra con él. Los demás salen a la luz sin su guía.', COMPANY),
  // Lothlórien y el Anduin
  here('espejo', 1480, [22.6, 'clear'], 'El espejo de Galadriel', 'Galadriel le enseña a Frodo lo que ocurrirá si fracasa. Él le ofrece el Anillo. Ella imagina lo que podría hacer con él, y lo rechaza.', ['galadriel', 'frodo']),
  here('regalos', 1497, [8.8, 'mist'], 'Los regalos de despedida', 'Se van en tres barcas, con capas élficas, pan de lembas y un regalo para cada uno. El de Frodo es un frasco con la luz de una estrella.', ['galadriel', 'frodo', ...HUNTERS, 'boromir', 'merry', 'pippin']),
  here('tronco', 1640, [22, 'clear'], 'Un tronco con ojos', 'Algo los sigue río abajo, agarrado a un tronco. Aragorn lo sabe desde Moria: es Gollum.', ['gollum', 'aragorn', 'frodo']),
  elsewhere('uruks', 1768, { name: 'la orilla del Anduin', at: [588, 352] }, 'La mano blanca', 'Los Uruk-hai de Saruman corren por la orilla día y noche, con una mano blanca pintada en la cara. Tienen orden de llevarse vivos a los hobbits.', ['saruman']),
  here('discusion', 1925, [20.8, 'clear'], 'Voces en la orilla', 'Boromir insiste en ir a Minas Tirith, donde les darían refuerzos. Aragorn se niega a acercar el Anillo a la ciudad. Los dos creen tener razón, y el grupo empieza a resquebrajarse.', ['boromir', 'aragorn']),
  here('argonath', 2080, [11, 'clear'], 'Los reyes de piedra', 'El río pasa entre los Argonath, dos reyes tallados en la roca con la mano en alto. Aragorn mira a sus antepasados desde abajo y nadie dice nada.', ['frodo', ...HUNTERS, 'boromir', 'merry', 'pippin']),
  here('ruptura', 2105, [12.5, 'clear'], 'La Comunidad se rompe', 'Boromir intenta quitarle el Anillo a Frodo y se arrepiente al momento. Muere defendiendo a Merry y a Pippin, pero los Uruk-hai se los llevan. Frodo cruza el río para seguir solo, y Sam se tira al agua detrás de él.', ['frodo', ...HUNTERS, 'boromir', 'merry', 'pippin']),
  // Hacia Mordor
  elsewhere('cazadores', 2168, { name: 'las llanuras de Rohan', at: [548, 408] }, 'Tres cazadores', 'Aragorn, Legolas y Gimli corren por Rohan tras los Uruk-hai, casi sin dormir. Gimli va el último y lo niega.', HUNTERS),
  here('gollum', 2225, [23, 'clear'], 'Gollum', 'Baja de noche por la pared de roca, a por el Anillo. Pierde la pelea y jura que los guiará hasta la Puerta Negra. Sam no se fía ni un poco.', ['gollum', 'frodo']),
  elsewhere('barbol', 2268, 'fangorn', 'El árbol que abre los ojos', 'Los jinetes de Rohan atacan a los Uruk-hai, y Merry y Pippin escapan al bosque de Fangorn. Se suben a un árbol para esconderse. El árbol se llama Bárbol y tiene preguntas.', ['barbol', 'merry', 'pippin']),
  elsewhere('blanco', 2342, 'fangorn', 'Vuelve Gandalf', 'Aragorn, Legolas y Gimli siguen el rastro hasta Fangorn y encuentran a un anciano vestido de blanco. Es Gandalf: venció al Balrog, le costó la vida, y ha regresado para terminar el trabajo.', [...HUNTERS, 'gandalf']),
  here('luces', 2360, [21.8, 'mist'], 'Las luces de los muertos', 'Bajo el agua hay rostros de una batalla antigua, y unas velas que invitan a seguirlas. Frodo las sigue y cae. Quien lo saca es Gollum.', ['gollum', 'frodo']),
  elsewhere('theoden', 2380, 'edoras', 'El rey despierta', 'En Edoras, Gandalf libra a Théoden del hechizo de Saruman. Éowyn recupera a su tío, y Rohan, a su rey.', [...HUNTERS, 'gandalf']),
  elsewhere('helm', 2404, 'helm', 'La noche del Abismo de Helm', 'Diez mil Uruk-hai asaltan una fortaleza con muy pocos defensores. Cuando todo está perdido, sale el sol y Gandalf aparece en lo alto de la ladera con los jinetes de Éomer.', [...HUNTERS, 'gandalf']),
  here('puerta-negra', 2418, [7.6, 'clear'], 'La Puerta Negra', 'Llegan a la entrada de Mordor justo cuando se abre para dejar pasar a un ejército. Por ahí es imposible. Gollum conoce otro camino: una escalera y un túnel.', ['frodo', 'gollum']),
  elsewhere('ents', 2446, 'isengard', 'El bosque echa a andar', 'Merry y Pippin le enseñan a Bárbol lo que Saruman ha hecho con sus árboles. Los Ents marchan sobre Isengard, rompen la presa y lo inundan todo menos la torre.', ['barbol', 'merry', 'pippin']),
  here('estofado', 2456, [13, 'clear'], 'Estofado y olifantes', 'Gollum caza dos conejos y Sam los guisa, para disgusto de Gollum. Ven pasar los primeros olifantes de su vida y, acto seguido, los capturan los hombres de Faramir.', ['frodo', 'gollum']),
  here('estanque', 2468, [22.4, 'clear'], 'El estanque prohibido', 'Gollum pesca donde está prohibido, y Faramir, el hermano de Boromir, podría matarlo por ello. Frodo lo salva con un engaño. Gollum no se lo perdona.', ['gollum', 'frodo']),
  elsewhere('palantir', 2492, 'isengard', 'La piedra que mira', 'Pippin no puede con la curiosidad: coge el palantir de Saruman, y Sauron lo ve a él. Gandalf lo sube a su caballo y se lo lleva al galope a Minas Tirith.', ['pippin', 'gandalf']),
  elsewhere('senderos', 2514, 'sagrario', 'Los Senderos de los Muertos', 'Aragorn entra bajo la montaña con Legolas y Gimli. Allí espera un ejército de fantasmas que faltó a su palabra, y les ofrece la ocasión de cumplirla.', HUNTERS),
  here('osgiliath', 2560, [17, 'mist'], 'Osgiliath', 'Faramir quiere llevarle el Anillo a su padre, hasta que ve lo que hace con Frodo cuando aparece un Nazgûl. Entonces los deja marchar, aunque le puede costar la vida.'),
  elsewhere('almenaras', 2605, 'minastirith', 'Las almenaras', 'Pippin trepa a escondidas y prende la primera almenara de Gondor. El fuego salta de cumbre en cumbre hasta Rohan, y Théoden decide acudir.', ['gandalf', 'pippin', 'merry']),
  here('encrucijada', 2622, [19.5, 'clear'], 'La corona de flores', 'En la encrucijada hay una estatua sin cabeza. La encuentran entre la hierba, con una corona de flores que ha crecido sola, justo cuando le da el último sol del día.', ['frodo', 'gollum']),
  here('ejercito', 2643, [22, 'mist'], 'Se abre Minas Morgul', 'La ciudad se abre y sale un ejército entero, con el Rey Brujo al frente. Los tres se pegan a la roca y empiezan a subir la escalera sin hacer ruido.', ['nazgul', 'frodo', 'gollum']),
  here('migas', 2650, [6.2, 'mist'], 'Las migas', 'Gollum tira el pan que les quedaba y le echa la culpa a Sam. Frodo se lo cree y lo manda a casa. No hay un momento peor en todo el viaje.', ['gollum', 'frodo']),
  here('tunel', 2667, [2, 'clear'], 'El túnel de Ella-Laraña', 'Era una trampa. Frodo corre entre telarañas con la luz de Galadriel en la mano, que es lo único que Ella-Laraña no soporta. Sam vuelve a tiempo de pelear con ella, pero no de evitar la picadura.', ['frodo', 'gollum']),
  here('torre', 2675, [6.8, 'clear'], 'Sam sube a la torre', 'Los orcos se llevan a Frodo dormido y se matan entre ellos por la cota de mithril. Sam sube solo, lo suelta y le devuelve el Anillo, que había guardado él.'),
  // Mordor
  elsewhere('pelennor', 2692, 'minastirith', 'Los campos del Pelennor', 'Rohan carga al amanecer ante Minas Tirith. Éowyn y Merry acaban con el Rey Brujo, y Aragorn llega por el río en los barcos del enemigo, con un ejército de muertos a bordo.', COMPANY.filter((id) => id !== 'frodo' && id !== 'boromir')),
  here('disfraz', 2740, [14, 'clear'], 'Disfrazados de orcos', 'Se ponen armaduras de orco para cruzar Gorgoroth y les sale demasiado bien: los obligan a desfilar con el ejército. Fingen una pelea y se escabullen.'),
  here('estrella', 2786, [23, 'clear'], 'Una estrella', 'Las nubes se abren un momento y Sam ve brillar una estrella. Le basta para dormir tranquilo por primera vez en días.'),
  elsewhere('senuelo', 2836, 'puertanegra', 'El señuelo', 'Aragorn lleva a los pocos que quedan contra la Puerta Negra. No esperan ganar: quieren que Sauron mire hacia ellos, y no hacia el volcán.', COMPANY.filter((id) => id !== 'frodo' && id !== 'boromir')),
  here('sam', 2852, [11, 'clear'], 'La espalda de Sam', 'A Frodo se le doblan las piernas al pie del volcán. Sam se lo carga a la espalda y empieza a subir.'),
  here('final', 2863, [18.8, 'clear'], 'El fin del Anillo', 'En el último momento, Frodo decide quedárselo. Gollum se lo arranca de un mordisco, lo celebra demasiado cerca del borde y cae con él a la lava. Mordor se derrumba, y las águilas llegan a por los dos hobbits.', ['frodo', 'gollum', 'gandalf']),
];

const KMS = STORY.map((s) => s.km);

/** Sucesos por los que ya se ha pasado, con su fecha. El del kilómetro 0 se vive al salir. */
export function livedStories(log: DayLog, strideCm: number, startDate: DateKey): LivedStory[] {
  const dates = datesAtKm(log, strideCm, startDate, KMS);
  return STORY.flatMap((story, i) => {
    const date = story.km === 0 ? startDate : dates[i];
    return date ? [{ story, date }] : [];
  });
}

export const nextStory = (km: number): StoryEvent | null => STORY.find((s) => s.km > km) ?? null;
