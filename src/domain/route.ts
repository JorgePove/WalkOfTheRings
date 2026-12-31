/**
 * La ruta: 2.863 km en 15 etapas.
 *
 * Los lugares conocidos (`kind: 'place'`) llevan distancias aproximadas, contrastadas en docs/RUTA.md.
 * Las etapas, los puntos de paso (`kind: 'waypoint'`) y todos los textos son originales de este proyecto.
 */

export type BiomeId =
  | 'hills'
  | 'forest'
  | 'moor'
  | 'pines'
  | 'holly'
  | 'snow'
  | 'cave'
  | 'golden'
  | 'river'
  | 'canyon'
  | 'crags'
  | 'marsh'
  | 'garden'
  | 'stairs'
  | 'ash';

export interface Stage {
  id: BiomeId;
  name: string;
  from: number;
  to: number;
}

export interface Place {
  id: string;
  name: string;
  km: number;
  kind: 'place' | 'waypoint';
  text: string;
  /** Está en un límite y su texto habla de la etapa que empieza, no de la que acaba. */
  ahead?: true;
}

export const ROUTE_KM = 2863;

export const STAGES: Stage[] = [
  { id: 'hills', name: 'Colinas verdes', from: 0, to: 115 },
  { id: 'forest', name: 'Espesura y niebla', from: 115, to: 215 },
  { id: 'moor', name: 'Los páramos', from: 215, to: 385 },
  { id: 'pines', name: 'Pinares y barrancos', from: 385, to: 735 },
  { id: 'holly', name: 'Tierra de acebos', from: 735, to: 1130 },
  { id: 'snow', name: 'El paso helado', from: 1130, to: 1285 },
  { id: 'cave', name: 'Las salas profundas', from: 1285, to: 1350 },
  { id: 'golden', name: 'El bosque dorado', from: 1350, to: 1480 },
  { id: 'river', name: 'Orillas del gran río', from: 1480, to: 1800 },
  { id: 'canyon', name: 'Cañones y rápidos', from: 1800, to: 2105 },
  { id: 'crags', name: 'Laberinto de roca', from: 2105, to: 2290 },
  { id: 'marsh', name: 'Las ciénagas', from: 2290, to: 2430 },
  { id: 'garden', name: 'El jardín salvaje', from: 2430, to: 2640 },
  { id: 'stairs', name: 'La escalera oscura', from: 2640, to: 2675 },
  { id: 'ash', name: 'La llanura de ceniza', from: 2675, to: ROUTE_KM },
];

const place = (id: string, name: string, km: number, text: string): Place => ({ id, name, km, kind: 'place', text });
const waypoint = (id: string, name: string, km: number, text: string): Place => ({ id, name, km, kind: 'waypoint', text });

export const PLACES: Place[] = [
  // Colinas verdes
  place('hobbiton', 'Hobbiton', 0, 'El punto de partida. Huele a pan y a hierba recién cortada, y el camino empieza justo donde acaba la última valla.'),
  waypoint('roble', 'El roble de cuatro ramas', 22, 'Cuatro ramas, cuatro caminos posibles. El tuyo es el que baja hacia el este.'),
  waypoint('molino', 'Molino de la Loma', 48, 'Las aspas giran despacio aunque no haya viento. Quien lleva el molino saluda sin preguntar adónde vas.'),
  waypoint('espantapajaros', 'Campo de los espantapájaros', 82, 'Siete espantapájaros con siete sombreros distintos. Los cuervos se posan en todos.'),
  place('gamoburgo', 'Gamoburgo', 115, 'El río corta el camino y hay que cruzarlo en balsa. En la otra orilla se acaban los campos y empiezan los árboles.'),
  // Espesura y niebla
  waypoint('zarzas', 'La puerta de zarzas', 134, 'Un hueco entre dos zarzas más altas que tú. A partir de aquí, el bosque decide por dónde se va.'),
  waypoint('claro', 'El claro redondo', 168, 'Un círculo de hierba sin un solo árbol. A mediodía, el sol entra justo hasta el centro.'),
  waypoint('hojas', 'Arroyo de las hojas', 193, 'Baja tan lento que las hojas caídas van a tu paso.'),
  place('bree', 'Bree', 215, 'Un pueblo en un cruce de caminos, con faroles encendidos y gente de paso. Buen sitio para secar las botas.'),
  // Los páramos
  waypoint('cerca', 'La última cerca', 243, 'La última cerca de la última granja. Más allá solo hay brezo y cielo.'),
  waypoint('brezo', 'Mar de brezo', 287, 'El páramo florece en morado hasta donde alcanza la vista. Caminar por aquí es como vadear.'),
  waypoint('menhires', 'Los tres menhires', 336, 'Tres piedras en pie y una cuarta tumbada. Alguien dejó encima una moneda. Mejor que siga ahí.'),
  place('cima', 'Cima de los Vientos', 385, 'Una colina solitaria con restos de piedra en lo alto. Desde arriba se ve todo lo andado y muy poco de lo que falta.'),
  // Pinares y barrancos
  waypoint('derrumbe', 'Camino cortado', 430, 'Un desprendimiento tapa la senda. Rodearlo lleva media jornada, pero las vistas lo valen.'),
  waypoint('cuerda', 'Puente de cuerda', 490, 'Cincuenta tablones y dos cuerdas. No mires abajo hasta el tablón veintiséis.'),
  waypoint('poza', 'La poza verde', 548, 'Agua clara, fría y sin fondo a la vista. Meter los pies duele un minuto y alivia dos días.'),
  waypoint('rayo', 'El pino del rayo', 610, 'Un rayo lo partió en dos, y las dos mitades siguieron creciendo.'),
  waypoint('helechos', 'Cascada de los helechos', 675, 'El sendero pasa por detrás del agua. Al salir, todo huele distinto.'),
  place('rivendel', 'Rivendel', 735, 'El valle aparece de golpe, entre pinos y agua que cae. Es el lugar perfecto para descansar antes de la parte dura.'),
  // Tierra de acebos
  waypoint('mirador', 'Mirador del sur', 790, 'El valle queda atrás y las montañas se ponen a tu izquierda. Van a acompañarte muchos días.'),
  waypoint('acebo', 'El acebo solitario', 850, 'Rojo y verde en mitad de la nada. Los pájaros se turnan para defenderlo.'),
  waypoint('calzada', 'La calzada antigua', 915, 'Losas gastadas entre la hierba. Quien las puso quería que durasen más que su nombre.'),
  waypoint('granero', 'Granero sin techo', 980, 'Cuatro paredes y un cuadrado de estrellas. Es el mejor techo que has tenido en semanas.'),
  waypoint('vado', 'Vado de los cantos', 1045, 'Hay que elegir bien cada piedra. La séptima se mueve.'),
  waypoint('puerto', 'Pie del puerto', 1130, 'Se acaba lo llano. Arriba, el viento ya levanta nieve.'),
  // El paso helado
  waypoint('refugio', 'Refugio de pastores', 1168, 'Una cabaña baja, leña seca y una norma escrita en la puerta: deja más leña de la que gastes.'),
  waypoint('collado', 'El collado blanco', 1215, 'El punto más alto hasta ahora. El silencio pesa más que la mochila.'),
  waypoint('laguna', 'Laguna de hielo', 1252, 'La superficie cruje cuando le da el sol. Mejor por la orilla.'),
  { ...place('moria', 'Moria', 1285, 'El camino se mete en la montaña. Enciende el farol: durante los próximos días no habrá cielo.'), ahead: true },
  // Las salas profundas
  waypoint('ecos', 'Galería de los ecos', 1306, 'Cada palabra vuelve tres veces, y la última no suena del todo a ti.'),
  waypoint('lago', 'El lago sin orillas', 1328, 'La luz del farol no llega al otro lado. El agua está tan quieta que parece suelo.'),
  { ...waypoint('salida', 'La salida del este', 1350, 'Primero un punto blanco, luego una puerta, luego el cielo. Qué grande es el cielo.'), ahead: true },
  // El bosque dorado
  waypoint('templada', 'La fuente templada', 1392, 'Agua tibia en mitad del bosque. Nadie sabe de dónde sale el calor.'),
  waypoint('lluvia', 'Lluvia de hojas', 1438, 'Caen todo el año y nunca se acaban. A mediodía parece que nieva oro.'),
  place('lothlorien', 'Lothlórien', 1480, 'Troncos claros y copas amarillas. El suelo está tan blando que los pasos no suenan.'),
  // Orillas del gran río
  waypoint('embarcadero', 'El embarcadero viejo', 1535, 'Un muelle de madera, dos barcas y nadie que las lleve.'),
  waypoint('garzas', 'Isla de las garzas', 1600, 'Cientos de garzas levantan el vuelo a la vez. Por un momento no se ve el agua.'),
  waypoint('meandro', 'El meandro lento', 1668, 'El río da un rodeo de un día entero para avanzar una hora. Tú puedes atajar.'),
  waypoint('sauces', 'Los sauces gemelos', 1735, 'Se inclinan uno hacia el otro desde orillas opuestas. Les falta un metro para tocarse.'),
  { ...waypoint('boca', 'Boca del cañón', 1800, 'Las orillas se levantan de golpe y el río deja de ser tranquilo.'), ahead: true },
  // Cañones y rápidos
  waypoint('escalones', 'Los escalones de agua', 1862, 'El río baja a saltos. El camino, también.'),
  waypoint('murcielagos', 'Cueva de los murciélagos', 1930, 'Al anochecer salen todos a la vez, como humo.'),
  waypoint('nombres', 'La pared de los nombres', 1995, 'Cientos de viajeros grabaron aquí su nombre. Queda un hueco a tu altura.'),
  waypoint('remanso', 'El remanso', 2055, 'Después del estruendo, un lago liso. Vuelves a oír tus propias botas.'),
  place('amonhen', 'Amon Hen', 2105, 'El río ruge: más abajo hay un salto de agua enorme. Toca dejar la orilla y seguir por tierra.'),
  // Laberinto de roca
  waypoint('bifurcacion', 'La primera bifurcación', 2148, 'Dos pasillos idénticos. Alguien dejó un hilo rojo en el de la derecha.'),
  waypoint('mismo', 'El mismo sitio', 2196, 'Juras que ya has pasado por aquí. El hilo rojo lo confirma.'),
  waypoint('cornisa', 'La cornisa larga', 2245, 'Cien pasos de lado, con la espalda pegada a la piedra.'),
  waypoint('cresta', 'La última cresta', 2290, 'Desde aquí se ve por fin el llano. Brilla demasiado para ser hierba.'),
  // Las ciénagas
  waypoint('pasarela', 'La pasarela hundida', 2325, 'Los tablones están a un palmo bajo el agua. Siguen ahí: solo hay que creérselo.'),
  place('cienaga', 'Ciénaga de los Muertos', 2360, 'Agua quieta, juncos y una niebla que no levanta en todo el día. Pisa donde la hierba sea más alta.'),
  waypoint('pilotes', 'La casa sobre pilotes', 2398, 'No hay nadie, pero la lumbre aún está caliente.'),
  waypoint('firme', 'Tierra firme', 2430, 'El suelo deja de moverse. Tardas un rato en fiarte de él.'),
  // El jardín salvaje
  waypoint('olivar', 'El olivar abandonado', 2476, 'Nadie lo poda desde hace años y da más aceitunas que nunca.'),
  waypoint('azulejos', 'Fuente de los azulejos', 2530, 'Quedan la mitad de los azulejos y toda el agua.'),
  waypoint('tomillo', 'Ladera de tomillo', 2588, 'Cada paso levanta olor a tomillo y a romero. Vas a echarlo de menos.'),
  { ...place('morgul', 'Minas Morgul', 2640, 'Un valle frío y callado. El camino pasa de largo, pegado a la pared, y empieza a subir.'), ahead: true },
  // La escalera oscura
  waypoint('peldano', 'El peldaño mil', 2658, 'Ya no llevas la cuenta. Alguien, antes que tú, sí: hay una marca cada cien.'),
  place('cirith', 'Cirith Ungol', 2675, 'Un paso estrecho entre dos paredes de roca. Al otro lado ya no crece nada.'),
  // La llanura de ceniza
  waypoint('pozo', 'El último pozo', 2715, 'Agua turbia y tibia. Llena la cantimplora igualmente.'),
  waypoint('lava', 'Río de piedra', 2762, 'La lava se enfrió con forma de oleaje. Se camina por encima de las olas.'),
  waypoint('cenizas', 'Campo de cenizas', 2812, 'Tus huellas son las únicas. Cuando te vuelves a mirar, el viento ya las ha borrado.'),
  place('destino', 'Monte del Destino', ROUTE_KM, 'El final del camino. Has cruzado un mundo entero a pie, un paso detrás de otro.'),
];

export function stageIndexAt(km: number): number {
  const index = STAGES.findIndex((stage) => km < stage.to);
  return index === -1 ? STAGES.length - 1 : index;
}

export function stageAt(km: number): Stage {
  return STAGES[stageIndexAt(km)];
}

/** La etapa que ilustra un lugar. */
export function stageIndexOf(place: Place): number {
  const index = stageIndexAt(place.km);
  return index > 0 && STAGES[index].from === place.km && !place.ahead ? index - 1 : index;
}

export function placesOf(stage: Stage): Place[] {
  return PLACES.filter((p) => stageAt(p.km === ROUTE_KM ? p.km - 1 : p.km) === stage);
}
