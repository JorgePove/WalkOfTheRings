import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useInvite } from '../app/invites';
import { useStatusBar } from '../app/native';
import { useNow } from '../app/trip';
import { cloakColor, type CloakId } from '../data/cloaks';
import { allowSteps, checkAccess, useHealth } from '../data/health';
import { DOWNLOAD_URL, isAndroidWeb, isApp } from '../data/platform';
import { createProfile, LIMITS, replaceData } from '../data/store';
import { ROUTE_KM } from '../domain/route';
import { formatInt, formatKm } from '../domain/format';
import { CloakPicker } from '../ui/CloakPicker';
import { OpenInApp } from '../ui/Company';
import { Landscape } from '../ui/Landscape';
import { NumberField } from '../ui/NumberField';
import { NOT_A_BACKUP, RestoreButton } from '../ui/RestoreButton';
import { usePanelInset } from '../ui/usePanelInset';
import { Walker } from '../ui/Walker';

/** Crear el caminante y, en la app, dejar que el móvil cuente los pasos. */
export function Welcome() {
  const now = useNow();
  const [name, setName] = useState('');
  const [height, setHeight] = useState(170);
  const [cloak, setCloak] = useState<CloakId>('arcilla');
  const [tone, setTone] = useState<'light' | 'dark' | null>(null);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');
  const panelRef = useRef<HTMLDivElement>(null);
  const inset = usePanelInset(panelRef);
  const invite = useInvite();
  const { access } = useHealth();
  useStatusBar(tone);
  useEffect(() => void (isApp && checkAccess()), []);

  const start = () => createProfile({ name, cloak, heightCm: height });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (access === 'denied') setAsking(true);
    else start();
  };

  return (
    <div className="trail welcome">
      <Landscape km={0} from={0} date={now} weather="clear" cloak={cloakColor(cloak)} inset={inset} label="Colinas verdes al principio del camino, con tu caminante preparado para salir." onTone={setTone} />
      <header className="trail-head" data-tone={tone ?? undefined}>
        <div>
          {/* En esta letra, la mayúscula del final cierra el título como un logotipo. */}
          <h1 className="logo" aria-label="Walk of the Rings">
            Walk of the RingS
          </h1>
          <p>Tus pasos de cada día, convertidos en un viaje de {formatInt(ROUTE_KM)} km.</p>
        </div>
      </header>

      <div className="panel" ref={panelRef}>
        {asking ? (
          <div className="form">
            <h2>Camina con el móvil encima</h2>
            <p>Tu móvil cuenta los pasos. Deja que la app los lea y tu caminante avanzará contigo, sin apuntar nada.</p>
            <button
              type="button"
              className="button primary wide"
              onClick={async () => {
                await allowSteps();
                start();
              }}
            >
              Leer mis pasos
            </button>
            <button type="button" className="link-button" onClick={start}>
              Ahora no
            </button>
            <p className="hint">Solo lee cuántos pasos das cada día, y los guarda en este móvil.</p>
          </div>
        ) : (
          <form className="form" onSubmit={submit}>
            {invite && invite !== 'broken' && (
              <>
                <p className="invited">
                  <Walker cloak={cloakColor(invite.cloak)} size={52} />
                  <span>
                    <strong>{invite.name}</strong> ya está en camino, en el kilómetro {formatKm(invite.km)}. Crea tu caminante para verte en su mismo mapa.
                  </span>
                </p>
                <OpenInApp friend={invite} />
              </>
            )}
            <div className="field">
              <label htmlFor="name">¿Cómo te llamas?</label>
              <input id="name" value={name} maxLength={LIMITS.name} autoComplete="given-name" onChange={(e) => setName(e.target.value)} />
            </div>
            <NumberField label="Tu altura" unit="cm" value={height} range={LIMITS.height} hint="Sirve para calcular cuánto avanzas con cada paso." onChange={setHeight} />
            <CloakPicker value={cloak} onChange={setCloak} />
            <button type="submit" className="button primary wide" disabled={!name.trim()}>
              Empezar a caminar
            </button>
            <div className="other-ways">
              <RestoreButton className="link-button" onRead={(data) => (data ? replaceData(data) : setError(NOT_A_BACKUP))}>
                Recuperar una copia
              </RestoreButton>
              {isAndroidWeb && (
                <a className="link-button" href={DOWNLOAD_URL}>
                  Descargar la app
                </a>
              )}
            </div>
            <p className="hint error" role="alert">
              {error}
            </p>
            <p className="hint">Tus datos se guardan en este dispositivo. No hace falta crear ninguna cuenta.</p>
          </form>
        )}
      </div>
    </div>
  );
}
