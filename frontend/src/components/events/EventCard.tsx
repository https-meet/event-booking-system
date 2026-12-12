import { Calendar, MapPin } from 'lucide-react';
import { EventItem } from '../../types/event';
import { getEventBookingStatus } from '../../utils/eventStatus';
import { formatDateTime } from '../../utils/formatDateTime';
import { formatPrice } from '../../utils/formatPrice';
import { Badge } from '../ui/Badge';
import { getCategoryTone } from '../ui/badgeTones';
import { Button } from '../ui/Button';

export function EventCard({
  event,
  onBook,
}: {
  event: EventItem;
  onBook: (event: EventItem) => void;
}) {
  const status = getEventBookingStatus(event);
  const ratio =
    event.totalSeats > 0 ? Math.min(100, (event.seatsAvailable / event.totalSeats) * 100) : 0;

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div>
        <div className="mb-3 flex items-start justify-between gap-3">
          <Badge tone={getCategoryTone(event.category)}>{event.category}</Badge>
          <span className="text-xs font-medium text-slate-400">{event.code}</span>
        </div>

        <h2 className="text-lg font-bold text-slate-900">{event.name}</h2>

        <div className="mt-3 space-y-1.5 text-sm text-slate-600">
          <p className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-indigo-500" aria-hidden="true" />
            <span>{event.venue}</span>
          </p>
          <p className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-indigo-500" aria-hidden="true" />
            <span>{formatDateTime(event.startsAt)}</span>
          </p>
        </div>

        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-600">
            <span>Seats remaining</span>
            <span>
              {event.seatsAvailable} / {event.totalSeats}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className={`h-full rounded-full transition-all ${
                event.seatsAvailable === 0
                  ? 'bg-rose-400'
                  : ratio <= 20
                    ? 'bg-amber-500'
                    : 'bg-indigo-600'
              }`}
              style={{ width: `${ratio}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <div>
          <span className="block text-xs text-slate-500">Ticket price</span>
          <span className="text-lg font-bold text-slate-900">{formatPrice(event.priceMinor)}</span>
        </div>
        <Button
          disabled={status.disabled}
          onClick={() => onBook(event)}
          variant={status.disabled ? 'secondary' : 'primary'}
        >
          {status.label}
        </Button>
      </div>
    </article>
  );
}
