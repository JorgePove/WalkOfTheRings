import { useEffect, useState } from 'react';
import { isApp, LATEST_RELEASE_URL } from './platform';

/** Aviso de versión nueva. La app no viene de una tienda, así que nadie más la actualiza. */

const KEY = 'walk-of-the-rings-version';
const DAY_MS = 24 * 60 * 60 * 1000;

interface Seen {
  checkedAt: number;
  version: string;
}

const numbers = (version: string) => version.replace(/^v/, '').split('.').map(Number);

export function isNewer(candidate: string, current: string): boolean {
  const a = numbers(candidate);
  const b = numbers(current);
  if (a.length !== 3 || a.some((n) => !Number.isInteger(n))) return false;
  const i = a.findIndex((n, k) => n !== b[k]);
  return i >= 0 && a[i] > b[i];
}

function recall(): Seen | null {
  try {
    const seen = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Seen | null;
    return typeof seen?.version === 'string' && typeof seen.checkedAt === 'number' ? seen : null;
  } catch {
    return null;
  }
}

/** Número de la versión que se puede descargar, si es más nueva que esta. Pregunta a GitHub una vez al día. */
export function useNewVersion(): string | null {
  const [latest, setLatest] = useState(() => (isApp ? (recall()?.version ?? null) : null));

  useEffect(() => {
    if (!isApp || !navigator.onLine) return;
    const seen = recall();
    if (seen && Date.now() - seen.checkedAt < DAY_MS) return;
    fetch(LATEST_RELEASE_URL, { headers: { Accept: 'application/vnd.github+json' } })
      .then((response) => (response.ok ? response.json() : null))
      .then((release: { tag_name?: unknown } | null) => {
        const version = typeof release?.tag_name === 'string' ? release.tag_name : (seen?.version ?? '');
        localStorage.setItem(KEY, JSON.stringify({ checkedAt: Date.now(), version } satisfies Seen));
        setLatest(version);
      })
      // Sin conexión no pasa nada: se pregunta la próxima vez.
      .catch(() => undefined);
  }, []);

  return latest && isNewer(latest, __APP_VERSION__) ? latest.replace(/^v/, '') : null;
}
