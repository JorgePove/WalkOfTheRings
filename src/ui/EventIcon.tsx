import { CloudRain, Gem, Handshake, Signpost, Tent, type LucideIcon } from 'lucide-react';
import type { EventKind } from '../domain/events';
import { storyTimeAt } from '../domain/fellowship';
import type { StoryEvent } from '../domain/story';
import { Portrait } from './Portrait';
import { isWhite } from './Story';

const ICONS: Record<EventKind, LucideIcon> = {
  clima: CloudRain,
  campamento: Tent,
  encuentro: Handshake,
  atajo: Signpost,
  hallazgo: Gem,
};

export function EventIcon({ kind }: { kind: EventKind }) {
  const Icon = ICONS[kind];
  return (
    <span className="event-icon" aria-hidden="true">
      <Icon />
    </span>
  );
}

/** El personaje principal de un suceso de la historia. */
export function StoryIcon({ story }: { story: StoryEvent }) {
  return <Portrait who={story.who[0]} white={isWhite(storyTimeAt(story.km))} size={44} />;
}
