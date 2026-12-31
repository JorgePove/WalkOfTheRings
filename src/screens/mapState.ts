import { useSyncExternalStore } from 'react';
import type { Point } from '../domain/geometry';
import type { View } from '../scene/camera';

type MapView = 'trail' | 'world';

/** Lo que el mapa recuerda mientras la app está abierta, aunque se cambie de pestaña. */
export const mapState: {
  view: MapView;
  /** Con qué momento de la historia se compara: el mismo día de viaje o el mismo punto del camino. */
  compare: 'day' | 'place';
  /** Si el panel de la comparación está desplegado. */
  panel: boolean;
  camera: View | null;
  picked: string | null;
  /** Cuántas veces se ha pedido ir a un punto concreto. */
  visits: number;
} = { view: 'trail', compare: 'day', panel: true, camera: null, picked: null, visits: 0 };

const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
const notify = () => listeners.forEach((listener) => listener());

export const useMapView = () => useSyncExternalStore(subscribe, () => mapState.view);
export const useMapVisits = () => useSyncExternalStore(subscribe, () => mapState.visits);

export function showMap(view: MapView) {
  mapState.view = view;
  notify();
}

/** Abre el mapa de la Tierra Media centrado en un punto. */
export function openWorldAt([x, y]: Point, picked: string | null = null) {
  mapState.camera = { x, y, k: 1.2 };
  mapState.picked = picked;
  mapState.visits += 1;
  showMap('world');
}
