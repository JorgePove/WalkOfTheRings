import { useTrip } from '../app/trip';
import type { DateKey } from '../domain/dates';
import { frodoDayAt, storyTimeAt } from '../domain/fellowship';
import { formatDay, formatInt, formatKm } from '../domain/format';
import { stageIndexAt } from '../domain/route';
import { castName, type StoryEvent } from '../domain/story';
import { Portrait } from './Portrait';
import { Sheet } from './Sheet';
import { MapCrop, Scenery } from './Still';

/** Día de la historia en que Gandalf vuelve vestido de blanco. */
const WHITE_FROM = 160;
export const isWhite = (time: number) => time > WHITE_FROM;

const cast = new Intl.ListFormat('es', { type: 'conjunction' });

function Cast({ story }: { story: StoryEvent }) {
  return (
    <div className="cast" role="img" aria-label={`Con ${cast.format(story.who.map(castName))}`}>
      {story.who.map((who) => (
        <Portrait key={who} who={who} white={isWhite(storyTimeAt(story.km))} size={40} />
      ))}
    </div>
  );
}

/** Lámina de un suceso: el paisaje del camino o, si pasa lejos, ese trozo del mapa. */
export function StoryPicture({ story }: { story: StoryEvent }) {
  const { cloak } = useTrip();
  const [hour, weather] = story.scene;
  return (
    <div className="story-picture">
      {story.elsewhere ? (
        <MapCrop at={story.elsewhere.at} label={`Mapa con ${story.elsewhere.name} en el centro`} />
      ) : (
        <Scenery km={story.km} stage={stageIndexAt(Math.max(0, story.km - 0.1))} hour={hour} weather={weather} cloak={cloak} label={`Ilustración de «${story.title}»`} />
      )}
      <Cast story={story} />
    </div>
  );
}

/** Lo que cuenta un suceso y en qué día pasó por aquí cada cual. */
export function StoryText({ story, date }: { story: StoryEvent; date: DateKey }) {
  const { dayOf } = useTrip();
  const frodo = formatInt(frodoDayAt(story.km));
  const mine = formatInt(dayOf(date));
  return (
    <>
      {story.elsewhere && <p className="story-where">Mientras tanto, en {story.elsewhere.name}</p>}
      <p className="arrival-text">{story.text}</p>
      <p className="muted">
        {story.km === 0
          ? `Frodo salió un 23 de septiembre. Tú, el ${formatDay(date)}.`
          : story.elsewhere
            ? `Fue el día ${frodo} del viaje de Frodo. Tú llegaste hasta aquí el día ${mine}.`
            : `Frodo pasó por aquí el día ${frodo} de su viaje. Tú, el día ${mine}.`}
      </p>
    </>
  );
}

/** Suceso que comparte kilómetro con un lugar: se cuenta dentro de la ficha del lugar. */
export function StoryInline({ story, date }: { story: StoryEvent; date: DateKey }) {
  return (
    <section className="story-inline">
      <Cast story={story} />
      <h3>{story.title}</h3>
      <StoryText story={story} date={date} />
    </section>
  );
}

export function StorySheet({ story, onClose }: { story: StoryEvent | null; onClose: () => void }) {
  const { stories, journey } = useTrip();
  const lived = story && stories.find((s) => s.story.id === story.id);
  return (
    <Sheet open={story !== null} onClose={onClose} title={story ? (lived ? story.title : 'Algo pasó aquí') : ''} grand>
      {story && (
        <div className="arrival">
          {lived ? (
            <>
              <StoryPicture story={story} />
              <StoryText story={story} date={lived.date} />
            </>
          ) : (
            <p className="arrival-text">
              Es un suceso de la historia, en el kilómetro {formatInt(story.km)}. Te lo cuento cuando llegues: te faltan {formatKm(story.km - journey.km)} km.
            </p>
          )}
        </div>
      )}
    </Sheet>
  );
}
