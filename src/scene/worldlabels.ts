import { SITES } from '../domain/atlas';
import type { Point } from '../domain/geometry';

export interface MapLabel {
  id: string;
  text: string;
  at: Point;
  kind: 'realm' | 'land' | 'range' | 'water' | 'sea' | 'site';
  /** Píxeles por milla a partir de los que se enseña. */
  from: number;
  /** Quién gana el sitio cuando dos rótulos chocan: menos es más importante. */
  rank: number;
  /** Giro en grados. */
  turn?: number;
}

const label = (kind: MapLabel['kind'], text: string, x: number, y: number, from: number, rank: number, turn?: number): MapLabel => ({
  id: `${kind}-${text}`,
  text,
  at: [x, y],
  kind,
  from,
  rank,
  turn,
});

const site = (id: keyof typeof SITES, from: number, rank: number): MapLabel => ({ id, text: SITES[id].name, at: SITES[id].at, kind: 'site', from, rank });

export const LABELS: MapLabel[] = [
  label('realm', 'La Comarca', -2, 56, 0, 20),
  label('realm', 'Rohan', 516, 440, 0, 22),
  label('realm', 'Gondor', 596, 668, 0, 21),
  label('realm', 'Mordor', 862, 692, 0, 10),
  label('realm', 'Eriador', 196, 120, 0, 34),
  label('realm', 'Rhovanion', 878, 60, 0, 36),
  label('realm', 'Harad', 930, 900, 0, 46),
  label('land', 'Bosque Negro', 644, 14, 0, 24),
  label('land', 'Fangorn', 428, 372, 0.55, 30),
  label('land', 'Lindon', -238, 28, 0.7, 60),
  label('land', 'Rhûn', 1096, 316, 0.45, 56),
  label('land', 'Angmar', 372, -196, 0.6, 52),
  label('land', 'Forochel', 60, -330, 0.5, 58),
  label('land', 'Minhiriath', 72, 262, 0.9, 72),
  label('land', 'Enedwaith', 196, 424, 0.9, 73),
  label('land', 'Acebeda', 332, 168, 1, 64),
  label('land', 'Dunland', 312, 322, 1, 66),
  label('land', 'Tierras Pardas', 640, 286, 0.8, 63),
  label('land', 'Ithilien', 738, 648, 1.15, 62),
  label('land', 'Emyn Muil', 692, 380, 1.15, 65),
  label('land', 'Belfalas', 574, 724, 1.2, 74),
  label('range', 'Montañas Nubladas', 443, -58, 0.55, 40, 88),
  label('range', 'Montañas Blancas', 448, 574, 0.55, 42, 8),
  label('range', 'Montañas Azules', -196, -150, 0.75, 70, -68),
  label('range', 'Montañas Grises', 620, -270, 0.7, 68),
  label('range', 'Montañas de Ceniza', 950, 490, 0.8, 67),
  label('range', 'Montañas de la Sombra', 930, 790, 0.8, 69),
  label('range', 'Colinas de Hierro', 956, -192, 0.7, 71),
  label('sea', 'El Gran Mar', -160, 520, 0, 44),
  label('sea', 'Bahía de Belfalas', 392, 782, 0.5, 50),
  label('water', 'Mar de Rhûn', 1098, 146, 0.62, 54),
  label('water', 'Mar de Núrnen', 960, 692, 0.95, 61),
  label('water', 'Anduin', 494, -20, 0.75, 59, 88),
  label('water', 'Brandivino', 13, 150, 0.95, 75, -76),
  label('water', 'Aguada Gris', 160, 312, 0.95, 76, -58),
  label('water', 'Entaguas', 566, 482, 1.3, 77, 8),
  label('water', 'Lago Evendim', 2, -86, 1.3, 78),
  site('minastirith', 0, 12),
  site('isengard', 0.55, 26),
  site('edoras', 0.55, 28),
  site('helm', 0.75, 32),
  site('puertos', 0.55, 38),
  site('erebor', 0.45, 35),
  site('puertanegra', 0.8, 33),
  site('baraddur', 0.62, 31),
  site('dolguldur', 0.7, 48),
  site('bosquenegro', 1.05, 57),
  site('esgaroth', 1.25, 58),
  site('pelargir', 0.75, 47),
  site('dolamroth', 0.75, 49),
  site('osgiliath', 1.6, 45),
  site('sagrario', 1.9, 53),
  site('erech', 1, 55),
  site('tharbad', 0.8, 51),
  site('carndum', 0.8, 52),
  site('fornost', 0.9, 53),
];
