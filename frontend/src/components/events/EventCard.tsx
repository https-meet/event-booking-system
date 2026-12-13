import { Clock, MapPin } from 'lucide-react';
import { EventItem } from '../../types/event';
import { getEventBookingStatus, getSeatLevel } from '../../utils/eventStatus';
import { formatDateParts } from '../../utils/formatDateTime';
import { formatPrice } from '../../utils/formatPrice';
import { Badge } from '../ui/Badge';
import { getCategoryTone } from '../ui/badgeTones';
import { Button } from '../ui/Button';
import { TicketPerforation } from '../ui/ticket';
import { EventPoster } from './EventPoster';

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

  const meterFillClass =
    seatLevel === 'sold' ? 'bg-danger' : seatLevel === 'low' ? 'bg-caution' : 'bg-ink';

  return (
    <article
      className={`flex flex-col overflow-hidden rounded-xs border bg-surface shadow-[0_1px_0_rgba(22,24,29,0.06)] transition-colors duration-150 ${
        status.disabled ? 'border-ink-3' : 'border-line hover:border-ink'
      }`}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-paper">
        <EventPoster
          code={event.code}
          category={event.category}
          name={event.name}
          imageUrl={event.imageUrl}
          muted={status.disabled}
        />

        <div className="absolute top-3 left-3 z-10 w-14 rounded-xs border border-paper/20 bg-ink px-2 py-1.5 text-center text-paper">
          <span className="block font-mono text-[10px] font-medium tracking-wider uppercase opacity-85">
            {dateParts.weekday}
          </span>
          <span className="block font-display text-2xl leading-none font-bold tabular-nums">
            {dateParts.day}
          </span>
          <span className="mt-0.5 block font-mono text-[10px] font-medium tracking-wider uppercase opacity-85">
            {dateParts.month}
          </span>
        </div>

        {status.reason === 'SOLD_OUT' && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-3 z-10 -rotate-6 rounded-xs border-2 border-danger bg-surface px-2 py-0.5 font-display text-xs font-bold tracking-widest text-danger uppercase after:content-['SOLD_OUT']"
          />
        )}
        {status.reason === 'STARTED' && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-3 z-10 -rotate-6 rounded-xs border-2 border-ink-2 bg-surface px-2 py-0.5 font-display text-xs font-bold tracking-widest text-ink-2 uppercase after:content-['STARTED']"
          />
        )}
      </div>

      <TicketPerforation />

      <div
        className={`flex flex-1 flex-col justify-between p-5 ${status.disabled ? 'opacity-80' : ''}`}
      >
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

          <p className="mt-1 flex items-center gap-1.5 font-mono text-xs text-ink-3 tabular-nums">
            <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{dateParts.time}</span>
          </p>

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
              <span className="font-mono text-ink-2 tabular-nums">
                {event.seatsAvailable} / {event.totalSeats} seats left
              </span>
              {seatLevel === 'low' && (
                <span className="font-semibold tracking-wider text-caution uppercase">
                  Few left
                </span>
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
      </div>
    </article>
  );
}
