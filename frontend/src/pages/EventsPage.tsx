import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { BookTicketsModal } from '../components/events/BookTicketsModal';
import { EventFilters } from '../components/events/EventFilters';
import { EventGrid } from '../components/events/EventGrid';
import { PageContainer } from '../components/layout/PageContainer';
import { Toast, ToastMessage } from '../components/ui/Toast';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useEvents } from '../hooks/useEvents';
import { Booking } from '../types/booking';
import { EventItem } from '../types/event';
import {
  EMPTY_EVENT_FILTER_DRAFT,
  EventFilterDraft,
  validateEventFilters,
} from '../utils/filterParams';

export function EventsPage() {
  const location = useLocation();
  const routeNotice = (location.state as { notice?: string } | null)?.notice;

  const [draft, setDraft] = useState<EventFilterDraft>(EMPTY_EVENT_FILTER_DRAFT);
  const debouncedDraft = useDebouncedValue(draft, 300);

  const liveValidation = useMemo(() => validateEventFilters(draft), [draft]);
  const debouncedValidation = useMemo(
    () => validateEventFilters(debouncedDraft),
    [debouncedDraft],
  );
  const hasActiveFilters = Object.keys(debouncedValidation.params).length > 0;

  const { events, loading, error, filterError, reload, clearFilterError } = useEvents(
    debouncedValidation.params,
    debouncedValidation.isValid,
  );
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const todayLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
        .format(new Date())
        .toUpperCase(),
    [],
  );

  function handleResetFilters() {
    setDraft(EMPTY_EVENT_FILTER_DRAFT);
    clearFilterError();
  }

  function handleBooked(booking: Booking) {
    setSelectedEvent(null);
    setToast({
      id: Date.now(),
      type: 'success',
      message: `Booked ${booking.tickets} ${booking.tickets === 1 ? 'ticket' : 'tickets'} successfully!`,
    });
    reload();
  }

  return (
    <PageContainer>
      {routeNotice && (
        <div
          role="status"
          className="mb-6 rounded-xs border border-line border-l-4 border-l-caution bg-surface px-4 py-3 text-sm font-medium text-ink"
        >
          {routeNotice}
        </div>
      )}

      <section className="pb-8">
        <p className="font-mono text-xs tracking-wider text-ink-3 uppercase">{todayLabel}</p>
        <h1 className="mt-2 font-display text-4xl leading-none font-bold tracking-tight text-ink uppercase sm:text-[56px]">
          What&apos;s on.
        </h1>
        <div className="mt-3 h-1 w-16 bg-ticket" aria-hidden="true" />
        <p className="mt-3 max-w-2xl text-[15px] text-ink-2">
          Concerts, conferences, matches and plays. Pick a date, pick your seats.
        </p>

        <div className="mt-6">
          <EventFilters
            draft={draft}
            errors={liveValidation.errors}
            serverError={liveValidation.isValid ? filterError : null}
            onChange={setDraft}
            onReset={handleResetFilters}
          />
        </div>
      </section>

      <section aria-label="Upcoming events list" className="pt-4">
        <div className="mb-6 flex items-baseline justify-between border-b border-line pb-3">
          <h2 className="font-display text-[32px] leading-tight font-bold tracking-tight text-ink uppercase">
            Upcoming events
          </h2>
          {!loading && !error && (
            <span className="font-mono text-xs text-ink-3 tabular-nums">
              {events.length} {events.length === 1 ? 'event' : 'events'}
            </span>
          )}
        </div>

        <EventGrid
          events={events}
          loading={loading}
          error={error}
          hasActiveFilters={hasActiveFilters}
          onRetry={reload}
          onClearFilters={handleResetFilters}
          onBook={setSelectedEvent}
        />
      </section>

      <BookTicketsModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onBooked={handleBooked}
      />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </PageContainer>
  );
}
