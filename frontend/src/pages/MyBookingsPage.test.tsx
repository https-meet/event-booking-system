import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as bookingsApi from '../api/bookings.api';
import { ApiError } from '../api/client';
import { BookingWithEvent } from '../types/booking';
import { MyBookingsPage } from './MyBookingsPage';

vi.mock('../api/bookings.api');

function normalizeWs(value: string | null): string {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

const sampleBookings: BookingWithEvent[] = [
  {
    id: 'b-newest',
    eventId: 'e1',
    tickets: 2,
    unitPriceMinor: 150000,
    totalPriceMinor: 300000,
    bookedAt: '2026-12-20T10:00:00.000Z',
    cancelledAt: null,
    status: 'CONFIRMED',
    cancellable: true,
    event: {
      id: 'e1',
      code: 'CONC-001',
      name: 'Arijit Live',
      venue: 'DY Patil Stadium',
      category: 'CONCERT',
      startsAt: '2026-12-25T13:30:00.000Z',
      imageUrl: null,
    },
  },
  {
    id: 'b-started',
    eventId: 'e2',
    tickets: 1,
    unitPriceMinor: 100000,
    totalPriceMinor: 100000,
    bookedAt: '2026-12-18T08:00:00.000Z',
    cancelledAt: null,
    status: 'CONFIRMED',
    cancellable: false,
    event: {
      id: 'e2',
      code: 'CONF-002',
      name: 'AI Summit',
      venue: 'Bangalore Convention Centre',
      category: 'CONFERENCE',
      startsAt: '2026-12-12T06:30:00.000Z',
      imageUrl: null,
    },
  },
  {
    id: 'b-cancelled',
    eventId: 'e3',
    tickets: 3,
    unitPriceMinor: 50000,
    totalPriceMinor: 150000,
    bookedAt: '2026-12-15T12:00:00.000Z',
    cancelledAt: '2026-12-16T09:00:00.000Z',
    status: 'CANCELLED',
    cancellable: false,
    event: {
      id: 'e3',
      code: 'THEA-003',
      name: 'Macbeth Encore',
      venue: 'Prithvi Theatre',
      category: 'THEATRE',
      startsAt: '2026-12-29T14:00:00.000Z',
      imageUrl: null,
    },
  },
];

function renderPage() {
  return render(
    <MemoryRouter>
      <MyBookingsPage />
    </MemoryRouter>,
  );
}

describe('MyBookingsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading skeleton then bookings in API order with formatted fields and strict Cancel button visibility', async () => {
    let resolveLoad!: (value: { bookings: BookingWithEvent[] }) => void;
    vi.mocked(bookingsApi.fetchMyBookingsApi).mockReturnValueOnce(
      new Promise((resolve) => {
        resolveLoad = resolve;
      }),
    );

    renderPage();
    expect(screen.getByLabelText('Loading bookings')).toBeInTheDocument();

    resolveLoad({ bookings: sampleBookings });

    const cards = await screen.findAllByTestId('booking-card');
    expect(cards).toHaveLength(3);

    // Order matches API order (newest first)
    expect(within(cards[0]).getByRole('heading', { name: 'Arijit Live' })).toBeInTheDocument();
    expect(within(cards[1]).getByRole('heading', { name: 'AI Summit' })).toBeInTheDocument();
    expect(within(cards[2]).getByRole('heading', { name: 'Macbeth Encore' })).toBeInTheDocument();

    // First card details
    expect(within(cards[0]).getByText('DY Patil Stadium')).toBeInTheDocument();
    expect(within(cards[0]).getByText('25 Dec 2026, 7:00 pm')).toBeInTheDocument();
    expect(within(cards[0]).getByText('20 Dec 2026, 3:30 pm')).toBeInTheDocument();
    expect(within(cards[0]).getByText('2')).toBeInTheDocument();
    expect(normalizeWs(within(cards[0]).getByTestId('booking-total').textContent)).toBe('₹3,000');
    expect(within(cards[0]).getByText('Confirmed')).toBeInTheDocument();
    expect(within(cards[0]).getByRole('button', { name: 'Cancel booking' })).toBeInTheDocument();

    // Confirmed but cancellable === false must NOT have a Cancel button
    expect(within(cards[1]).getByText('Confirmed')).toBeInTheDocument();
    expect(
      within(cards[1]).queryByRole('button', { name: 'Cancel booking' }),
    ).not.toBeInTheDocument();

    // Cancelled badge and no Cancel button
    expect(within(cards[2]).getByText('Cancelled')).toBeInTheDocument();
    expect(
      within(cards[2]).queryByRole('button', { name: 'Cancel booking' }),
    ).not.toBeInTheDocument();
  });

  it('shows empty state with link to events page when user has no bookings', async () => {
    vi.mocked(bookingsApi.fetchMyBookingsApi).mockResolvedValueOnce({ bookings: [] });

    renderPage();

    expect(await screen.findByText('No bookings yet')).toBeInTheDocument();
    const eventsLink = screen.getByRole('link', { name: /browse events/i });
    expect(eventsLink).toHaveAttribute('href', '/');
  });

  it('shows error state with retry button and reloads when clicked', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingsApi.fetchMyBookingsApi)
      .mockRejectedValueOnce(new ApiError('Server unavailable.', 503, 'INTERNAL_ERROR'))
      .mockResolvedValueOnce({ bookings: [sampleBookings[0]] });

    renderPage();

    expect(await screen.findByRole('alert')).toHaveTextContent('Server unavailable.');

    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('heading', { name: 'Arijit Live' })).toBeInTheDocument();
  });

  it('cancels a booking via ConfirmDialog, shows toast, and refreshes list', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingsApi.fetchMyBookingsApi)
      .mockResolvedValueOnce({ bookings: [sampleBookings[0]] })
      .mockResolvedValueOnce({
        bookings: [{ ...sampleBookings[0], status: 'CANCELLED', cancellable: false }],
      });
    vi.mocked(bookingsApi.cancelBookingApi).mockResolvedValueOnce({
      booking: { ...sampleBookings[0], status: 'CANCELLED' },
    });

    renderPage();

    const cancelBtn = await screen.findByRole('button', { name: 'Cancel booking' });
    await user.click(cancelBtn);

    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Yes, cancel booking' }));

    await waitFor(() => {
      expect(bookingsApi.cancelBookingApi).toHaveBeenCalledWith('b-newest');
    });

    expect(await screen.findByRole('status')).toHaveTextContent(/cancelled/i);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Cancelled')).toBeInTheDocument();
  });

  it('shows 409 EVENT_ALREADY_STARTED error inside ConfirmDialog when cancellation fails', async () => {
    const user = userEvent.setup();
    vi.mocked(bookingsApi.fetchMyBookingsApi).mockResolvedValueOnce({
      bookings: [sampleBookings[0]],
    });
    vi.mocked(bookingsApi.cancelBookingApi).mockRejectedValueOnce(
      new ApiError(
        'Cannot cancel bookings for an event that has started.',
        409,
        'EVENT_ALREADY_STARTED',
      ),
    );

    renderPage();

    await user.click(await screen.findByRole('button', { name: 'Cancel booking' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Yes, cancel booking' }));

    const dialogAlert = await within(dialog).findByRole('alert');
    expect(dialogAlert).toHaveTextContent('Cannot cancel bookings for an event that has started.');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('renders a 56px poster thumbnail when imageUrl is present and aria-hidden fallback when null', async () => {
    vi.mocked(bookingsApi.fetchMyBookingsApi).mockResolvedValueOnce({
      bookings: [
        {
          ...sampleBookings[0],
          event: { ...sampleBookings[0].event, imageUrl: '/posters/concert-01.svg' },
        },
        sampleBookings[1],
      ],
    });

    renderPage();

    const cards = await screen.findAllByTestId('booking-card');
    const img = within(cards[0]).getByRole('img', { name: 'Arijit Live poster' });
    expect(img).toHaveAttribute('src', '/posters/concert-01.svg');
    expect(within(cards[1]).queryByRole('img')).not.toBeInTheDocument();
    expect(within(cards[1]).getByTestId('poster-fallback')).toHaveAttribute('aria-hidden', 'true');
  });
});
