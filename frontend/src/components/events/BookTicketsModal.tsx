import { FormEvent, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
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
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="rounded-xl bg-slate-50 p-3.5 text-sm text-slate-700">
          <p className="font-semibold text-slate-900">{event.venue}</p>
          <p className="mt-0.5 text-xs text-slate-600">{formatDateTime(event.startsAt)}</p>
          <p className="mt-2 text-xs font-medium text-indigo-700">
            {event.seatsAvailable} seats available · {formatPrice(event.priceMinor)} each
          </p>
        </div>

        <div>
          <label
            htmlFor="ticket-quantity"
            className="mb-2 block text-sm font-medium text-slate-700"
          >
            Number of tickets
          </label>
          <div className="flex items-center gap-3">
            <Button
              variant="secondary"
              aria-label="Decrease tickets"
              disabled={tickets <= 1 || submitting}
              onClick={() => setTickets((prev) => clampTickets(prev - 1))}
              className="px-3"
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
              className="w-20 rounded-lg border border-slate-300 px-3 py-2 text-center text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200 focus:outline-none"
            />
            <Button
              variant="secondary"
              aria-label="Increase tickets"
              disabled={tickets >= maxSeats || submitting}
              onClick={() => setTickets((prev) => clampTickets(prev + 1))}
              className="px-3"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </div>

        <div className="flex items-center justify-between rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-3">
          <span className="text-sm font-medium text-indigo-950">Total amount</span>
          <span data-testid="booking-total" className="text-lg font-bold text-indigo-700">
            {formatPrice(event.priceMinor * tickets)}
          </span>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm font-medium text-rose-700"
          >
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Confirm booking
          </Button>
        </div>
      </form>
    </Modal>
  );
}
