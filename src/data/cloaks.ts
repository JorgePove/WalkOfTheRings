/** Colores de capa que puede elegir cada caminante. */
export const CLOAKS = [
  { id: 'arcilla', name: 'Arcilla', color: '#b5562f' },
  { id: 'musgo', name: 'Musgo', color: '#5d7a3a' },
  { id: 'noche', name: 'Noche', color: '#3b5a92' },
  { id: 'ciruela', name: 'Ciruela', color: '#84436c' },
  { id: 'ocre', name: 'Ocre', color: '#c18a26' },
  { id: 'niebla', name: 'Niebla', color: '#76888f' },
] as const;

export type CloakId = (typeof CLOAKS)[number]['id'];

export const isCloak = (id: unknown): id is CloakId => CLOAKS.some((c) => c.id === id);
export const cloakColor = (id: CloakId) => CLOAKS.find((c) => c.id === id)!.color;
