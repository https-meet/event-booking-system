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
  const debouncedValidation = useMemo(() => validateEventFilters(debouncedDraft), [debouncedDraft]);
  const hasActiveFilters = Object.keys(debouncedValidation.params).length > 0;

  const { events, loading, error, filterError, reload, clearFilterError } = useEvents(
    debouncedValidation.params,
    debouncedValidation.isValid,
  );
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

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
    <div>
      <section className="bg-gradient-to-br from-indigo-950 via-indigo-900 to-violet-800 px-4 py-10 text-white sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <div className="max-w-2xl">
            <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
              Live events, zero hassle.
            </h1>
            <p className="mt-2 text-sm text-indigo-100 sm:text-base">
              Discover concerts, tech conferences, sports finals, and theatre nights near you.
            </p>
          </div>
          <EventFilters
            draft={draft}
            errors={liveValidation.errors}
            serverError={liveValidation.isValid ? filterError : null}
            onChange={setDraft}
            onReset={handleResetFilters}
          />
        </div>
      </section>

      <PageContainer>
        {routeNotice && (
          <div
            role="status"
            className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900"
          >
            {routeNotice}
          </div>
        )}

        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900">Upcoming Events</h2>
          {!loading && !error && (
            <span className="text-sm text-slate-600">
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
      </PageContainer>

      <BookTicketsModal
        event={selectedEvent}
        onClose={() => setSelectedEvent(null)}
        onBooked={handleBooked}
      />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
