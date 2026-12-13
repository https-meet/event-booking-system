import { EventItem } from '../../types/event';
import { Button } from '../ui/Button';
import { EmptyState } from '../ui/EmptyState';
import { ErrorState } from '../ui/ErrorState';
import { EventCard } from './EventCard';

function EventTicketSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex animate-pulse flex-col overflow-hidden rounded-xs border border-line bg-surface"
    >
      <div className="aspect-[16/10] w-full bg-line/60" />
      <div className="border-t border-dashed border-line-strong" />
      <div className="flex-1 space-y-2.5 p-4">
        <div className="h-4 w-24 bg-line/80" />
        <div className="h-6 w-3/4 bg-line" />
        <div className="h-4 w-1/2 bg-line/60" />
        <div className="mt-3 flex items-center justify-between border-t border-line pt-3">
          <div className="h-6 w-20 bg-line" />
          <div className="h-8 w-20 bg-line" />
        </div>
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
        className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
      >
        {Array.from({ length: 6 }, (_, index) => (
          <EventTicketSkeleton key={index} />
        ))}
      </div>
    );
  }

  if (error) {
    return <ErrorState message={error} onRetry={onRetry} />;
  }

  if (events.length === 0) {
    return (
      <EmptyState
        title={hasActiveFilters ? 'No events match your filters' : 'Nothing scheduled yet'}
        message={
          hasActiveFilters
            ? 'Try widening your date range, price cap, or search keywords.'
            : 'New events show up here as soon as they are added.'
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
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {events.map((event) => (
        <EventCard key={event.id} event={event} onBook={onBook} />
      ))}
    </div>
  );
}
