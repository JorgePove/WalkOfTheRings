import { Share2, Smartphone, Trash2, UserPlus } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { dismissInvite, useInvite } from '../app/invites';
import { go } from '../app/router';
import { useTrip } from '../app/trip';
import { cloakColor } from '../data/cloaks';
import { encodeInvite, inviteUrl, readInvite, type Companion } from '../data/invite';
import { shareLink } from '../data/phone';
import { isAndroidWeb, openInAppUrl } from '../data/platform';
import { removeCompanion, saveCompanion, useData } from '../data/store';
import { routePoint } from '../domain/atlas';
import { routeWhere } from '../domain/fellowship';
import { formatDay, formatKm } from '../domain/format';
import { openWorldAt } from '../screens/mapState';
import { Sheet } from './Sheet';
import { Walker } from './Walker';

const spot = ({ km, updatedAt }: Companion) => `Km ${formatKm(km)}. ${routeWhere(km)}, el ${formatDay(updatedAt)}.`;

function ShareButton() {
  const { profile, journey, today, demo } = useTrip();
  const [message, setMessage] = useState('');

  const share = async () => {
    const url = inviteUrl({ id: profile.id, name: profile.name, cloak: profile.cloak, km: journey.km, updatedAt: today });
    const text = `Voy por el kilómetro ${formatKm(journey.km)} del camino a Mordor. Abre el enlace para verme en tu mapa:`;
    try {
      setMessage((await shareLink(text, url)) === 'copied' ? 'Enlace copiado. Pégalo en un mensaje.' : '');
    } catch {
      setMessage(`No se ha podido compartir. Copia este enlace: ${url}`);
    }
  };

  return (
    <>
      <button type="button" className="button primary wide" onClick={share} disabled={demo !== null}>
        <Share2 aria-hidden="true" />
        Compartir mi enlace
      </button>
      <p className="hint" role="status">
        {demo ? 'Sal del modo de prueba para compartir tu posición real.' : message}
      </p>
    </>
  );
}

/** Con quién viajas: compartir tu posición, añadir la de otras personas y quitarlas. */
export function CompanySheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Compañía" grand>
      <CompanyForm />
    </Sheet>
  );
}

function CompanyForm() {
  const { profile } = useTrip();
  const { companions } = useData();
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [leaving, setLeaving] = useState<string | null>(null);

  const add = (event: FormEvent) => {
    event.preventDefault();
    const found = readInvite(text);
    if (!found) return setError('Ese texto no contiene un enlace de Walk of the Rings. Copia el mensaje entero y vuelve a pegarlo.');
    if (found.id === profile.id) return setError('Ese enlace es el tuyo. Mándaselo a quien quieras que te vea.');
    saveCompanion(found);
    setText('');
    setError('');
  };

  return (
    <div className="form">
      <p>Tu enlace lleva tu nombre, el color de tu capa y el kilómetro por el que vas. Quien lo abra te verá en su mapa.</p>
      <ShareButton />

      <form className="field" onSubmit={add}>
        <label htmlFor="invite">Añadir a alguien</label>
        <div className="paste">
          <input id="invite" value={text} placeholder="Pega aquí su enlace" autoComplete="off" onChange={(e) => { setText(e.target.value); setError(''); }} aria-invalid={error !== ''} aria-describedby="invite-error" />
          <button type="submit" className="button" disabled={!text.trim()}>
            Añadir
          </button>
        </div>
        <p id="invite-error" className="hint error" role="alert">
          {error}
        </p>
      </form>

      {companions.length > 0 && (
        <ul className="companions" aria-label="En tu mapa">
          {companions.map((c) => (
            <li key={c.id}>
              <Walker cloak={cloakColor(c.cloak)} size={52} />
              <span>
                <strong>{c.name}</strong>
                <small>{spot(c)}</small>
              </span>
              <button type="button" className={leaving === c.id ? 'button danger' : 'icon-button'} aria-label={leaving === c.id ? undefined : `Quitar a ${c.name}`} onClick={() => (leaving === c.id ? removeCompanion(c.id) : setLeaving(c.id))}>
                {leaving === c.id ? 'Quitar' : <Trash2 aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="hint">Las posiciones no se actualizan solas: cada enlace lleva la del día en que se mandó.</p>
    </div>
  );
}

/** Desde un enlace abierto en el navegador del móvil, lleva la invitación a la app. */
export function OpenInApp({ friend }: { friend: Companion }) {
  if (!isAndroidWeb) return null;
  return (
    <a className="button wide" href={openInAppUrl(encodeInvite(friend))}>
      <Smartphone aria-hidden="true" />
      Abrir en la app
    </a>
  );
}

/** Pregunta qué hacer con el enlace con el que se ha abierto la app. */
export function InviteSheet() {
  const invite = useInvite();
  const { profile } = useTrip();
  const { companions } = useData();
  const friend = invite !== 'broken' ? invite : null;
  const own = friend?.id === profile.id;
  const known = friend && companions.find((c) => c.id === friend.id);
  const outdated = known && known.updatedAt > friend.updatedAt;
  const [added, setAdded] = useState(false);
  useEffect(() => setAdded(false), [invite]);

  const seeOnMap = () => {
    openWorldAt(routePoint(friend!.km), friend!.id);
    dismissInvite();
    go('mapa');
  };

  return (
    <Sheet open={invite !== null} onClose={dismissInvite} title={friend ? (own ? 'Este enlace es el tuyo' : friend.name) : 'Enlace incompleto'}>
      {friend && !own && added && (
        <div className="form invite">
          <Walker cloak={cloakColor(friend.cloak)} size={120} />
          <p>Ya está en tu mapa. Mándale tu enlace para que también te vea en el suyo.</p>
          <ShareButton />
          <button type="button" className="button wide" onClick={seeOnMap}>
            Ver en mi mapa
          </button>
        </div>
      )}
      {friend && !own && !added && (
        <div className="form invite">
          <Walker cloak={cloakColor(friend.cloak)} size={120} />
          <p>
            {outdated ? 'Este enlace es más antiguo que la posición que ya tienes de esta persona.' : `Te ha mandado su posición. ${spot(friend)}`}
          </p>
          {outdated ? (
            <button type="button" className="button primary wide" onClick={dismissInvite}>
              Entendido
            </button>
          ) : (
            <button
              type="button"
              className="button primary wide"
              onClick={() => {
                saveCompanion(friend);
                setAdded(true);
              }}
            >
              <UserPlus aria-hidden="true" />
              {known ? 'Actualizar en mi mapa' : 'Añadir a mi mapa'}
            </button>
          )}
          <OpenInApp friend={friend} />
        </div>
      )}
      {own && <p>Mándaselo a las personas con las que quieras compartir el viaje: cuando lo abran, te verán en su mapa.</p>}
      {invite === 'broken' && <p>Al enlace le falta un trozo. Pide que te lo manden otra vez y ábrelo entero.</p>}
    </Sheet>
  );
}
