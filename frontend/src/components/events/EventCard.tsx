import { EventItem } from '../../types/event';

export function EventCard({
  event,
  onBook: _onBook,
}: {
  event: EventItem;
  onBook: (event: EventItem) => void;
}) {
  return <div>{event.name}</div>;
}
