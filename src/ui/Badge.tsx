import type { Achievement } from '../domain/achievements';
import { ringPath } from './rings';

/** Insignia con forma de rodaja de tronco. Bloqueada, enseña cuánto falta en el borde. */
export function Badge({ achievement }: { achievement: Achievement }) {
  const { unlockedOn, progress, mark, id } = achievement;
  const seed = [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0);
  const size = mark.length > 4 ? 19 : mark.length > 2 ? 22 : 27;
  const around = 2 * Math.PI * 45;

  return (
    <svg className="badge" viewBox="0 0 100 100" data-unlocked={unlockedOn !== null} aria-hidden="true">
      {unlockedOn ? (
        <>
          <path className="badge-bark" d={ringPath(50, 50, 46, seed)} />
          <path className="badge-wood" d={ringPath(50, 50, 40.5, seed)} />
          {[35, 29, 22].map((r) => (
            <path key={r} className="badge-ring" d={ringPath(50, 50, r, seed)} />
          ))}
        </>
      ) : (
        <>
          <circle className="badge-track" cx="50" cy="50" r="45" />
          <circle className="badge-progress" cx="50" cy="50" r="45" strokeDasharray={`${progress * around} ${around}`} transform="rotate(-90 50 50)" />
        </>
      )}
      <text x="50" y="51" fontSize={size} textAnchor="middle" dominantBaseline="central">
        {mark}
      </text>
    </svg>
  );
}
