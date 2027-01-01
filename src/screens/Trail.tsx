import { ChevronLeft, ChevronRight, Plus, Settings } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useInvite } from '../app/invites';
import { useStatusBar } from '../app/native';
import { href } from '../app/router';
import { useTrip } from '../app/trip';
import { setDemo } from '../data/demo';
import { markSeen, useData } from '../data/store';
import type { Weather } from '../domain/events';
import { formatInt, formatKm, formatPercent, relativeDay } from '../domain/format';
import { stepsToKm } from '../domain/journey';
import { ROUTE_KM, STAGES } from '../domain/route';
import { stopsAfter, type Stop } from '../domain/stops';
import { nextStory, STORY, type LivedStory, type StoryEvent } from '../domain/story';
import { EventIcon, StoryIcon } from '../ui/EventIcon';
import { Landscape } from '../ui/Landscape';
import { LogSteps } from '../ui/LogSteps';
import { Meter } from '../ui/Meter';
import { TrailNotice } from '../ui/PhoneSteps';
import { StopsSheet } from '../ui/Stops';
import { StorySheet } from '../ui/Story';
import { usePanelInset } from '../ui/usePanelInset';

/** Al estrenar la app se ve primero el paisaje, y luego se cuenta el principio de la historia. */
const OPENING_MS = 1400;

/** Pantalla principal: el paisaje donde está el caminante y el resumen de hoy. */
export function Trail() {
  const trip = useTrip();
  const { journey, demo, today, log, stride, profile, events, stories, now, weather, cloak } = trip;
  const { seenKm, phone } = useData();
  const panelRef = useRef<HTMLDivElement>(null);
  const inset = usePanelInset(panelRef);
  const [tone, setTone] = useState<'light' | 'dark' | null>(null);
  useStatusBar(tone);
  const [logging, setLogging] = useState(false);
  const [stops, setStops] = useState<Stop[]>([]);
  const [story, setStory] = useState<StoryEvent | null>(null);
  const invite = useInvite();
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const arrive = useCallback(() => {
    if (demo) return;
    const passed = stopsAfter(seenKm, journey.arrivals, stories);
    if (!passed.length) return markSeen(journey.km);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setStops(passed), journey.km === 0 ? OPENING_MS : 0);
  }, [demo, journey, stories, seenKm]);

  const steps = log[today]?.steps ?? 0;
  const { previousPlace, nextPlace, stage, stageIndex } = journey;
  const latest = events.at(-1);
  const lastStory = stories.at(-1);
  const ahead = nextStory(journey.km);
  const legLength = nextPlace ? nextPlace.km - previousPlace.km : 1;

  const label = useMemo(() => `Paisaje de la etapa ${stage.name}, con tu caminante en el kilómetro ${formatKm(journey.km)}.`, [stage.name, journey.km]);

  return (
    <div className="trail">
      <Landscape
        km={journey.km}
        from={demo ? journey.km : Math.min(Math.max(0, seenKm), journey.km)}
        date={now}
        weather={weather}
        cloak={cloak}
        inset={inset}
        label={label}
        onTone={setTone}
        onArrive={arrive}
      />

      <header className="trail-head" data-tone={tone ?? undefined}>
        <div>
          <h1>{stage.name}</h1>
          <p>
            Etapa {stageIndex + 1} de {STAGES.length}
          </p>
        </div>
        <a className="icon-button on-sky" href={href('ajustes')} aria-label="Ajustes">
          <Settings aria-hidden="true" />
        </a>
      </header>

      <section className="panel" ref={panelRef} aria-label="Tu avance">
        {demo ? (
          <DemoControls />
        ) : (
          <>
            <TrailNotice />
            <div className="today">
              <p className="today-steps">
                <strong>{formatInt(steps)}</strong> pasos hoy
              </p>
              <p className="today-detail">
                {formatKm(stepsToKm(steps, stride))} km · {steps >= profile.goal ? 'meta cumplida' : `meta de ${formatInt(profile.goal)}`}
              </p>
              <button type="button" className={phone ? 'button' : 'button primary'} onClick={() => setLogging(true)} aria-label={phone ? 'Añadir pasos' : 'Anotar pasos'}>
                <Plus aria-hidden="true" />
                <span>
                  {phone ? 'Añadir' : 'Anotar'}
                  <span className="if-room"> pasos</span>
                </span>
              </button>
            </div>
          </>
        )}

        <div className="leg">
          {nextPlace ? (
            <>
              <p className="leg-next">
                <strong>{nextPlace.name}</strong>
                <span>a {formatKm(Math.max(0.1, nextPlace.km - journey.km))} km</span>
              </p>
              <Meter value={(journey.km - previousPlace.km) / legLength} label={`Avance de ${previousPlace.name} a ${nextPlace.name}`} />
            </>
          ) : (
            <p className="leg-next">
              <strong>Has llegado al final del camino</strong>
            </p>
          )}
          <p className="leg-total">
            <span>
              Llevas {formatKm(journey.km)} de {formatInt(ROUTE_KM)} km ({formatPercent(journey.fraction)})
            </span>
            {ahead && <span className="leg-story">Suceso a {formatKm(Math.max(0.1, ahead.km - journey.km))} km</span>}
          </p>
        </div>

        {demo ? (
          <DemoStory last={lastStory} onOpen={setStory} />
        ) : lastStory && (!latest || lastStory.story.km >= latest.km) ? (
          <StoryRow lived={lastStory} when={relativeDay(lastStory.date, today)} onOpen={setStory} />
        ) : (
          latest && (
            <a className="event-row" href={href('diario')}>
              <EventIcon kind={latest.kind} />
              <span>
                <strong>{latest.title}</strong> <span className="event-when">{relativeDay(latest.date, today)}</span>
                <span className="event-text">{latest.text}</span>
              </span>
            </a>
          )
        )}
      </section>

      <LogSteps open={logging} onClose={() => setLogging(false)} />

      {/* Si hay una invitación en pantalla, los sucesos esperan su turno. */}
      <StopsSheet
        stops={invite ? NONE : stops}
        onRead={markSeen}
        onClose={() => {
          setStops(NONE);
          markSeen(journey.km);
        }}
      />
      <StorySheet story={story} onClose={() => setStory(null)} />
    </div>
  );
}

const NONE: Stop[] = [];

function StoryRow({ lived, when, onOpen }: { lived: LivedStory; when?: string; onOpen: (story: StoryEvent) => void }) {
  return (
    <button type="button" className="event-row" onClick={() => onOpen(lived.story)}>
      <StoryIcon story={lived.story} />
      <span>
        <strong>{lived.story.title}</strong> {when && <span className="event-when">{when}</span>}
        <span className="event-text">{lived.story.text}</span>
      </span>
    </button>
  );
}

/** En el modo de prueba se puede ir de suceso en suceso. */
function DemoStory({ last, onOpen }: { last?: LivedStory; onOpen: (story: StoryEvent) => void }) {
  const { demo, journey } = useTrip();
  const before = last && STORY.findLast((s) => s.km < last.story.km);
  const after = nextStory(journey.km);
  const jump = (to: StoryEvent) => setDemo({ ...demo!, km: to.km });

  return (
    <div className="demo-story">
      <button type="button" className="icon-button" disabled={!before} onClick={() => jump(before!)} aria-label="Ir al suceso anterior">
        <ChevronLeft aria-hidden="true" />
      </button>
      {last && <StoryRow lived={last} onOpen={onOpen} />}
      <button type="button" className="icon-button" disabled={!after} onClick={() => jump(after!)} aria-label="Ir al suceso siguiente">
        <ChevronRight aria-hidden="true" />
      </button>
    </div>
  );
}

const WEATHERS: { id: Weather; name: string }[] = [
  { id: 'clear', name: 'Despejado' },
  { id: 'rain', name: 'Lluvia' },
  { id: 'mist', name: 'Niebla' },
  { id: 'snow', name: 'Nieve' },
];

function DemoControls() {
  const { demo, now, journey } = useTrip();
  if (!demo) return null;
  const hour = demo.hour ?? now.getHours() + now.getMinutes() / 60;
  const clock = `${String(Math.floor(hour)).padStart(2, '0')}:${String(Math.round((hour % 1) * 60)).padStart(2, '0')}`;

  return (
    <div className="demo">
      <p className="demo-head">
        <strong>Modo de prueba</strong>
        <button type="button" className="link-button" onClick={() => setDemo(null)}>
          Salir
        </button>
      </p>
      <label className="slider">
        <span>Km {formatInt(journey.km)}</span>
        <input type="range" min={0} max={ROUTE_KM} step={1} value={demo.km} onChange={(e) => setDemo({ ...demo, km: Number(e.target.value) })} />
      </label>
      <label className="slider">
        <span>{clock} h</span>
        <input type="range" min={0} max={23.75} step={0.25} value={hour} onChange={(e) => setDemo({ ...demo, hour: Number(e.target.value) })} />
      </label>
      <div className="segments" role="group" aria-label="Tiempo">
        {WEATHERS.map((w) => (
          <button key={w.id} type="button" aria-pressed={(demo.weather ?? 'clear') === w.id} onClick={() => setDemo({ ...demo, weather: w.id })}>
            {w.name}
          </button>
        ))}
      </div>
    </div>
  );
}
