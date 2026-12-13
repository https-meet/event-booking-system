import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as bookingsApi from '../../api/bookings.api';
import { ApiError } from '../../api/client';
import { EventItem } from '../../types/event';
import { BookTicketsModal } from './BookTicketsModal';
import { EventCard } from './EventCard';

vi.mock('../../api/bookings.api');

function makeEvent(overrides: Partial<EventItem> = {}): EventItem {
  return {
    id: 'ev-1',
    code: 'CONC-001',
    name: 'Arijit Live',
    venue: 'Narendra Modi Stadium',
    category: 'CONCERT',
    startsAt: '2099-12-25T13:30:00.000Z',
    priceMinor: 150000,
    totalSeats: 500,
    seatsAvailable: 120,
    imageUrl: null,
    ...overrides,
  };
}

function normalizeWs(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

describe('EventCard', () => {
  it('renders details, enabled Book button, and triggers onBook for available future events', async () => {
    const user = userEvent.setup();
    const onBook = vi.fn();
    const event = makeEvent();

    render(<EventCard event={event} onBook={onBook} />);

    expect(screen.getByText('Arijit Live')).toBeInTheDocument();
    expect(screen.getByText('CONCERT')).toBeInTheDocument();
    expect(screen.getByText(/120 \/ 500/)).toBeInTheDocument();

    const button = screen.getByRole('button', { name: 'Book' });
    expect(button).toBeEnabled();
    await user.click(button);
    expect(onBook).toHaveBeenCalledWith(event);
  });

  it('disables Book button with Sold out or Started label when unavailable', () => {
    const onBook = vi.fn();
    const { rerender } = render(
      <EventCard event={makeEvent({ seatsAvailable: 0 })} onBook={onBook} />,
    );

    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled();

    rerender(
      <EventCard
        event={makeEvent({ seatsAvailable: 10, startsAt: '2020-01-01T10:00:00.000Z' })}
        onBook={onBook}
      />,
    );
    expect(screen.getByRole('button', { name: 'Started' })).toBeDisabled();
  });
});

describe('BookTicketsModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('updates live total price within min/max bounds, displays API errors, and submits chosen quantity', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onBooked = vi.fn();
    const event = makeEvent({ priceMinor: 150000, seatsAvailable: 3 });

    vi.mocked(bookingsApi.bookTicketsApi)
      .mockRejectedValueOnce(new ApiError('Only 1 seats are available.', 409, 'INSUFFICIENT_SEATS'))
      .mockResolvedValueOnce({
        booking: {
          id: 'b-1',
          eventId: event.id,
          tickets: 2,
          unitPriceMinor: 150000,
          totalPriceMinor: 300000,
          bookedAt: '2026-12-12T10:00:00.000Z',
          cancelledAt: null,
          status: 'CONFIRMED',
        },
      });

    render(<BookTicketsModal event={event} onClose={onClose} onBooked={onBooked} />);

    expect(normalizeWs(screen.getByTestId('booking-total').textContent ?? '')).toBe('₹1,500');

    await user.click(screen.getByRole('button', { name: /increase tickets/i }));
    expect(normalizeWs(screen.getByTestId('booking-total').textContent ?? '')).toBe('₹3,000');

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(await screen.findByText('Only 1 seats are available.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    await waitFor(() => {
      expect(bookingsApi.bookTicketsApi).toHaveBeenLastCalledWith('ev-1', 2);
      expect(onBooked).toHaveBeenCalledTimes(1);
    });
  });
});

describe('EventCard poster and fallback', () => {
  it('renders real poster <img> with alt, lazy loading, and no-referrer when imageUrl is provided', () => {
    const onBook = vi.fn();
    render(
      <EventCard
        event={makeEvent({ imageUrl: 'https://cdn.example.com/posters/arijit.jpg' })}
        onBook={onBook}
      />,
    );

    const img = screen.getByRole('img', { name: 'Arijit Live poster' });
    expect(img).toHaveAttribute('src', 'https://cdn.example.com/posters/arijit.jpg');
    expect(img).toHaveAttribute('loading', 'lazy');
    expect(img).toHaveAttribute('referrerpolicy', 'no-referrer');
    expect(screen.queryByTestId('poster-fallback')).not.toBeInTheDocument();
  });

  it('renders aria-hidden posterArt fallback when imageUrl is null or fails to load', () => {
    const onBook = vi.fn();
    const { rerender } = render(
      <EventCard event={makeEvent({ imageUrl: null })} onBook={onBook} />,
    );

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    const fallback = screen.getByTestId('poster-fallback');
    expect(fallback).toHaveAttribute('aria-hidden', 'true');

    rerender(
      <EventCard
        event={makeEvent({ imageUrl: 'https://cdn.example.com/broken.jpg' })}
        onBook={onBook}
      />,
    );
    const brokenImg = screen.getByRole('img', { name: 'Arijit Live poster' });
    fireEvent.error(brokenImg);

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByTestId('poster-fallback')).toHaveAttribute('aria-hidden', 'true');
  });
});
