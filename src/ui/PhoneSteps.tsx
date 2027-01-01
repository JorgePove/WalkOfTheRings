import { ArrowDownToLine, Footprints, RefreshCw } from 'lucide-react';
import { useTrip } from '../app/trip';
import { allowSteps, openHealthSettings, syncSteps, useHealth } from '../data/health';
import { DOWNLOAD_URL, isAndroidWeb } from '../data/platform';
import { useNewVersion } from '../data/release';
import { useData } from '../data/store';
import { Notice } from './Notice';

/** Pide el permiso para leer los pasos. Si ya se ha dicho que no, Android no vuelve a preguntar y hay que ir a sus ajustes. */
function AllowButton({ primary }: { primary?: boolean }) {
  const { refused } = useHealth();
  return (
    <button type="button" className={primary ? 'button primary' : 'button'} onClick={() => (refused ? openHealthSettings() : void allowSteps())}>
      {refused ? 'Abrir Health Connect' : 'Permitir'}
    </button>
  );
}

/** En Camino, lo que necesita atención: que no se leen los pasos o que hay una versión nueva. */
export function TrailNotice() {
  const { access, failed, refused } = useHealth();
  const version = useNewVersion();
  if (access === 'denied') {
    return (
      <Notice icon={Footprints} action={<AllowButton primary />}>
        {refused ? 'La app no tiene permiso para leer los pasos.' : 'Tu móvil puede contar los pasos por ti.'}
      </Notice>
    );
  }
  if (access === 'granted' && failed) {
    return (
      <Notice
        icon={RefreshCw}
        action={
          <button type="button" className="button" onClick={() => void syncSteps()}>
            Reintentar
          </button>
        }
      >
        No se han podido leer los pasos del móvil.
      </Notice>
    );
  }
  if (version) {
    return (
      <Notice
        icon={ArrowDownToLine}
        action={
          <a className="button" href={DOWNLOAD_URL}>
            Descargar
          </a>
        }
      >
        Hay una versión nueva de la app, la {version}.
      </Notice>
    );
  }
  return null;
}

const clock = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });

/** En Ajustes, de dónde salen los pasos y qué hacer si no llegan. */
export function StepsSource() {
  const { profile, demo } = useTrip();
  const { phone } = useData();
  const { access, past, counts, syncedAt, failed, refused } = useHealth();
  const nothing = phone !== null && Object.keys(phone.days).length === 0;
  const unreadPast = phone !== null && !past && profile.startDate < phone.from;

  if (access === 'web') {
    return (
      <section className="block">
        <h2>App para Android</h2>
        <p>Cuenta los pasos sola: basta con llevar el móvil encima. Para seguir con el mismo viaje, guarda aquí una copia y recupérala en la app.</p>
        {isAndroidWeb ? (
          <>
            <a className="button primary" href={DOWNLOAD_URL}>
              <ArrowDownToLine aria-hidden="true" />
              Descargar la app
            </a>
            <p className="hint">Abre el archivo al terminar. Si Android avisa de que viene de una fuente desconocida, permite a tu navegador instalar apps.</p>
          </>
        ) : (
          <p className="hint">Para instalarla, entra en esta web desde un móvil con Android 14 o posterior.</p>
        )}
      </section>
    );
  }

  return (
    <section className="block">
      <h2>Pasos del móvil</h2>
      {access === 'denied' && (
        <>
          <p>{refused ? 'La app no tiene permiso para leerlos. Dáselo en Health Connect, que también se llama Salud conectada: entra en los permisos de aplicaciones y elige Walk Of The Rings.' : 'Da permiso para leerlos y avanzarás solo con llevar el móvil encima.'}</p>
          <div>
            <AllowButton primary />
          </div>
        </>
      )}
      {access === 'missing' && <p>Aquí no está Health Connect, la parte de Android que guarda los pasos. Anótalos a mano en Camino.</p>}
      {access === 'granted' && (
        <>
          <p>
            {failed ? 'No se han podido leer.' : nothing ? 'Todavía no hay pasos.' : 'Se leen solos mientras usas la app.'}
            {syncedAt && !demo && ` Última lectura, a las ${clock.format(syncedAt)}.`}
          </p>
          {nothing && (
            <p className="hint">
              {counts
                ? 'El móvil empieza a contar cuando das el permiso. Anda un poco con él encima y vuelve a mirar.'
                : 'Tu Android todavía no cuenta pasos por sí solo. Actualízalo desde los ajustes del móvil o instala una app que los cuente, como Samsung Health, y permítele guardarlos en Health Connect.'}
            </p>
          )}
          {unreadPast && (
            <Notice
              icon={Footprints}
              action={
                <button type="button" className="button" onClick={() => void allowSteps()}>
                  Permitir
                </button>
              }
            >
              Para contar los pasos de hace más de un mes hace falta otro permiso.
            </Notice>
          )}
          <div className="actions">
            {failed && (
              <button type="button" className="button" onClick={() => void syncSteps()}>
                Reintentar
              </button>
            )}
            <button type="button" className="button" onClick={openHealthSettings}>
              Abrir Health Connect
            </button>
          </div>
        </>
      )}
      <p className="hint">La app solo lee cuántos pasos das cada día.</p>
    </section>
  );
}
