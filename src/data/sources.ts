import type { Companion } from './invite';

/** Servicio online que compartirá el avance entre amigos sin tener que mandar enlaces. La app no lo usa todavía. */
export interface CompanyService {
  publish(me: Omit<Companion, 'updatedAt'>): Promise<void>;
  list(): Promise<Companion[]>;
}
