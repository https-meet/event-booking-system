import { RefreshCw } from 'lucide-react';
import { EventItem } from '../../types/event';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { EventCard } from './EventCard';

function EventCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
    >
      <div className="h-5 w-24 rounded-full bg-slate-200" />
      <div className="mt-4 h-6 w-3/4 rounded bg-slate-200" />
      <div className="mt-3 h-4 w-1/2 rounded bg-slate-100" />
      <div className="mt-2 h-4 w-2/3 rounded bg-slate-100" />
      <div className="mt-6 h-2 w-full rounded-full bg-slate-100" />
      <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
        <div className="h-6 w-20 rounded bg-slate-200" />
        <div className="h-9 w-20 rounded-lg bg-slate-200" />
      </div>
    </div>
  );
}

export function EventGrid({
  events,
  loading,
  error,
  hasActiveFilters,
  onRetry,
  onClearFilters,
  onBook,
}: {
  events: EventItem[];
  loading: boolean;
  error: string | null;
  hasActiveFilters: boolean;
  onRetry: () => void;
  onClearFilters: () => void;
  onBook: (event: EventItem) => void;
}) {
  if (loading) {
    return (
      <div
        aria-label="Loading events"
        className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
      >
        {Array.from({ length: 6 }, (_, index) => (
          <EventCardSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 px-6 py-10 text-center"
      >
        <p className="text-base font-semibold text-rose-900">{error}</p>
        <Button variant="secondary" onClick={onRetry} className="mt-4">
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          Retry
        </Button>
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <EmptyState
        title={hasActiveFilters ? 'No events match your filters' : 'No upcoming events yet'}
        message={
          hasActiveFilters
            ? 'Try widening your date range, price cap, or search keywords.'
            : 'Check back soon for new concerts, conferences, sports, and theatre shows.'
        }
        action={
          hasActiveFilters ? (
            <Button variant="secondary" onClick={onClearFilters}>
              Clear filters
            </Button>
          ) : undefined
        }
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {events.map((event) => (
        <EventCard key={event.id} event={event} onBook={onBook} />
      ))}
    </div>
  );
}
