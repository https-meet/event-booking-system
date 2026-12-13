import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import * as eventsApi from '../api/events.api';
import { EventItem } from '../types/event';
import { AdminPage } from './AdminPage';

vi.mock('../api/events.api');

function normalizeWs(value: string | null): string {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

const sampleEvent: EventItem = {
  id: 'ev-1',
  code: 'CONC-001',
  name: 'Arijit Live',
  venue: 'DY Patil Stadium',
  category: 'CONCERT',
  startsAt: '2026-12-25T13:30:00.000Z',
  priceMinor: 150000,
  totalSeats: 200,
  seatsAvailable: 120,
  imageUrl: null,
};

function renderAdminPage() {
  return render(
    <MemoryRouter>
      <AdminPage />
    </MemoryRouter>,
  );
}

describe('AdminPage and admin modals', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders loading state, upcoming events table inside overflow-x-auto wrapper, and handles error retry', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.fetchUpcomingEventsApi)
      .mockRejectedValueOnce(new ApiError('Database unreachable.', 503, 'INTERNAL_ERROR'))
      .mockResolvedValueOnce({ events: [sampleEvent] });

    renderAdminPage();
    expect(screen.getByLabelText('Loading admin events')).toBeInTheDocument();

    expect(await screen.findByRole('alert')).toHaveTextContent('Database unreachable.');
    await user.click(screen.getByRole('button', { name: 'Retry' }));

    const table = await screen.findByRole('table');
    expect(table.parentElement).toHaveClass('overflow-x-auto');
    expect(within(table).getByText('CONC-001')).toBeInTheDocument();
    expect(within(table).getByText('Arijit Live')).toBeInTheDocument();
    expect(within(table).getByText('25 Dec 2026, 7:00 pm')).toBeInTheDocument();
    expect(normalizeWs(within(table).getByTestId('admin-price-ev-1').textContent)).toBe('₹1,500');
    expect(within(table).getByText('120 / 200')).toBeInTheDocument();
  });

  it('validates Add Event form inline, submits exact paise and ISO timestamp, and displays server errors', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.fetchUpcomingEventsApi)
      .mockResolvedValueOnce({ events: [sampleEvent] })
      .mockResolvedValueOnce({ events: [sampleEvent] });
    vi.mocked(eventsApi.createEventApi)
      .mockRejectedValueOnce(
        new ApiError('Validation failed.', 400, 'VALIDATION_ERROR', [
          { field: 'venue', message: 'Venue is not approved' },
        ]),
      )
      .mockResolvedValueOnce({ event: { ...sampleEvent, id: 'ev-2', code: 'CONF-002' } });

    renderAdminPage();
    await screen.findByRole('table');

    await user.click(screen.getByRole('button', { name: /add event/i }));
    const dialog = screen.getByRole('dialog', { name: 'Add event' });

    // Submit empty invalid form
    await user.click(within(dialog).getByRole('button', { name: 'Create event' }));
    expect(eventsApi.createEventApi).not.toHaveBeenCalled();
    expect(within(dialog).getByText('Event code is required.')).toBeInTheDocument();

    // Fill valid inputs (with floating-point sensitive price 19.99)
    await user.type(within(dialog).getByLabelText('Event code'), 'conf-002');
    await user.type(within(dialog).getByLabelText('Event name'), 'AI Summit');
    await user.type(within(dialog).getByLabelText('Venue'), 'Expo Hall');
    await user.selectOptions(within(dialog).getByLabelText('Category'), 'CONFERENCE');
    await user.type(within(dialog).getByLabelText('Starts at'), '2026-12-25T19:00');
    await user.clear(within(dialog).getByLabelText('Price (INR)'));
    await user.type(within(dialog).getByLabelText('Price (INR)'), '19.99');
    await user.type(within(dialog).getByLabelText('Total seats'), '150');

    // First submit gets 400 validation details from server
    await user.click(within(dialog).getByRole('button', { name: 'Create event' }));
    expect(await within(dialog).findByText('Venue is not approved')).toBeInTheDocument();
    expect(within(dialog).getByText('Validation failed.')).toBeInTheDocument();
    expect(within(dialog).getAllByRole('alert')).toHaveLength(2);

    // Retry submit succeeds
    await user.click(within(dialog).getByRole('button', { name: 'Create event' }));

    await waitFor(() => {
      expect(eventsApi.createEventApi).toHaveBeenLastCalledWith({
        code: 'CONF-002',
        name: 'AI Summit',
        venue: 'Expo Hall',
        category: 'CONFERENCE',
        startsAt: '2026-12-25T13:30:00.000Z',
        priceMinor: 1999,
        totalSeats: 150,
      });
    });

    expect(await screen.findByRole('status')).toHaveTextContent(/created/i);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('prefills Edit form in local time, shows seats read-only, omits seat fields on PUT, and surfaces 409 duplicate code', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.fetchUpcomingEventsApi)
      .mockResolvedValueOnce({ events: [sampleEvent] })
      .mockResolvedValueOnce({ events: [{ ...sampleEvent, name: 'Arijit Live Encore' }] });
    vi.mocked(eventsApi.updateEventApi)
      .mockRejectedValueOnce(
        new ApiError('An event with this code already exists.', 409, 'EVENT_CODE_ALREADY_EXISTS'),
      )
      .mockResolvedValueOnce({ event: { ...sampleEvent, name: 'Arijit Live Encore' } });

    renderAdminPage();
    await screen.findByRole('table');

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    const dialog = screen.getByRole('dialog', { name: 'Edit event' });

    expect(within(dialog).getByLabelText('Starts at')).toHaveValue('2026-12-25T19:00');
    expect(within(dialog).getByLabelText('Price (INR)')).toHaveValue('1500');
    expect(within(dialog).queryByLabelText('Total seats')).not.toBeInTheDocument();
    expect(within(dialog).getByText('120 / 200 seats available (read-only)')).toBeInTheDocument();

    const nameInput = within(dialog).getByLabelText('Event name');
    await user.clear(nameInput);
    await user.type(nameInput, 'Arijit Live Encore');

    // First save hits 409 duplicate code
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'An event with this code already exists.',
    );

    // Second save succeeds and body must NOT contain totalSeats or seatsAvailable
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }));

    await waitFor(() => {
      expect(eventsApi.updateEventApi).toHaveBeenLastCalledWith('ev-1', {
        code: 'CONC-001',
        name: 'Arijit Live Encore',
        venue: 'DY Patil Stadium',
        category: 'CONCERT',
        startsAt: '2026-12-25T13:30:00.000Z',
        priceMinor: 150000,
      });
    });
    const lastPayload = vi.mocked(eventsApi.updateEventApi).mock.calls[1][1];
    expect(lastPayload).not.toHaveProperty('totalSeats');
    expect(lastPayload).not.toHaveProperty('seatsAvailable');
    expect(await screen.findByRole('status')).toHaveTextContent(/updated/i);
  });

  it('validates Add Seats positive integer and shows 409 started-event error inside modal', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.fetchUpcomingEventsApi)
      .mockResolvedValueOnce({ events: [sampleEvent] })
      .mockResolvedValueOnce({
        events: [{ ...sampleEvent, totalSeats: 225, seatsAvailable: 145 }],
      });
    vi.mocked(eventsApi.addSeatsApi)
      .mockRejectedValueOnce(
        new ApiError(
          'Cannot add seats to an event that has started.',
          409,
          'EVENT_ALREADY_STARTED',
        ),
      )
      .mockResolvedValueOnce({ event: { ...sampleEvent, totalSeats: 225, seatsAvailable: 145 } });

    renderAdminPage();
    await screen.findByRole('table');

    await user.click(screen.getByRole('button', { name: 'Add seats' }));
    const dialog = screen.getByRole('dialog', { name: /add seats/i });

    const seatsInput = within(dialog).getByLabelText('Seats to add');
    await user.type(seatsInput, '0');
    await user.click(within(dialog).getByRole('button', { name: 'Confirm seats' }));
    expect(eventsApi.addSeatsApi).not.toHaveBeenCalled();
    expect(within(dialog).getByText(/at least 1/i)).toBeInTheDocument();

    await user.clear(seatsInput);
    await user.type(seatsInput, '25');
    await user.click(within(dialog).getByRole('button', { name: 'Confirm seats' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Cannot add seats to an event that has started.',
    );

    await user.click(within(dialog).getByRole('button', { name: 'Confirm seats' }));
    await waitFor(() => {
      expect(eventsApi.addSeatsApi).toHaveBeenLastCalledWith('ev-1', { seats: 25 });
    });
    expect(await screen.findByRole('status')).toHaveTextContent(/added 25 seats/i);
  });

  it('shows 409 EVENT_HAS_ACTIVE_BOOKINGS inside ConfirmDialog on delete and deletes successfully otherwise', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.fetchUpcomingEventsApi)
      .mockResolvedValueOnce({ events: [sampleEvent] })
      .mockResolvedValueOnce({ events: [] });
    vi.mocked(eventsApi.deleteEventApi)
      .mockRejectedValueOnce(
        new ApiError(
          'Cannot delete an event with active confirmed bookings.',
          409,
          'EVENT_HAS_ACTIVE_BOOKINGS',
        ),
      )
      .mockResolvedValueOnce(undefined);

    renderAdminPage();
    await screen.findByRole('table');

    await user.click(screen.getByRole('button', { name: 'Delete' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete event' });

    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Cannot delete an event with active confirmed bookings.',
    );

    await user.click(within(dialog).getByRole('button', { name: 'Yes, delete' }));
    await waitFor(() => {
      expect(eventsApi.deleteEventApi).toHaveBeenLastCalledWith('ev-1');
    });
    expect(await screen.findByRole('status')).toHaveTextContent(/deleted/i);
  });

  it('enforces MAX_PRICE_MINOR and MAX_SEATS in EventForm and AddSeatsModal and surfaces 409 SEAT_CAPACITY_EXCEEDED', async () => {
    const user = userEvent.setup();
    vi.mocked(eventsApi.fetchUpcomingEventsApi).mockResolvedValue({ events: [sampleEvent] });
    vi.mocked(eventsApi.addSeatsApi).mockRejectedValueOnce(
      new ApiError(
        'Adding these seats would exceed maximum capacity of 1000000 seats.',
        409,
        'SEAT_CAPACITY_EXCEEDED',
      ),
    );

    renderAdminPage();
    await screen.findByRole('table');

    await user.click(screen.getByRole('button', { name: /add event/i }));
    const createDialog = screen.getByRole('dialog', { name: 'Add event' });

    await user.type(within(createDialog).getByLabelText('Event code'), 'LIM-1');
    await user.type(within(createDialog).getByLabelText('Event name'), 'Mega Event');
    await user.type(within(createDialog).getByLabelText('Venue'), 'Stadium');
    await user.type(within(createDialog).getByLabelText('Starts at'), '2026-12-25T19:00');
    await user.type(within(createDialog).getByLabelText('Price (INR)'), '1000001');
    await user.type(within(createDialog).getByLabelText('Total seats'), '1000001');
    await user.click(within(createDialog).getByRole('button', { name: 'Create event' }));

    expect(eventsApi.createEventApi).not.toHaveBeenCalled();
    expect(within(createDialog).getByText(/10,00,000/)).toBeInTheDocument();
    expect(within(createDialog).getByText(/1,000,000/)).toBeInTheDocument();

    await user.click(within(createDialog).getByRole('button', { name: 'Cancel' }));

    await user.click(screen.getByRole('button', { name: 'Add seats' }));
    const seatsDialog = screen.getByRole('dialog', { name: /add seats/i });
    const seatsInput = within(seatsDialog).getByLabelText('Seats to add');

    await user.type(seatsInput, '1000001');
    await user.click(within(seatsDialog).getByRole('button', { name: 'Confirm seats' }));
    expect(eventsApi.addSeatsApi).not.toHaveBeenCalled();
    expect(within(seatsDialog).getByText(/1,000,000/)).toBeInTheDocument();

    await user.clear(seatsInput);
    await user.type(seatsInput, '500');
    await user.click(within(seatsDialog).getByRole('button', { name: 'Confirm seats' }));
    expect(await within(seatsDialog).findByRole('alert')).toHaveTextContent(
      /exceed maximum capacity/i,
    );
  });

  it('validates optional Poster image URL with live preview and submits only non-empty or changed/cleared values', async () => {
    const user = userEvent.setup();
    const withPoster: EventItem = {
      ...sampleEvent,
      id: 'ev-poster',
      imageUrl: '/posters/concert-01.svg',
    };

    vi.mocked(eventsApi.fetchUpcomingEventsApi)
      .mockResolvedValueOnce({ events: [withPoster] })
      .mockResolvedValueOnce({ events: [withPoster] })
      .mockResolvedValueOnce({ events: [withPoster] })
      .mockResolvedValueOnce({ events: [{ ...withPoster, imageUrl: null }] });
    vi.mocked(eventsApi.createEventApi).mockResolvedValueOnce({
      event: { ...sampleEvent, id: 'ev-new', imageUrl: 'https://cdn.example.com/posters/new.jpg' },
    });
    vi.mocked(eventsApi.updateEventApi)
      .mockResolvedValueOnce({ event: { ...withPoster, name: 'Renamed Live' } })
      .mockResolvedValueOnce({ event: { ...withPoster, imageUrl: null } });

    renderAdminPage();
    await screen.findByRole('table');

    await user.click(screen.getByRole('button', { name: /add event/i }));
    const createDialog = screen.getByRole('dialog', { name: 'Add event' });

    const posterInput = within(createDialog).getByLabelText(/poster image url/i);
    expect(posterInput).toHaveValue('');
    expect(within(createDialog).getByTestId('poster-fallback')).toHaveAttribute(
      'aria-hidden',
      'true',
    );

    await user.type(within(createDialog).getByLabelText('Event code'), 'NEW-1');
    await user.type(within(createDialog).getByLabelText('Event name'), 'Poster Night');
    await user.type(within(createDialog).getByLabelText('Venue'), 'Hall');
    await user.type(within(createDialog).getByLabelText('Starts at'), '2026-12-25T19:00');
    await user.type(within(createDialog).getByLabelText('Price (INR)'), '500');
    await user.type(within(createDialog).getByLabelText('Total seats'), '50');

    await user.type(posterInput, 'javascript:alert(1)');
    expect(within(createDialog).queryByRole('img')).not.toBeInTheDocument();
    await user.click(within(createDialog).getByRole('button', { name: 'Create event' }));
    expect(eventsApi.createEventApi).not.toHaveBeenCalled();

    await user.clear(posterInput);
    await user.type(posterInput, 'https://cdn.example.com/posters/new.jpg');
    expect(within(createDialog).getByRole('img', { name: 'Poster Night poster' })).toHaveAttribute(
      'src',
      'https://cdn.example.com/posters/new.jpg',
    );

    await user.click(within(createDialog).getByRole('button', { name: 'Create event' }));
    await waitFor(() => {
      expect(eventsApi.createEventApi).toHaveBeenCalledWith(
        expect.objectContaining({ imageUrl: 'https://cdn.example.com/posters/new.jpg' }),
      );
    });

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    const editDialog1 = screen.getByRole('dialog', { name: 'Edit event' });
    const editPoster1 = within(editDialog1).getByLabelText(/poster image url/i);
    expect(editPoster1).toHaveValue('/posters/concert-01.svg');
    expect(within(editDialog1).getByRole('img', { name: 'Arijit Live poster' })).toHaveAttribute(
      'src',
      '/posters/concert-01.svg',
    );

    const editName1 = within(editDialog1).getByLabelText('Event name');
    await user.clear(editName1);
    await user.type(editName1, 'Renamed Live');
    await user.click(within(editDialog1).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => {
      expect(eventsApi.updateEventApi).toHaveBeenCalledTimes(1);
    });
    expect(vi.mocked(eventsApi.updateEventApi).mock.calls[0][1]).not.toHaveProperty('imageUrl');

    await user.click(screen.getByRole('button', { name: 'Edit' }));
    const editDialog2 = screen.getByRole('dialog', { name: 'Edit event' });
    const editPoster2 = within(editDialog2).getByLabelText(/poster image url/i);
    await user.clear(editPoster2);
    await user.click(within(editDialog2).getByRole('button', { name: 'Save changes' }));
    await waitFor(() => {
      expect(eventsApi.updateEventApi).toHaveBeenLastCalledWith(
        'ev-poster',
        expect.objectContaining({ imageUrl: null }),
      );
    });
  });

  it('renders summary strip, separate Category column, and seat meters with SOLD OUT / FEW LEFT tags', async () => {
    vi.mocked(eventsApi.fetchUpcomingEventsApi).mockResolvedValueOnce({
      events: [
        { ...sampleEvent, id: 'ev-ok', code: 'OK-1', totalSeats: 150, seatsAvailable: 150 },
        {
          ...sampleEvent,
          id: 'ev-low',
          code: 'LOW-1',
          category: 'SPORTS',
          totalSeats: 100,
          seatsAvailable: 15,
        },
        {
          ...sampleEvent,
          id: 'ev-sold',
          code: 'SOLD-1',
          category: 'THEATRE',
          totalSeats: 80,
          seatsAvailable: 0,
        },
      ],
    });

    renderAdminPage();
    const table = await screen.findByRole('table');

    expect(
      screen.getByText('3 upcoming · 1 sold out · 1 few left · 165 seats open'),
    ).toBeInTheDocument();
    expect(within(table).getByRole('columnheader', { name: 'Category' })).toBeInTheDocument();
    expect(within(table).getByText('FEW LEFT')).toBeInTheDocument();
    expect(within(table).getByText('SOLD OUT')).toBeInTheDocument();
  });
});
