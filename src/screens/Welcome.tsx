import { useRef, useState, type FormEvent } from 'react';
import { useInvite } from '../app/invites';
import { useNow } from '../app/trip';
import { cloakColor, type CloakId } from '../data/cloaks';
import { createProfile, LIMITS } from '../data/store';
import { ROUTE_KM } from '../domain/route';
import { formatInt, formatKm } from '../domain/format';
import { CloakPicker } from '../ui/CloakPicker';
import { Landscape } from '../ui/Landscape';
import { NumberField } from '../ui/NumberField';
import { usePanelInset } from '../ui/usePanelInset';
import { Walker } from '../ui/Walker';

export function Welcome() {
  const now = useNow();
  const [name, setName] = useState('');
  const [height, setHeight] = useState(170);
  const [cloak, setCloak] = useState<CloakId>('arcilla');
  const [tone, setTone] = useState<'light' | 'dark'>('light');
  const panelRef = useRef<HTMLFormElement>(null);
  const inset = usePanelInset(panelRef);
  const invite = useInvite();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    createProfile({ name, cloak, heightCm: height });
  };

  return (
    <div className="trail welcome">
      <Landscape km={0} from={0} date={now} weather="clear" cloak={cloakColor(cloak)} inset={inset} label="Colinas verdes al principio del camino, con tu caminante preparado para salir." onTone={setTone} />
      <header className="trail-head" data-tone={tone}>
        <div>
          {/* En esta letra, la mayúscula del final cierra el título como un logotipo. */}
          <h1 className="logo" aria-label="Walk of the Rings">
            Walk of the RingS
          </h1>
          <p>Tus pasos de cada día, convertidos en un viaje de {formatInt(ROUTE_KM)} km.</p>
        </div>
      </header>
      <form className="panel form" ref={panelRef} onSubmit={submit}>
        {invite && invite !== 'broken' && (
          <p className="invited">
            <Walker cloak={cloakColor(invite.cloak)} size={52} />
            <span>
              <strong>{invite.name}</strong> ya está en camino, en el kilómetro {formatKm(invite.km)}. Crea tu caminante para verte en su mismo mapa.
            </span>
          </p>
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
        <p className="hint">Tus datos se guardan solo en este dispositivo.</p>
      </form>
    </div>
  );
}
