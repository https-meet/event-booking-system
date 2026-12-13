import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin } from 'lucide-react';
import { cancelBookingApi } from '../api/bookings.api';
import { ApiError } from '../api/client';
import { PageContainer } from '../components/layout/PageContainer';
import { EventPoster } from '../components/events/EventPoster';
import { Badge } from '../components/ui/Badge';
import { getCategoryTone } from '../components/ui/badgeTones';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState } from '../components/ui/ErrorState';
import { Ticket } from '../components/ui/ticket';
import { Toast, ToastMessage } from '../components/ui/Toast';
import { useMyBookings } from '../hooks/useMyBookings';
import { BookingWithEvent } from '../types/booking';
import { shortBookingRef } from '../utils/bookingRef';
import { formatDateParts, formatDateTime } from '../utils/formatDateTime';
import { formatPrice } from '../utils/formatPrice';

function BookingCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="flex animate-pulse overflow-hidden rounded-xs border border-line bg-surface"
    >
      <div className="w-[72px] shrink-0 bg-line sm:w-[88px]" />
      <div className="flex flex-1 flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
        <div className="flex-1 space-y-3">
          <div className="flex gap-2">
            <div className="h-4 w-20 rounded-xs bg-line" />
            <div className="h-4 w-20 rounded-xs bg-line" />
          </div>
          <div className="h-6 w-1/2 rounded-xs bg-line" />
          <div className="h-4 w-1/3 rounded-xs bg-paper" />
        </div>
        <div className="h-10 w-28 rounded-xs bg-paper" />
      </div>
    </div>
  );
}

export function MyBookingsPage() {
  const { bookings, loading, error, reload } = useMyBookings();
  const [bookingToCancel, setBookingToCancel] = useState<BookingWithEvent | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  function openCancelDialog(booking: BookingWithEvent) {
    setCancelError(null);
    setBookingToCancel(booking);
  }

  function closeCancelDialog() {
    if (cancelling) return;
    setBookingToCancel(null);
    setCancelError(null);
  }

  async function handleConfirmCancel() {
    if (!bookingToCancel) return;
    setCancelError(null);
    setCancelling(true);

    try {
      await cancelBookingApi(bookingToCancel.id);
      setBookingToCancel(null);
      setToast({
        id: Date.now(),
        type: 'success',
        message: `Cancelled booking for ${bookingToCancel.event.name}.`,
      });
      reload();
    } catch (err) {
      setCancelError(err instanceof ApiError ? err.message : 'Unable to cancel booking.');
    } finally {
      setCancelling(false);
    }
  }

  return (
    <PageContainer>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-5">
        <div>
          <h1 className="font-display text-4xl font-bold tracking-tight text-ink uppercase">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-ink-2">
            View your ticket history and cancel upcoming bookings before the event starts.
          </p>
        </div>
        {!loading && !error && (
          <span className="font-mono text-xs tracking-wider text-ink-2 uppercase">
            {bookings.length} {bookings.length === 1 ? 'booking' : 'bookings'}
          </span>
        )}
      </div>

      {loading && (
        <div aria-label="Loading bookings" className="space-y-4">
          {Array.from({ length: 3 }, (_, index) => (
            <BookingCardSkeleton key={index} />
          ))}
        </div>
      )}

      {!loading && error && <ErrorState message={error} onRetry={reload} />}

      {!loading && !error && bookings.length === 0 && (
        <EmptyState
          title="No bookings yet"
          message="You haven't booked any tickets yet. Explore upcoming events to reserve your seats."
          action={
            <Link
              to="/"
              className="inline-flex items-center justify-center rounded-xs bg-ink px-4 py-2 text-sm font-medium text-paper transition-colors hover:bg-ink-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
            >
              Browse events
            </Link>
          }
        />
      )}

      {!loading && !error && bookings.length > 0 && (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isConfirmed = booking.status === 'CONFIRMED';

            return (
              <Ticket
                key={booking.id}
                testId="booking-card"
                category={booking.event.category}
                dateParts={formatDateParts(booking.event.startsAt)}
                muted={!isConfirmed}
                dashed={!isConfirmed}
                stamp={null}
                aside={
                  <>
                    <div className="text-left sm:text-right">
                      <p className="flex items-center gap-1.5 font-mono text-xs tracking-wider text-ink-2 uppercase sm:justify-end">
                        <span>TICKETS</span>
                        <span className="font-semibold text-ink tabular-nums">
                          {booking.tickets}
                        </span>
                      </p>
                      <p
                        data-testid="booking-total"
                        className="mt-1 font-display text-2xl font-bold text-ink tabular-nums"
                      >
                        {formatPrice(booking.totalPriceMinor)}
                      </p>
                    </div>

                    {booking.cancellable === true && (
                      <div className="mt-3 sm:mt-4 sm:flex sm:justify-end">
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => openCancelDialog(booking)}
                        >
                          Cancel booking
                        </Button>
                      </div>
                    )}
                  </>
                }
              >
                <div className="flex items-start gap-3.5">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-xs border border-line bg-paper">
                    <EventPoster
                      code={booking.event.code}
                      category={booking.event.category}
                      name={booking.event.name}
                      imageUrl={booking.event.imageUrl}
                      muted={!isConfirmed}
                      size="thumb"
                    />
                  </div>

                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={getCategoryTone(booking.event.category)}>
                        {booking.event.category}
                      </Badge>
                      <Badge tone={isConfirmed ? 'success' : 'muted'}>
                        {isConfirmed ? 'Confirmed' : 'Cancelled'}
                      </Badge>
                      <span className="font-mono text-xs text-ink-3">{booking.event.code}</span>
                      <span className="font-mono text-xs text-ink-3">
                        REF {shortBookingRef(booking.id)}
                      </span>
                    </div>

                    <h2 className="font-display text-2xl leading-tight font-bold text-ink">
                      {booking.event.name}
                    </h2>

                    <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-2">
                      <span className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-ink-3" aria-hidden="true" />
                        {booking.event.venue}
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 shrink-0 text-ink-3" aria-hidden="true" />
                        {formatDateTime(booking.event.startsAt)}
                      </span>
                    </div>

                    <p className="font-mono text-xs text-ink-3">
                      Booked on <span>{formatDateTime(booking.bookedAt)}</span>
                    </p>
                  </div>
                </div>
              </Ticket>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(bookingToCancel)}
        title="Cancel booking"
        message={
          bookingToCancel
            ? `Cancel ${bookingToCancel.tickets} ${bookingToCancel.tickets === 1 ? 'ticket' : 'tickets'} for ${bookingToCancel.event.name}?`
            : ''
        }
        confirmLabel="Yes, cancel booking"
        confirmVariant="danger"
        loading={cancelling}
        error={cancelError}
        onConfirm={handleConfirmCancel}
        onCancel={closeCancelDialog}
      />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </PageContainer>
  );
}
