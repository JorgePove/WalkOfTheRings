import { useLayoutEffect, useState, type RefObject } from 'react';
import { flushSync } from 'react-dom';

/** Lo que el paisaje asoma por debajo de las esquinas redondeadas del panel. */
const OVERLAP = 26;

/**
 * Alto que la interfaz tapa al paisaje por abajo.
 * En el móvil es el panel entero; en pantallas anchas el panel flota a un lado y solo cuenta lo que queda debajo.
 */
export function usePanelInset(ref: RefObject<HTMLElement | null>): number {
  const [inset, setInset] = useState(320);

  useLayoutEffect(() => {
    const panel = ref.current!;
    const measure = () => {
      const { innerWidth, innerHeight } = window;
      const box = panel.getBoundingClientRect();
      const floating = box.width < innerWidth * 0.8;
      setInset(floating ? innerHeight - box.bottom : Math.min(innerHeight - box.top - OVERLAP, innerHeight * 0.7));
    };
    // Así el paisaje se ajusta en el mismo fotograma en que cambia el panel.
    const observer = new ResizeObserver(() => flushSync(measure));
    observer.observe(panel);
    window.addEventListener('resize', measure);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [ref]);

  return inset;
}
