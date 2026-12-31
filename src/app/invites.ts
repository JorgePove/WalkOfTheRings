import { useSyncExternalStore } from 'react';
import { decodeInvite, type Companion } from '../data/invite';
import { href } from './router';

/** Invitación que ha llegado al abrir un enlace y espera respuesta. */
type Pending = Companion | 'broken' | null;

let pending: Pending = null;
const listeners = new Set<() => void>();
const set = (next: Pending) => {
  pending = next;
  listeners.forEach((listener) => listener());
};

/** Recoge la invitación de la dirección y la quita de ahí, para que no vuelva a salir al recargar. */
function take() {
  const code = /^#\/unirse\/(.*)$/.exec(location.hash)?.[1];
  if (code === undefined) return;
  set(decodeInvite(code) ?? 'broken');
  history.replaceState(null, '', href('mapa'));
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

take();
window.addEventListener('hashchange', take);

export const dismissInvite = () => set(null);

export const useInvite = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => pending,
  );
