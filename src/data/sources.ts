import type { DateKey } from '../domain/dates';

/**
 * Puntos de conexión para las próximas fases. La web no los usa todavía.
 */

/** De dónde salen los pasos. En el APK, una implementación leerá Health Connect. */
export interface StepSource {
  id: 'health';
  isAvailable(): Promise<boolean>;
  requestPermission(): Promise<boolean>;
  /** Total de pasos de cada día del intervalo. */
  readDays(from: DateKey, to: DateKey): Promise<Record<DateKey, number>>;
}

/** Otra persona del grupo, tal como se verá en el mapa común. */
export interface Companion {
  id: string;
  name: string;
  cloak: string;
  km: number;
  updatedAt: string;
}

/** Servicio online que comparte el avance entre amigos. */
export interface CompanyService {
  publish(me: Omit<Companion, 'updatedAt'>): Promise<void>;
  list(): Promise<Companion[]>;
}
