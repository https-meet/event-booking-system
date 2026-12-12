import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, RefreshCw, Ticket } from 'lucide-react';
import { cancelBookingApi } from '../api/bookings.api';
import { ApiError } from '../api/client';
import { PageContainer } from '../components/layout/PageContainer';
import { Badge } from '../components/ui/Badge';
import { getCategoryTone } from '../components/ui/badgeTones';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { Toast, ToastMessage } from '../components/ui/Toast';
import { useMyBookings } from '../hooks/useMyBookings';
import { BookingWithEvent } from '../types/booking';
import { formatDateTime } from '../utils/formatDateTime';
import { formatPrice } from '../utils/formatPrice';

function BookingCardSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
    >
      <div className="flex justify-between">
        <div className="h-5 w-24 rounded-full bg-slate-200" />
        <div className="h-5 w-20 rounded-full bg-slate-200" />
      </div>
      <div className="mt-4 h-6 w-1/2 rounded bg-slate-200" />
      <div className="mt-3 h-4 w-1/3 rounded bg-slate-100" />
      <div className="mt-2 h-4 w-1/4 rounded bg-slate-100" />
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
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Bookings</h1>
          <p className="mt-1 text-sm text-slate-600">
            View your ticket history and cancel upcoming bookings before the event starts.
          </p>
        </div>
        {!loading && !error && (
          <span className="text-sm text-slate-600">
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

      {!loading && error && (
        <div
          role="alert"
          className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50 px-6 py-10 text-center"
        >
          <p className="text-sm font-semibold text-rose-800">{error}</p>
          <Button variant="secondary" className="mt-4" onClick={reload}>
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
            Retry
          </Button>
        </div>
      )}

      {!loading && !error && bookings.length === 0 && (
        <EmptyState
          title="No bookings yet"
          message="You haven't booked any tickets yet. Explore upcoming events to reserve your seats."
          action={
            <Link
              to="/"
              className="inline-flex items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 focus-visible:outline-none"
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
              <article
                key={booking.id}
                data-testid="booking-card"
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={getCategoryTone(booking.event.category)}>
                      {booking.event.category}
                    </Badge>
                    <Badge tone={isConfirmed ? 'green' : 'slate'}>
                      {isConfirmed ? 'Confirmed' : 'Cancelled'}
                    </Badge>
                    <span className="text-xs font-medium text-slate-400">{booking.event.code}</span>
                  </div>

                  <h2 className="text-lg font-bold text-slate-900">{booking.event.name}</h2>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                    <span className="flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                      {booking.event.venue}
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                      {formatDateTime(booking.event.startsAt)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500">
                    Booked on <span>{formatDateTime(booking.bookedAt)}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:pt-0">
                  <div className="text-left sm:text-right">
                    <p className="flex items-center gap-1 text-xs font-medium text-slate-500 sm:justify-end">
                      <Ticket className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
                      <span>Tickets:</span>
                      <span className="font-semibold text-slate-800">{booking.tickets}</span>
                    </p>
                    <p
                      data-testid="booking-total"
                      className="mt-1 text-xl font-extrabold text-slate-900"
                    >
                      {formatPrice(booking.totalPriceMinor)}
                    </p>
                  </div>

                  {booking.cancellable === true && (
                    <Button variant="danger" onClick={() => openCancelDialog(booking)}>
                      Cancel booking
                    </Button>
                  )}
                </div>
              </article>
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
