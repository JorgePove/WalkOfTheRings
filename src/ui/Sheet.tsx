import { X } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Título con la letra grande, para lugares y sucesos. */
  grand?: boolean;
  children: ReactNode;
}

/** Hoja inferior. Se cierra con la X, tocando fuera o con Escape. */
export function Sheet({ open, onClose, title, grand, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const dialog = ref.current!;
    if (open && !dialog.open) {
      dialog.showModal();
      // Si no hay nada que rellenar, se empieza por el título y no por la X.
      (dialog.querySelector<HTMLElement>('[data-autofocus]') ?? dialog.querySelector('h2'))?.focus();
    }
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Al pasar a otro contenido se empieza a leer desde arriba.
  useEffect(() => {
    ref.current!.scrollTop = 0;
  }, [title]);

  return (
    // El aviso de cierre llega un fotograma tarde: si la hoja ya se ha vuelto a abrir, no es para ella.
    <dialog ref={ref} className="sheet" aria-labelledby={id} onClose={(e) => !e.currentTarget.open && onClose()} onClick={(e) => e.target === e.currentTarget && onClose()}>
      {open && (
        <div className="sheet-body">
          <header className="sheet-head">
            <h2 id={id} className={grand ? 'title' : undefined} tabIndex={-1}>
              {title}
            </h2>
            <button type="button" className="icon-button" onClick={onClose} aria-label="Cerrar">
              <X aria-hidden="true" />
            </button>
          </header>
          {children}
        </div>
      )}
    </dialog>
  );
}
