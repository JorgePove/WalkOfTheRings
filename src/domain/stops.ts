import type { Arrival } from './journey';
import type { LivedStory } from './story';

/** Un alto en el camino: un lugar, un suceso de la historia o las dos cosas a la vez. */
export interface Stop {
  km: number;
  arrival?: Arrival;
  lived?: LivedStory;
}

/** Todo lo que se ha pasado desde el último kilómetro visto, en orden. El de salida solo cuenta como suceso. */
export function stopsAfter(seenKm: number, arrivals: Arrival[], stories: LivedStory[]): Stop[] {
  const stops = new Map<number, Stop>();
  for (const arrival of arrivals) if (arrival.place.km > Math.max(0, seenKm)) stops.set(arrival.place.km, { km: arrival.place.km, arrival });
  for (const lived of stories) if (lived.story.km > seenKm) stops.set(lived.story.km, { ...stops.get(lived.story.km), km: lived.story.km, lived });
  return [...stops.values()].sort((a, b) => a.km - b.km);
}
