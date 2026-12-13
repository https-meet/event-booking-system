import { MapPin } from 'lucide-react';
import { EventItem } from '../../types/event';
import { getEventBookingStatus, getSeatLevel } from '../../utils/eventStatus';
import { formatDateParts } from '../../utils/formatDateTime';
import { formatPrice } from '../../utils/formatPrice';
import { Badge } from '../ui/Badge';
import { getCategoryTone } from '../ui/badgeTones';
import { Button } from '../ui/Button';
import { Ticket, TicketStamp } from '../ui/ticket';

export function EventCard({
  event,
  onBook,
}: {
  event: EventItem;
  onBook: (event: EventItem) => void;
}) {
  const status = getEventBookingStatus(event);
  const seatLevel = getSeatLevel(event.seatsAvailable, event.totalSeats);
  const dateParts = formatDateParts(event.startsAt);
  const ratio =
    event.totalSeats > 0 ? Math.min(100, (event.seatsAvailable / event.totalSeats) * 100) : 0;

  const stamp: TicketStamp =
    status.reason === 'SOLD_OUT' ? 'SOLD_OUT' : status.reason === 'STARTED' ? 'STARTED' : null;

  const meterFillClass =
    seatLevel === 'sold' ? 'bg-danger' : seatLevel === 'low' ? 'bg-caution' : 'bg-ink';

  return (
    <Ticket category={event.category} dateParts={dateParts} muted={status.disabled} stamp={stamp}>
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <Badge tone={getCategoryTone(event.category)}>{event.category}</Badge>
          <span className="font-mono text-xs text-ink-3">{event.code}</span>
        </div>

        <h2 className="font-display text-2xl leading-tight font-bold tracking-tight text-ink">
          {event.name}
        </h2>

        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-ink-2">
          <MapPin className="h-4 w-4 shrink-0 text-ink-3" aria-hidden="true" />
          <span className="truncate">{event.venue}</span>
        </p>

        <div className="mt-4">
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
            <span className="font-mono text-ink-2 tabular-nums">
              {event.seatsAvailable} / {event.totalSeats} seats left
            </span>
            {seatLevel === 'low' && (
              <span className="font-semibold tracking-wider text-caution uppercase">Few left</span>
            )}
          </div>
          <div className="h-1 w-full bg-line">
            <div
              className={`h-full transition-colors duration-150 ${meterFillClass}`}
              style={{ width: `${ratio}%` }}
            />
          </div>
        </div>
      </div>

      <div className="mt-4 flex items-end justify-between gap-3 border-t border-line pt-3.5">
        <div>
          <span className="block font-display text-2xl leading-none font-bold text-ink tabular-nums">
            {event.priceMinor === 0 ? 'Free' : formatPrice(event.priceMinor)}
          </span>
          {event.priceMinor > 0 && (
            <span className="mt-1 block text-xs text-ink-3">per ticket</span>
          )}
        </div>
        <Button
          disabled={status.disabled}
          onClick={() => onBook(event)}
          variant={status.disabled ? 'secondary' : 'primary'}
        >
          {status.label}
        </Button>
      </div>
    </Ticket>
  );
}
