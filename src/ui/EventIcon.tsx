import { CloudRain, Gem, Handshake, Signpost, Tent, type LucideIcon } from 'lucide-react';
import type { EventKind } from '../domain/events';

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
