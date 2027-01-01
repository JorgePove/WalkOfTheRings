import { ArrowLeft, Download, FlaskConical, Trash2, Upload, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { go, href } from '../app/router';
import { useTrip } from '../app/trip';
import { setDemo } from '../data/demo';
import { saveFile } from '../data/phone';
import { DOWNLOAD_URL, isApp } from '../data/platform';
import { useNewVersion } from '../data/release';
import { eraseAll, getData, LIMITS, replaceData, updateProfile, useData, type AppData } from '../data/store';
import { isDateKey } from '../domain/dates';
import { plural } from '../domain/format';
import { estimateStride } from '../domain/journey';
import { dayTotals } from '../domain/steps';
import { CloakPicker } from '../ui/CloakPicker';
import { CompanySheet } from '../ui/Company';
import { NumberField } from '../ui/NumberField';
import { StepsSource } from '../ui/PhoneSteps';
import { NOT_A_BACKUP, RestoreButton } from '../ui/RestoreButton';
import { Sheet } from '../ui/Sheet';
import { Walker } from '../ui/Walker';

const daysWithSteps = (data: AppData) => plural(Object.keys(dayTotals(data)).length, 'día', 'días');

export function SettingsScreen() {
  const { profile, today, demo, cloak } = useTrip();
  const [message, setMessage] = useState('');
  const [incoming, setIncoming] = useState<AppData | null>(null);
  const [erasing, setErasing] = useState(false);
  const [inviting, setInviting] = useState(false);
  const { companions } = useData();
  const newVersion = useNewVersion();
  const estimate = estimateStride(profile.heightCm);
  const [name, setName] = useState(profile.name);
  // Al recuperar una copia cambia el nombre; al escribir, se respeta el espacio final.
  useEffect(() => setName((typed) => (typed.trim() === profile.name ? typed : profile.name)), [profile.name]);

  const exportData = async () => {
    try {
      const saved = await saveFile(`walk-of-the-rings-${today}.json`, JSON.stringify(getData(), null, 2));
      setMessage(saved ? 'Copia guardada.' : '');
    } catch {
      setMessage('No se ha podido guardar la copia. Prueba en otra carpeta.');
    }
  };

  return (
    <div className="screen">
      <header className="screen-head back">
        <a className="icon-button" href={href('camino')} aria-label="Volver al camino">
          <ArrowLeft aria-hidden="true" />
        </a>
        <h1>Ajustes</h1>
      </header>

      <section className="block form">
        <h2>Tu caminante</h2>
        <div className="who">
          <Walker cloak={cloak} size={96} />
          <div className="field">
            <label htmlFor="settings-name">Nombre</label>
            <input
              id="settings-name"
              value={name}
              maxLength={LIMITS.name}
              autoComplete="given-name"
              onChange={(e) => {
                setName(e.target.value);
                if (e.target.value.trim()) updateProfile({ name: e.target.value.trim() });
              }}
              onBlur={() => setName(profile.name)}
            />
          </div>
        </div>
        <CloakPicker value={profile.cloak} onChange={(id) => updateProfile({ cloak: id })} />
      </section>

      <section className="block form">
        <h2>Tus pasos</h2>
        <NumberField label="Meta diaria" unit="pasos" value={profile.goal} range={LIMITS.goal} hint="Cuenta para la racha y los retos." onChange={(goal) => updateProfile({ goal })} />
        <NumberField label="Altura" unit="cm" value={profile.heightCm} range={LIMITS.height} hint={`Zancada estimada: ${estimate} cm.`} onChange={(heightCm) => updateProfile({ heightCm })} />
        <label className="check">
          <input type="checkbox" checked={profile.strideCm !== null} onChange={(e) => updateProfile({ strideCm: e.target.checked ? estimate : null })} />
          He medido mi zancada
        </label>
        {profile.strideCm !== null && (
          <NumberField label="Zancada" unit="cm" value={profile.strideCm} range={LIMITS.stride} hint="Al cambiarla se recalcula todo el viaje." onChange={(strideCm) => updateProfile({ strideCm })} />
        )}
        <div className="field">
          <label htmlFor="start">Inicio del viaje</label>
          <input id="start" type="date" value={profile.startDate} max={today} onChange={(e) => isDateKey(e.target.value) && e.target.value <= today && updateProfile({ startDate: e.target.value })} />
          <p className="hint">Los pasos anteriores a este día no cuentan.</p>
        </div>
      </section>

      <StepsSource />

      <section className="block">
        <h2>Compañía</h2>
        <p>{companions.length ? `Tienes a ${plural(companions.length, 'persona', 'personas')} en tu mapa.` : 'Comparte tu posición con quien quieras y añade la suya a tu mapa.'}</p>
        <button type="button" className="button" onClick={() => setInviting(true)}>
          <UserPlus aria-hidden="true" />
          {companions.length ? 'Ver e invitar' : 'Invitar o añadir'}
        </button>
      </section>

      <section className="block">
        <h2>Modo de prueba</h2>
        <p>Recorre las 15 etapas a cualquier hora y con cualquier tiempo, o salta de suceso en suceso. Tus pasos no cambian.</p>
        <button
          type="button"
          className="button"
          onClick={() => {
            setDemo(demo ? null : { km: 60, hour: null, weather: null });
            if (!demo) go('camino');
          }}
        >
          <FlaskConical aria-hidden="true" />
          {demo ? 'Salir del modo de prueba' : 'Explorar el camino'}
        </button>
      </section>

      <section className="block">
        <h2>Copia de seguridad</h2>
        <p>{isApp ? 'Tus datos están en este móvil. Guarda una copia para no perderlos o para pasarlos a otro.' : 'Tus datos solo están en este navegador. Guarda una copia para no perderlos o para pasarlos a la app.'}</p>
        <div className="actions">
          <button type="button" className="button" onClick={exportData}>
            <Download aria-hidden="true" />
            Guardar copia
          </button>
          <RestoreButton
            className="button"
            onRead={(data) => {
              setMessage(data ? '' : NOT_A_BACKUP);
              setIncoming(data);
            }}
          >
            <Upload aria-hidden="true" />
            Recuperar copia
          </RestoreButton>
        </div>
        <p role="status">{message}</p>
      </section>

      <section className="block">
        <h2>Empezar de cero</h2>
        <p>Borra tu caminante, tus pasos, tus notas y tu compañía de este dispositivo.</p>
        <button type="button" className="button danger" onClick={() => setErasing(true)}>
          <Trash2 aria-hidden="true" />
          Borrar todo
        </button>
      </section>

      <section className="about">
        <p>Proyecto personal de aficionados, sin relación con los titulares de El Señor de los Anillos. Las ilustraciones, el mapa y los textos son originales. Las distancias y las fechas son aproximadas.</p>
        <p>La letra de los títulos es Ringbearer, de Pete Klassen.</p>
        {isApp && (
          <p>
            Versión {__APP_VERSION__}.{' '}
            {newVersion && <a href={DOWNLOAD_URL}>Descargar la {newVersion}</a>}
          </p>
        )}
      </section>

      <CompanySheet open={inviting} onClose={() => setInviting(false)} />

      <Sheet open={incoming !== null} onClose={() => setIncoming(null)} title="¿Recuperar esta copia?">
        {incoming && (
          <div className="form">
            <p>
              Es de {incoming.profile!.name || 'alguien sin nombre'} y tiene {daysWithSteps(incoming)} con pasos. Sustituirá todo lo que hay ahora en este dispositivo.
            </p>
            <button
              type="button"
              className="button primary wide"
              onClick={() => {
                replaceData(incoming);
                setIncoming(null);
                setMessage('Copia recuperada.');
              }}
            >
              Sustituir mis datos
            </button>
          </div>
        )}
      </Sheet>

      <Sheet open={erasing} onClose={() => setErasing(false)} title="¿Borrar todo?">
        <div className="form">
          <p>Vas a borrar {daysWithSteps(getData())} de pasos y todas tus notas. También se quitará a quien tengas en tu mapa. No se puede deshacer.</p>
          <button
            type="button"
            className="button danger wide"
            onClick={() => {
              setDemo(null);
              eraseAll();
              go('camino');
            }}
          >
            Borrar todo
          </button>
        </div>
      </Sheet>
    </div>
  );
}
