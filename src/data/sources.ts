import type { DateKey } from '../domain/dates';
import type { Companion } from './invite';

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

/** Servicio online que comparte el avance entre amigos sin tener que mandar enlaces. */
export interface CompanyService {
  publish(me: Omit<Companion, 'updatedAt'>): Promise<void>;
  list(): Promise<Companion[]>;
}
