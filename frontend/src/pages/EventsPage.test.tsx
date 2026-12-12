import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as bookingsApi from '../api/bookings.api';
import { ApiError } from '../api/client';
import * as eventsApi from '../api/events.api';
import { EventItem } from '../types/event';
import { EventsPage } from './EventsPage';

vi.mock('../api/events.api');
vi.mock('../api/bookings.api');

const sampleEvent: EventItem = {
  id: 'ev-1',
  code: 'CONC-001',
  name: 'Arijit Live',
  venue: 'Narendra Modi Stadium',
  category: 'CONCERT',
  startsAt: '2099-12-25T13:30:00.000Z',
  priceMinor: 150000,
  totalSeats: 500,
  seatsAvailable: 120,
};

function renderEventsPage() {
  return render(
    <MemoryRouter>
      <EventsPage />
    </MemoryRouter>,
  );
}

describe('EventsPage dashboard, filters, and booking flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads upcoming events, searches with converted filter params, and resets back to full list', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.fetchUpcomingEventsApi).mockResolvedValue({ events: [sampleEvent] });
    vi.mocked(eventsApi.searchEventsApi).mockResolvedValue({ events: [] });

    renderEventsPage();

    expect(await screen.findByText('Arijit Live')).toBeInTheDocument();
    expect(eventsApi.fetchUpcomingEventsApi).toHaveBeenCalledTimes(1);

    await user.type(screen.getByLabelText(/event name/i), 'Arijit');
    await user.type(screen.getByLabelText(/min price/i), '500');

    await waitFor(
      () => {
        expect(eventsApi.searchEventsApi).toHaveBeenCalledWith({
          name: 'Arijit',
          minPrice: 50000,
        });
      },
      { timeout: 1500 },
    );

    expect(await screen.findByText(/no events match your filters/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /reset filters/i }));

    await waitFor(() => {
      expect(eventsApi.fetchUpcomingEventsApi).toHaveBeenCalledTimes(2);
    });
  });

  it('shows error state with retry and refreshes events with toast after booking tickets', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.fetchUpcomingEventsApi)
      .mockRejectedValueOnce(new ApiError('Server unavailable', 500, 'INTERNAL_SERVER_ERROR'))
      .mockResolvedValueOnce({ events: [sampleEvent] })
      .mockResolvedValueOnce({
        events: [{ ...sampleEvent, seatsAvailable: 118 }],
      });

    vi.mocked(bookingsApi.bookTicketsApi).mockResolvedValue({
      booking: {
        id: 'b-1',
        eventId: 'ev-1',
        tickets: 2,
        unitPriceMinor: 150000,
        totalPriceMinor: 300000,
        bookedAt: '2026-12-12T10:00:00.000Z',
        cancelledAt: null,
        status: 'CONFIRMED',
      },
    });

    renderEventsPage();

    expect(await screen.findByText('Server unavailable')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /retry/i }));

    expect(await screen.findByText('Arijit Live')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Book' }));
    await user.click(screen.getByRole('button', { name: /increase tickets/i }));
    await user.click(screen.getByRole('button', { name: /confirm booking/i }));

    expect(await screen.findByText(/booked 2 tickets/i)).toBeInTheDocument();
    await waitFor(() => {
      expect(screen.getByText(/118 \/ 500/)).toBeInTheDocument();
    });
  });

  it('reproduces bug: selecting dateFrom later than dateTo shows inline error, keeps event grid, and skips API call', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.fetchUpcomingEventsApi).mockResolvedValue({ events: [sampleEvent] });
    vi.mocked(eventsApi.searchEventsApi).mockRejectedValue(
      new ApiError('Validation failed', 400, 'VALIDATION_ERROR'),
    );

    renderEventsPage();
    expect(await screen.findByText('Arijit Live')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Date from'), '2026-12-30');
    await user.type(screen.getByLabelText('Date to'), '2026-12-20');

    const dateToInput = screen.getByLabelText('Date to');
    await waitFor(
      () => {
        expect(dateToInput).toHaveAttribute('aria-invalid', 'true');
      },
      { timeout: 1500 },
    );

    expect(screen.getByRole('alert')).toHaveTextContent(/after/i);
    expect(eventsApi.searchEventsApi).not.toHaveBeenCalled();
    expect(screen.getByText('Arijit Live')).toBeInTheDocument();
  });
});
