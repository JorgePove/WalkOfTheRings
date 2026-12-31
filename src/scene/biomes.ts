import type { BiomeId } from '../domain/route';
import type { FloraKind } from './flora';

/** Aspecto de cada etapa. Los colores son los de pleno día: la luz de la hora los transforma. */

export type RidgeShape = 'hills' | 'mountains' | 'mesas' | 'crags';

export interface Ridge {
  shape: RidgeShape;
  color: string;
  /** Altura mínima y máxima, en fracciones de la escena. */
  height: [min: number, max: number];
  /** Separación entre formas, en unidades de escena. */
  spacing: number;
  /** Fracción de la altura cubierta de nieve. */
  snow?: number;
}

export interface Flora {
  kind: FloraKind;
  /** Separación media, en unidades de escena. */
  every: number;
  size: [min: number, max: number];
  color: string;
  accent?: string;
  chance?: number;
}

export interface Biome {
  sky: { tint: string; amount: number; clouds: number };
  /** Bruma entre capas. */
  mist: number;
  far: Ridge;
  mid: Ridge;
  near: Ridge;
  ground: { color: string; path: string; grass: string; flowers?: string[]; paving?: boolean };
  flora: { mid?: Flora[]; near?: Flora[]; ground?: Flora[]; front?: Flora[] };
  water?: { color: string; kind: 'river' | 'rapids' | 'pools' };
  particles?: 'pollen' | 'leaves' | 'snow' | 'embers' | 'fireflies' | 'wisps';
  fields?: boolean;
  indoor?: boolean;
  lava?: boolean;
}

export const BIOMES: Record<BiomeId, Biome> = {
  hills: {
    sky: { tint: '#cfe6ea', amount: 0.05, clouds: 0.6 },
    mist: 0.3,
    far: { shape: 'hills', color: '#5f93ad', height: [0.08, 0.27], spacing: 330 },
    mid: { shape: 'hills', color: '#7fb277', height: [0.08, 0.2], spacing: 340 },
    near: { shape: 'hills', color: '#6ea553', height: [0.05, 0.16], spacing: 380 },
    ground: { color: '#5c9145', path: '#dcbd8e', grass: '#4c7f3a', flowers: ['#f4f0e2', '#f2c14e', '#d9573f'] },
    flora: {
      mid: [{ kind: 'round', every: 44, size: [12, 24], color: '#4f8a50', chance: 0.55 }],
      near: [
        { kind: 'round', every: 92, size: [30, 56], color: '#4c8a45', chance: 0.7 },
        { kind: 'cottage', every: 520, size: [30, 38], color: '#efe3c8', accent: '#a8703f', chance: 0.75 },
      ],
      ground: [
        { kind: 'round', every: 360, size: [130, 190], color: '#4a8a3f', chance: 0.75 },
        { kind: 'fence', every: 420, size: [24, 28], color: '#a98a62', chance: 0.6 },
        { kind: 'bush', every: 210, size: [22, 40], color: '#4f8b41', chance: 0.6 },
      ],
      front: [{ kind: 'grass', every: 70, size: [34, 60], color: '#2f5f33', chance: 0.8 }],
    },
    particles: 'pollen',
    fields: true,
  },
  forest: {
    sky: { tint: '#b7ceb6', amount: 0.3, clouds: 0.3 },
    mist: 0.75,
    far: { shape: 'hills', color: '#5f8f7a', height: [0.18, 0.34], spacing: 380 },
    mid: { shape: 'hills', color: '#4c7f62', height: [0.12, 0.24], spacing: 300 },
    near: { shape: 'hills', color: '#3d6d4d', height: [0.05, 0.12], spacing: 320 },
    ground: { color: '#426c3c', path: '#ab906a', grass: '#335a33', flowers: ['#e9e4d2'] },
    flora: {
      mid: [{ kind: 'round', every: 22, size: [34, 66], color: '#3f7355' }],
      near: [
        { kind: 'round', every: 40, size: [84, 140], color: '#33644a' },
        { kind: 'pine', every: 130, size: [90, 150], color: '#2d594a', chance: 0.6 },
      ],
      ground: [
        { kind: 'trunk', every: 165, size: [600, 700], color: '#5b4b3b', accent: '#2f5c3d', chance: 0.8 },
        { kind: 'fern', every: 74, size: [26, 46], color: '#3f7a43', chance: 0.8 },
      ],
      front: [{ kind: 'fern', every: 84, size: [54, 90], color: '#1f4331', chance: 0.85 }],
    },
    particles: 'fireflies',
  },
  moor: {
    sky: { tint: '#cdd2de', amount: 0.28, clouds: 1 },
    mist: 0.4,
    far: { shape: 'hills', color: '#7682ab', height: [0.1, 0.3], spacing: 340 },
    mid: { shape: 'hills', color: '#8a7599', height: [0.05, 0.24], spacing: 300 },
    near: { shape: 'hills', color: '#857a68', height: [0.04, 0.11], spacing: 420 },
    ground: { color: '#77704c', path: '#c9b692', grass: '#665f3d', flowers: ['#a565a8', '#8d5299', '#c08ac4'] },
    flora: {
      mid: [{ kind: 'ruin', every: 520, size: [26, 36], color: '#6f6880', chance: 0.8 }],
      near: [
        { kind: 'menhir', every: 240, size: [22, 44], color: '#8b8a8f', chance: 0.55 },
        { kind: 'heather', every: 46, size: [10, 18], color: '#7a6a4a', accent: '#9a5f9e' },
      ],
      ground: [
        { kind: 'heather', every: 58, size: [20, 36], color: '#6c6040', accent: '#a35fa6', chance: 0.85 },
        { kind: 'menhir', every: 520, size: [70, 116], color: '#8e8d92', chance: 0.6 },
        { kind: 'rock', every: 260, size: [16, 34], color: '#8b8a8f', chance: 0.6 },
      ],
      front: [{ kind: 'grass', every: 60, size: [40, 70], color: '#4b4430', chance: 0.85 }],
    },
  },
  pines: {
    sky: { tint: '#cfe0e6', amount: 0.12, clouds: 0.6 },
    mist: 0.55,
    far: { shape: 'mountains', color: '#7690a8', height: [0.24, 0.46], spacing: 230, snow: 0.26 },
    mid: { shape: 'mountains', color: '#567f77', height: [0.12, 0.26], spacing: 210 },
    near: { shape: 'hills', color: '#416d58', height: [0.05, 0.14], spacing: 300 },
    ground: { color: '#4f7446', path: '#bda37c', grass: '#3f6340', flowers: ['#f0ead6', '#7fa7d6'] },
    flora: {
      mid: [{ kind: 'pine', every: 20, size: [16, 34], color: '#3f6e63' }],
      near: [{ kind: 'pine', every: 34, size: [54, 104], color: '#2f5f50' }],
      ground: [
        { kind: 'pine', every: 230, size: [210, 320], color: '#2b5a48', chance: 0.8 },
        { kind: 'rock', every: 200, size: [22, 48], color: '#8a8f92', chance: 0.6 },
        { kind: 'fern', every: 130, size: [20, 34], color: '#4a7d49', chance: 0.6 },
      ],
      front: [{ kind: 'pine', every: 330, size: [130, 190], color: '#173a33', chance: 0.6 }],
    },
  },
  holly: {
    sky: { tint: '#e2e4dc', amount: 0.12, clouds: 0.5 },
    mist: 0.4,
    far: { shape: 'mountains', color: '#8390ab', height: [0.26, 0.48], spacing: 250, snow: 0.4 },
    mid: { shape: 'hills', color: '#a89d68', height: [0.08, 0.18], spacing: 380 },
    near: { shape: 'hills', color: '#99934f', height: [0.04, 0.12], spacing: 340 },
    ground: { color: '#8c8a4a', path: '#cfc4a8', grass: '#79763c', flowers: ['#f1e3b0', '#d98b4a'], paving: true },
    flora: {
      mid: [{ kind: 'bush', every: 60, size: [8, 15], color: '#66774a', chance: 0.7 }],
      near: [
        { kind: 'holly', every: 120, size: [30, 56], color: '#3c6340', accent: '#c8372f', chance: 0.75 },
        { kind: 'ruin', every: 760, size: [44, 58], color: '#a49c8c', chance: 0.6 },
      ],
      ground: [
        { kind: 'holly', every: 330, size: [110, 170], color: '#33603c', accent: '#d23b31', chance: 0.75 },
        { kind: 'rock', every: 240, size: [18, 42], color: '#a08f7c', chance: 0.65 },
        { kind: 'bush', every: 170, size: [18, 32], color: '#7d8045', chance: 0.7 },
      ],
      front: [{ kind: 'grass', every: 64, size: [40, 70], color: '#4d4c25', chance: 0.85 }],
    },
  },
  snow: {
    sky: { tint: '#dde7f1', amount: 0.42, clouds: 0.8 },
    mist: 0.6,
    far: { shape: 'mountains', color: '#7d91b0', height: [0.32, 0.58], spacing: 240, snow: 0.8 },
    mid: { shape: 'mountains', color: '#8ea1bb', height: [0.16, 0.32], spacing: 220, snow: 0.72 },
    near: { shape: 'hills', color: '#d5e1ec', height: [0.05, 0.14], spacing: 340 },
    ground: { color: '#eaf1f6', path: '#c6d4e1', grass: '#a9b9c8' },
    flora: {
      near: [{ kind: 'snowpine', every: 110, size: [40, 80], color: '#4d6f73', accent: '#f2f7fa', chance: 0.6 }],
      ground: [
        { kind: 'snowpine', every: 430, size: [170, 250], color: '#3f6266', accent: '#f4f9fc', chance: 0.6 },
        { kind: 'rock', every: 230, size: [24, 60], color: '#78869a', accent: '#f2f7fa', chance: 0.7 },
        { kind: 'post', every: 300, size: [46, 54], color: '#7a5a40', chance: 1 },
      ],
      front: [{ kind: 'rock', every: 360, size: [50, 90], color: '#4e5e74', accent: '#dbe6ef', chance: 0.6 }],
    },
    particles: 'snow',
  },
  cave: {
    sky: { tint: '#141a2b', amount: 1, clouds: 0 },
    mist: 0.3,
    far: { shape: 'crags', color: '#27324c', height: [0.1, 0.2], spacing: 160 },
    mid: { shape: 'crags', color: '#202a41', height: [0.08, 0.16], spacing: 150 },
    near: { shape: 'crags', color: '#1a2236', height: [0.05, 0.12], spacing: 150 },
    ground: { color: '#2d3348', path: '#59607a', grass: '#262c40' },
    flora: {
      ground: [
        { kind: 'crystal', every: 260, size: [30, 64], color: '#3f8f9b', accent: '#9ff0e6', chance: 0.7 },
        { kind: 'rock', every: 190, size: [22, 50], color: '#3d455f', chance: 0.7 },
      ],
      front: [{ kind: 'rock', every: 240, size: [60, 110], color: '#0d1220', chance: 0.7 }],
    },
    indoor: true,
  },
  golden: {
    sky: { tint: '#f6e4ab', amount: 0.36, clouds: 0.25 },
    mist: 0.6,
    far: { shape: 'hills', color: '#b7b083', height: [0.2, 0.34], spacing: 380 },
    mid: { shape: 'hills', color: '#c2a95a', height: [0.1, 0.2], spacing: 320 },
    near: { shape: 'hills', color: '#a89645', height: [0.04, 0.1], spacing: 320 },
    ground: { color: '#a3933f', path: '#dcc790', grass: '#8a7d33', flowers: ['#ffe07a', '#f7c948', '#e8a93a'] },
    flora: {
      mid: [{ kind: 'golden', every: 24, size: [50, 88], color: '#d9b34a', accent: '#cfcabb' }],
      near: [{ kind: 'golden', every: 52, size: [130, 210], color: '#dfb23c', accent: '#d8d4c8' }],
      ground: [
        { kind: 'golden', every: 210, size: [380, 480], color: '#e3b033', accent: '#dedbd0', chance: 0.85 },
        { kind: 'fern', every: 150, size: [18, 32], color: '#a8963a', chance: 0.6 },
      ],
      front: [{ kind: 'fern', every: 110, size: [44, 76], color: '#5f4d1c', chance: 0.7 }],
    },
    particles: 'leaves',
  },
  river: {
    sky: { tint: '#cfe6ea', amount: 0.08, clouds: 0.7 },
    mist: 0.45,
    far: { shape: 'hills', color: '#7fa3b4', height: [0.1, 0.22], spacing: 460 },
    mid: { shape: 'hills', color: '#74a187', height: [0.06, 0.14], spacing: 420 },
    near: { shape: 'hills', color: '#6b9c62', height: [0.03, 0.07], spacing: 460 },
    ground: { color: '#649350', path: '#d6c096', grass: '#4f7f42', flowers: ['#f4f0e2', '#f0c955', '#c9a4d8'] },
    flora: {
      mid: [{ kind: 'poplar', every: 38, size: [16, 34], color: '#5d8f6a', chance: 0.7 }],
      near: [
        { kind: 'round', every: 84, size: [18, 34], color: '#578a54', chance: 0.6 },
        { kind: 'poplar', every: 110, size: [36, 60], color: '#5b9056', chance: 0.6 },
      ],
      ground: [
        { kind: 'willow', every: 440, size: [170, 230], color: '#7da253', chance: 0.8 },
        { kind: 'reeds', every: 96, size: [36, 62], color: '#6f8c46', accent: '#7a4f2d', chance: 0.75 },
      ],
      front: [{ kind: 'reeds', every: 110, size: [70, 110], color: '#2f5230', accent: '#4a3220', chance: 0.7 }],
    },
    water: { color: '#4f93ad', kind: 'river' },
    particles: 'pollen',
  },
  canyon: {
    sky: { tint: '#f1d9bd', amount: 0.16, clouds: 0.4 },
    mist: 0.35,
    far: { shape: 'mesas', color: '#c59a86', height: [0.2, 0.42], spacing: 260 },
    mid: { shape: 'mesas', color: '#bd7c5d', height: [0.16, 0.34], spacing: 230 },
    near: { shape: 'mesas', color: '#a9634a', height: [0.05, 0.16], spacing: 260 },
    ground: { color: '#a8714d', path: '#e2bb8f', grass: '#8a7a45', flowers: ['#f2d16b'] },
    flora: {
      mid: [{ kind: 'bush', every: 80, size: [6, 11], color: '#7a8050', chance: 0.6 }],
      near: [{ kind: 'bush', every: 90, size: [12, 22], color: '#75803f', chance: 0.65 }],
      ground: [
        { kind: 'stonepine', every: 480, size: [130, 180], color: '#6b8443', accent: '#7b5238', chance: 0.7 },
        { kind: 'rock', every: 170, size: [22, 58], color: '#b9785a', chance: 0.75 },
        { kind: 'bush', every: 190, size: [18, 34], color: '#7f8a45', chance: 0.65 },
      ],
      front: [{ kind: 'rock', every: 300, size: [56, 96], color: '#5f3528', chance: 0.65 }],
    },
    water: { color: '#4fa3a5', kind: 'rapids' },
  },
  crags: {
    sky: { tint: '#c6cbd2', amount: 0.42, clouds: 0.9 },
    mist: 0.65,
    far: { shape: 'crags', color: '#8b97a8', height: [0.24, 0.46], spacing: 130 },
    mid: { shape: 'crags', color: '#76808f', height: [0.16, 0.34], spacing: 130 },
    near: { shape: 'crags', color: '#626a78', height: [0.06, 0.2], spacing: 140 },
    ground: { color: '#6d7077', path: '#b0aea8', grass: '#5a5e58' },
    flora: {
      near: [{ kind: 'dead', every: 260, size: [26, 46], color: '#4c4a4c', chance: 0.5 }],
      ground: [
        { kind: 'rock', every: 118, size: [30, 96], color: '#7d828c', chance: 0.85 },
        { kind: 'dead', every: 460, size: [90, 140], color: '#544d49', chance: 0.6 },
        { kind: 'grass', every: 130, size: [14, 24], color: '#73765c', chance: 0.6 },
      ],
      front: [{ kind: 'rock', every: 230, size: [70, 120], color: '#2f343e', chance: 0.7 }],
    },
  },
  marsh: {
    sky: { tint: '#b9c09e', amount: 0.52, clouds: 0.5 },
    mist: 1,
    far: { shape: 'hills', color: '#8f9b8c', height: [0.05, 0.12], spacing: 520 },
    mid: { shape: 'hills', color: '#7d8a70', height: [0.03, 0.07], spacing: 440 },
    near: { shape: 'hills', color: '#6b774f', height: [0.02, 0.05], spacing: 380 },
    ground: { color: '#5f6a41', path: '#a79c75', grass: '#4c5834', flowers: ['#dcd8b0'] },
    flora: {
      mid: [{ kind: 'dead', every: 90, size: [20, 38], color: '#6d7261', chance: 0.6 }],
      near: [
        { kind: 'dead', every: 180, size: [44, 80], color: '#565743', chance: 0.6 },
        { kind: 'reeds', every: 50, size: [16, 30], color: '#6c7646', accent: '#5a4630' },
      ],
      ground: [
        { kind: 'reeds', every: 78, size: [40, 76], color: '#66713c', accent: '#5b4128', chance: 0.85 },
        { kind: 'dead', every: 420, size: [130, 190], color: '#4b4636', chance: 0.65 },
      ],
      front: [{ kind: 'reeds', every: 84, size: [80, 124], color: '#2c3520', accent: '#33251a', chance: 0.8 }],
    },
    water: { color: '#7f9184', kind: 'pools' },
    particles: 'wisps',
  },
  garden: {
    sky: { tint: '#ffe8c4', amount: 0.18, clouds: 0.35 },
    mist: 0.4,
    far: { shape: 'mountains', color: '#968fb4', height: [0.16, 0.34], spacing: 300 },
    mid: { shape: 'hills', color: '#a3a873', height: [0.1, 0.22], spacing: 340 },
    near: { shape: 'hills', color: '#939c58', height: [0.05, 0.14], spacing: 320 },
    ground: { color: '#8f974f', path: '#e6d4ab', grass: '#75803f', flowers: ['#8d79c4', '#a893dc', '#f6efe0', '#e08a5a'] },
    flora: {
      mid: [
        { kind: 'cypress', every: 46, size: [18, 36], color: '#5a7a57', chance: 0.6 },
        { kind: 'round', every: 40, size: [8, 14], color: '#8a9a72', chance: 0.7 },
      ],
      near: [
        { kind: 'cypress', every: 100, size: [54, 96], color: '#456b48', chance: 0.7 },
        { kind: 'olive', every: 84, size: [26, 42], color: '#8b9c74', accent: '#7a6650', chance: 0.7 },
        { kind: 'ruin', every: 620, size: [46, 62], color: '#d8c7a4', chance: 0.7 },
      ],
      ground: [
        { kind: 'stonepine', every: 520, size: [190, 250], color: '#4f7a45', accent: '#8a5c40', chance: 0.7 },
        { kind: 'cypress', every: 380, size: [170, 240], color: '#3d6643', chance: 0.6 },
        { kind: 'heather', every: 90, size: [18, 32], color: '#7c8450', accent: '#8e78c6', chance: 0.8 },
      ],
      front: [{ kind: 'heather', every: 80, size: [44, 70], color: '#3c4426', accent: '#5a4a86', chance: 0.8 }],
    },
    particles: 'pollen',
  },
  stairs: {
    sky: { tint: '#4d4870', amount: 0.62, clouds: 0.6 },
    mist: 0.7,
    far: { shape: 'crags', color: '#5d5c80', height: [0.3, 0.6], spacing: 150 },
    mid: { shape: 'crags', color: '#4a4a6b', height: [0.24, 0.5], spacing: 140 },
    near: { shape: 'crags', color: '#3a3a57', height: [0.08, 0.26], spacing: 150 },
    ground: { color: '#40405a', path: '#8683a0', grass: '#34344c', paving: true },
    flora: {
      ground: [
        { kind: 'rock', every: 130, size: [34, 110], color: '#4b4b68', chance: 0.8 },
        { kind: 'lantern', every: 330, size: [58, 66], color: '#2b2b40', accent: '#ffc46b', chance: 1 },
        { kind: 'dead', every: 420, size: [80, 130], color: '#2d2b40', chance: 0.6 },
      ],
      front: [{ kind: 'rock', every: 220, size: [70, 130], color: '#1b1b2c', chance: 0.75 }],
    },
  },
  ash: {
    sky: { tint: '#7d4436', amount: 0.6, clouds: 0.8 },
    mist: 0.6,
    far: { shape: 'mountains', color: '#6a4e54', height: [0.12, 0.26], spacing: 210 },
    mid: { shape: 'crags', color: '#573f43', height: [0.05, 0.14], spacing: 190 },
    near: { shape: 'hills', color: '#483437', height: [0.03, 0.09], spacing: 300 },
    ground: { color: '#51403e', path: '#957b70', grass: '#3d302f' },
    flora: {
      near: [{ kind: 'dead', every: 300, size: [24, 44], color: '#2f2325', chance: 0.4 }],
      ground: [
        { kind: 'rock', every: 170, size: [18, 56], color: '#4a383a', chance: 0.75 },
        { kind: 'dead', every: 520, size: [80, 130], color: '#2e2224', chance: 0.55 },
      ],
      front: [{ kind: 'rock', every: 260, size: [56, 100], color: '#1f1618', chance: 0.7 }],
    },
    particles: 'embers',
    lava: true,
  },
};
