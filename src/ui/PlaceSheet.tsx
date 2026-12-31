import { useTrip } from '../app/trip';
import { formatFullDay, formatInt, formatKm, plural } from '../domain/format';
import { dailyAverage, stepsToKm } from '../domain/journey';
import type { Place } from '../domain/route';
import { Sheet } from './Sheet';
import { Still } from './Still';
import { StoryInline } from './Story';

/** Ficha de un lugar del camino, desde cualquiera de los mapas. */
export function PlaceSheet({ place, onClose }: { place: Place | null; onClose: () => void }) {
  const { journey, stories, cloak, log, startDate, today, stride } = useTrip();
  const arrival = place && journey.arrivals.find((a) => a.place.id === place.id);
  const lived = place && stories.find((s) => s.story.km === place.km);
  const left = place ? place.km - journey.km : 0;
  const average = dailyAverage(log, startDate, today);
  const days = average ? Math.ceil(left / stepsToKm(average, stride)) : null;
  const known = place && (arrival || place.kind === 'place' || place === journey.nextPlace);

  return (
    <Sheet open={place !== null} onClose={onClose} title={place ? (known ? place.name : 'Por descubrir') : ''} grand>
      {place && (
        <div className="arrival">
          {arrival ? (
            <>
              <Still place={place} cloak={cloak} />
              <p className="arrival-text">{place.text}</p>
              <p className="muted">
                Kilómetro {formatInt(place.km)}. {place.km === 0 ? 'Saliste' : 'Llegaste'} el {formatFullDay(arrival.date)}.
              </p>
              {lived && <StoryInline story={lived.story} date={lived.date} />}
            </>
          ) : (
            <p className="arrival-text">
              Está en el kilómetro {formatInt(place.km)}. Te faltan {formatKm(left)} km
              {days ? `: ${days === 1 ? 'cerca de un día' : `unos ${plural(days, 'día', 'días')}`} a tu ritmo actual.` : '.'}
            </p>
          )}
        </div>
      )}
    </Sheet>
  );
}
