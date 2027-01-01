import { registerPlugin } from '@capacitor/core';
import { isApp } from './platform';

/** Lo que hace por la web el código de Android (`PhonePlugin.kt`). */
export interface PhonePlugin {
  /** Quita la pantalla de inicio. */
  ready(): Promise<void>;
  share(options: { text: string }): Promise<void>;
  /** Deja elegir dónde guardar un archivo. `saved` es falso si se cierra sin elegir. */
  save(options: { name: string; text: string }): Promise<{ saved: boolean }>;
}

export const Phone = registerPlugin<PhonePlugin>('Phone', import.meta.env.DEV ? { web: () => import('./fakePhone').then((m) => m.fakePhone) } : undefined);

/** Abre el menú de compartir. Si no lo hay, copia el mensaje al portapapeles. */
export async function shareLink(text: string, url: string): Promise<'shared' | 'copied'> {
  const message = `${text} ${url}`;
  if (isApp) await Phone.share({ text: message });
  else if (navigator.share) {
    await navigator.share({ title: 'Walk of the Rings', text, url }).catch((error: Error) => {
      // Cerrar el menú sin elegir a nadie no es un fallo.
      if (error.name !== 'AbortError') throw error;
    });
  } else {
    await navigator.clipboard.writeText(message);
    return 'copied';
  }
  return 'shared';
}

/** Guarda un archivo en el dispositivo. Devuelve false si la persona se arrepiente. */
export async function saveFile(name: string, text: string): Promise<boolean> {
  if (isApp) return (await Phone.save({ name, text })).saved;
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
  return true;
}
