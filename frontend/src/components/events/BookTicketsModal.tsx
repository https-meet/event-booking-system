import { FormEvent, useState } from 'react';
import { Calendar, MapPin, Minus, Plus } from 'lucide-react';
import { bookTicketsApi } from '../../api/bookings.api';
import { ApiError } from '../../api/client';
import { Booking } from '../../types/booking';
import { EventItem } from '../../types/event';
import { formatDateTime } from '../../utils/formatDateTime';
import { formatPrice } from '../../utils/formatPrice';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';

/**
 * Keying the inner form by event.id resets ticket quantity cleanly whenever a
 * different event is selected without resetting state inside a useEffect.
 */
export function BookTicketsModal({
  event,
  onClose,
  onBooked,
}: {
  event: EventItem | null;
  onClose: () => void;
  onBooked: (booking: Booking) => void;
}) {
  if (!event) return null;

  return (
    <BookTicketsModalForm key={event.id} event={event} onClose={onClose} onBooked={onBooked} />
  );
}

function BookTicketsModalForm({
  event,
  onClose,
  onBooked,
}: {
  event: EventItem;
  onClose: () => void;
  onBooked: (booking: Booking) => void;
}) {
  const [tickets, setTickets] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const maxSeats = Math.max(1, event.seatsAvailable);

  function clampTickets(next: number): number {
    if (!Number.isFinite(next)) return 1;
    return Math.min(maxSeats, Math.max(1, Math.trunc(next)));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await bookTicketsApi(event.id, tickets);
      onBooked(response.booking);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal open title={`Book tickets — ${event.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="rounded-xs border border-line bg-paper p-3.5 text-sm">
          <p className="font-display text-xl font-bold text-ink">{event.name}</p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-ink-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-3" aria-hidden="true" />
            <span>{event.venue}</span>
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 font-mono text-xs text-ink-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-ink-3" aria-hidden="true" />
            <span>{formatDateTime(event.startsAt)}</span>
          </p>
          <p className="mt-2 font-mono text-xs text-ink-2 tabular-nums">
            {event.seatsAvailable} seats left ·{' '}
            {event.priceMinor === 0 ? 'Free' : `${formatPrice(event.priceMinor)} each`}
          </p>
        </div>

        <div className="border-t border-dashed border-line-strong pt-4">
          <label
            htmlFor="ticket-quantity"
            className="mb-2 block text-xs font-semibold tracking-wider text-ink-2 uppercase"
          >
            Number of tickets
          </label>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              aria-label="Decrease tickets"
              disabled={tickets <= 1 || submitting}
              onClick={() => setTickets((prev) => clampTickets(prev - 1))}
              className="h-10 w-10 px-0"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </Button>
            <input
              id="ticket-quantity"
              type="number"
              min={1}
              max={maxSeats}
              value={tickets}
              onChange={(e) => setTickets(clampTickets(Number(e.target.value)))}
              className="h-10 w-20 rounded-xs border border-line-strong bg-surface px-3 text-center font-mono text-sm font-medium text-ink tabular-nums focus:border-ink focus:outline-none"
            />
            <Button
              variant="secondary"
              aria-label="Increase tickets"
              disabled={tickets >= maxSeats || submitting}
              onClick={() => setTickets((prev) => clampTickets(prev + 1))}
              className="h-10 w-10 px-0"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="flex items-baseline justify-between border-t border-dashed border-line-strong pt-4">
          <span className="text-xs font-semibold tracking-wider text-ink-2 uppercase">Total</span>
          <span
            data-testid="booking-total"
            className="font-display text-2xl font-bold text-ink tabular-nums"
          >
            {event.priceMinor === 0 ? 'Free' : formatPrice(event.priceMinor * tickets)}
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xs border border-line border-l-4 border-l-danger bg-paper px-3 py-2 text-sm font-medium text-danger"
          >
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 border-t border-line pt-4">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="accent" loading={submitting}>
            Confirm booking
          </Button>
        </div>
      </form>
    </Modal>
  );
}
