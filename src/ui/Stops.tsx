import { useEffect, useState } from 'react';
import { useTrip } from '../app/trip';
import { formatInt } from '../domain/format';
import { ROUTE_KM } from '../domain/route';
import type { Stop } from '../domain/stops';
import { Sheet } from './Sheet';
import { Still } from './Still';
import { StoryInline, StoryPicture, StoryText } from './Story';

interface Props {
  stops: Stop[];
  /** Avisa de cada alto ya leído, para no repetirlo si se cierra la app a medias. */
  onRead: (km: number) => void;
  onClose: () => void;
}

/** Cuenta, uno a uno, los lugares y sucesos por los que se acaba de pasar. */
export function StopsSheet({ stops, onRead, onClose }: Props) {
  const { cloak } = useTrip();
  const [index, setIndex] = useState(0);
  useEffect(() => setIndex(0), [stops]);

  const stop = stops[Math.min(index, stops.length - 1)];
  const left = stops.length - index - 1;

  return (
    <Sheet open={stops.length > 0} onClose={onClose} title={stop ? (stop.arrival?.place.name ?? stop.lived!.story.title) : ''} grand>
      {stop && (
        <div className="arrival" key={stop.km}>
          {stop.arrival && (
            <>
              <Still place={stop.arrival.place} cloak={cloak} />
              <p className="arrival-text">{stop.arrival.place.text}</p>
              <p className="muted">{stop.km === ROUTE_KM ? 'Has llegado al final.' : `Has llegado al kilómetro ${formatInt(stop.km)}.`}</p>
              {stop.lived && <StoryInline story={stop.lived.story} date={stop.lived.date} />}
            </>
          )}
          {!stop.arrival && stop.lived && (
            <>
              <StoryPicture story={stop.lived.story} />
              <StoryText story={stop.lived.story} date={stop.lived.date} />
            </>
          )}
          {left > 0 ? (
            <div className="stop-nav">
              <button
                type="button"
                className="button primary wide"
                onClick={() => {
                  onRead(stop.km);
                  setIndex(index + 1);
                }}
              >
                Siguiente ({index + 1} de {stops.length})
              </button>
              {left > 1 && (
                <button type="button" className="link-button" onClick={onClose}>
                  Leer el resto en el diario
                </button>
              )}
            </div>
          ) : (
            <button type="button" className="button primary wide" onClick={onClose}>
              {stop.km === ROUTE_KM ? 'Mirar atrás' : stop.km === 0 ? 'En marcha' : 'Seguir andando'}
            </button>
          )}
        </div>
      )}
    </Sheet>
  );
}
