import { Clock, MapPin } from 'lucide-react';
import { EventItem } from '../../types/event';
import { getEventBookingStatus, getSeatLevel } from '../../utils/eventStatus';
import { formatDateParts } from '../../utils/formatDateTime';
import { formatPrice } from '../../utils/formatPrice';
import { Badge } from '../ui/Badge';
import { getCategoryTone } from '../ui/badgeTones';
import { Button } from '../ui/Button';
import { TicketPerforation } from '../ui/ticket';
import { BookActionButton } from './BookActionButton';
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
      <div className="relative aspect-[16/10] w-full overflow-hidden bg-paper">
        <div className="absolute inset-0">
          <EventPoster
            code={event.code}
            category={event.category}
            name={event.name}
            imageUrl={event.imageUrl}
            muted={status.disabled}
          />
        </div>

        <div className="absolute top-2.5 left-2.5 z-10 flex h-12 w-12 flex-col items-center justify-center rounded-xs border border-paper/20 bg-ink text-center text-paper">
          <span className="block font-mono text-[9px] leading-none tracking-wider uppercase opacity-80">
            {dateParts.weekday}
          </span>
          <span className="my-0.5 block font-display text-lg leading-none font-bold tabular-nums">
            {dateParts.day}
          </span>
          <span className="block font-mono text-[9px] leading-none tracking-wider uppercase opacity-80">
            {dateParts.month}
          </span>
        </div>

        {status.reason === 'SOLD_OUT' && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 right-2.5 z-10 -rotate-6 rounded-xs border-2 border-danger bg-surface px-2 py-0.5 font-display text-xs font-bold tracking-widest text-danger uppercase after:content-['SOLD_OUT']"
          />
        )}
        {status.reason === 'STARTED' && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-2.5 right-2.5 z-10 -rotate-6 rounded-xs border-2 border-ink-2 bg-surface px-2 py-0.5 font-display text-xs font-bold tracking-widest text-ink-2 uppercase after:content-['STARTED']"
          />
        )}
      </div>

      <TicketPerforation />

      <div
        className={`flex flex-1 flex-col justify-between p-4 ${status.disabled ? 'opacity-80' : ''}`}
      >
        <div>
          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
            <Badge tone={getCategoryTone(event.category)}>{event.category}</Badge>
            <span className="font-mono text-xs text-ink-3">{event.code}</span>
          </div>

          <h2 className="line-clamp-1 font-display text-[22px] leading-tight font-bold tracking-tight text-ink">
            {event.name}
          </h2>

          <div className="mt-1.5 flex items-center justify-between gap-3 text-xs text-ink-2">
            <p className="flex min-w-0 items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-3" aria-hidden="true" />
              <span className="truncate">{event.venue}</span>
            </p>
            <p className="flex shrink-0 items-center gap-1 font-mono text-ink-3 tabular-nums">
              <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{dateParts.time}</span>
            </p>
          </div>

          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between gap-2 text-xs">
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

        <div className="mt-3 flex items-end justify-between gap-3 border-t border-line pt-3">
          <div>
            <span className="block font-display text-[22px] leading-none font-bold text-ink tabular-nums">
              {event.priceMinor === 0 ? 'Free' : formatPrice(event.priceMinor)}
            </span>
            {event.priceMinor > 0 && (
              <span className="mt-0.5 block text-[11px] text-ink-3">per ticket</span>
            )}
          </div>
          {status.disabled ? (
            <Button size="sm" disabled variant="secondary">
              {status.label}
            </Button>
          ) : (
            <BookActionButton label={status.label} onClick={() => onBook(event)} />
          )}
        </div>
      </div>
    </article>
  );
}
