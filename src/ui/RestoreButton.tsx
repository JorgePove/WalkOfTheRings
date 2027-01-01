import { useRef, type ChangeEvent, type ReactNode } from 'react';
import { isApp } from '../data/platform';
import { parseBackup, type AppData } from '../data/store';

export const NOT_A_BACKUP = 'Ese archivo no es una copia de Walk of the Rings. Las copias se guardan desde Ajustes.';

interface Props {
  className: string;
  /** Recibe lo que había en la copia, o null si el archivo es otra cosa. */
  onRead: (data: AppData | null) => void;
  children: ReactNode;
}

/** Botón que pide una copia de seguridad y comprueba que lo es. */
export function RestoreButton({ className, onRead, children }: Props) {
  const ref = useRef<HTMLInputElement>(null);

  const read = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) onRead(parseBackup(await file.text()));
  };

  return (
    <>
      <button type="button" className={className} onClick={() => ref.current!.click()}>
        {children}
      </button>
      {/* Algunos móviles no reconocen el tipo de las copias y no dejarían elegirlas: en la app se admite cualquier archivo. */}
      <input ref={ref} type="file" accept={isApp ? undefined : 'application/json,.json'} hidden onChange={read} />
    </>
  );
}
