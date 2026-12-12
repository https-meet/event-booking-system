import { Booking } from '../../types/booking';
import { EventItem } from '../../types/event';

export function BookTicketsModal({
  event,
  onClose: _onClose,
  onBooked: _onBooked,
}: {
  event: EventItem | null;
  onClose: () => void;
  onBooked: (booking: Booking) => void;
}) {
  if (!event) return null;
  return <div>Modal Stub</div>;
}
