import { BookingService } from '../../src/modules/bookings/bookings.service';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../src/shared/errors/AppError';
import { FakeBookingRepository } from '../fakes/FakeBookingRepository';
import { FakeClock } from '../fakes/FakeClock';
import { FakeEventRepository } from '../fakes/FakeEventRepository';
import { anEvent, aBooking } from '../helpers/builders';

describe('BookingService', () => {
  const fixedNow = new Date('2026-12-20T10:00:00.000Z');
  let eventRepo: FakeEventRepository;
  let bookingRepo: FakeBookingRepository;
  let clock: FakeClock;
  let service: BookingService;

  beforeEach(() => {
    eventRepo = new FakeEventRepository();
    bookingRepo = new FakeBookingRepository(eventRepo);
    clock = new FakeClock(fixedNow);
    service = new BookingService(bookingRepo, eventRepo, clock);
  });

  describe('bookTickets', () => {
    it('books tickets, stores price snapshot and total, decrements seats, and omits userId', async () => {
      const event = anEvent({
        priceMinor: 150000,
        totalSeats: 10,
        seatsAvailable: 10,
        startsAt: new Date('2026-12-25T10:00:00.000Z'),
      });
      eventRepo.seedEvent(event);

      const booking = await service.bookTickets('user-1', event.id, 3);

      expect(booking.id).toBeTruthy();
      expect(booking).toEqual({
        id: booking.id,
        eventId: event.id,
        tickets: 3,
        unitPriceMinor: 150000,
        totalPriceMinor: 450000,
        bookedAt: fixedNow,
        cancelledAt: null,
        status: 'CONFIRMED',
      });
      expect((booking as unknown as Record<string, unknown>).userId).toBeUndefined();
      expect((await eventRepo.findById(event.id))?.seatsAvailable).toBe(7);
    });

    it('allows booking the exact remaining seats (seatsAvailable becomes 0)', async () => {
      const event = anEvent({ totalSeats: 5, seatsAvailable: 2 });
      eventRepo.seedEvent(event);

      const booking = await service.bookTickets('user-1', event.id, 2);

      expect(booking.tickets).toBe(2);
      expect((await eventRepo.findById(event.id))?.seatsAvailable).toBe(0);
    });

    it('rejects invalid ticket counts (400), unknown event (404), started event (409), and insufficient seats (409) with seats unchanged', async () => {
      const upcoming = anEvent({
        code: 'UP-1',
        totalSeats: 10,
        seatsAvailable: 2,
        startsAt: new Date('2026-12-25T10:00:00.000Z'),
      });
      const started = anEvent({
        code: 'PAST-1',
        totalSeats: 10,
        seatsAvailable: 5,
        startsAt: fixedNow,
      });
      const soldOut = anEvent({
        code: 'SOLD-1',
        totalSeats: 10,
        seatsAvailable: 0,
        startsAt: new Date('2026-12-25T10:00:00.000Z'),
      });
      eventRepo.seedEvent(upcoming);
      eventRepo.seedEvent(started);
      eventRepo.seedEvent(soldOut);

      await expect(service.bookTickets('u-1', upcoming.id, 0)).rejects.toThrow(ValidationError);
      await expect(service.bookTickets('u-1', upcoming.id, -1)).rejects.toThrow(ValidationError);
      await expect(service.bookTickets('u-1', upcoming.id, 1.5)).rejects.toThrow(ValidationError);
      await expect(service.bookTickets('u-1', 'missing-id', 1)).rejects.toThrow(NotFoundError);

      await expect(service.bookTickets('u-1', started.id, 1)).rejects.toMatchObject({
        statusCode: 409,
        code: 'EVENT_ALREADY_STARTED',
      });

      const overAsk = service.bookTickets('u-1', upcoming.id, 3);
      await expect(overAsk).rejects.toThrow(ConflictError);
      await expect(overAsk).rejects.toMatchObject({
        statusCode: 409,
        code: 'INSUFFICIENT_SEATS',
      });

      await expect(service.bookTickets('u-1', soldOut.id, 1)).rejects.toMatchObject({
        statusCode: 409,
        code: 'INSUFFICIENT_SEATS',
      });

      expect((await eventRepo.findById(upcoming.id))?.seatsAvailable).toBe(2);
      expect((await eventRepo.findById(started.id))?.seatsAvailable).toBe(5);
    });
  });

  describe('listMyBookings', () => {
    it('returns only caller bookings newest first with event summary and server-computed cancellable flag', async () => {
      const futureEvent = anEvent({
        code: 'FUT-1',
        startsAt: new Date('2026-12-25T10:00:00.000Z'),
      });
      const startedEvent = anEvent({
        code: 'NOW-1',
        startsAt: fixedNow,
      });
      eventRepo.seedEvent(futureEvent);
      eventRepo.seedEvent(startedEvent);

      bookingRepo.seedBooking(
        aBooking({
          id: 'b-old-confirmed',
          userId: 'user-1',
          eventId: futureEvent.id,
          bookedAt: new Date('2026-12-12T08:00:00.000Z'),
          status: 'CONFIRMED',
        }),
      );
      bookingRepo.seedBooking(
        aBooking({
          id: 'b-new-cancelled',
          userId: 'user-1',
          eventId: futureEvent.id,
          bookedAt: new Date('2026-12-12T10:00:00.000Z'),
          status: 'CANCELLED',
          cancelledAt: new Date('2026-12-12T10:05:00.000Z'),
        }),
      );
      bookingRepo.seedBooking(
        aBooking({
          id: 'b-started',
          userId: 'user-1',
          eventId: startedEvent.id,
          bookedAt: new Date('2026-12-12T09:00:00.000Z'),
          status: 'CONFIRMED',
        }),
      );
      bookingRepo.seedBooking(
        aBooking({
          id: 'b-other-user',
          userId: 'user-2',
          eventId: futureEvent.id,
          bookedAt: new Date('2026-12-12T11:00:00.000Z'),
        }),
      );

      const result = await service.listMyBookings('user-1');

      expect(result.map((b) => b.id)).toEqual(['b-new-cancelled', 'b-started', 'b-old-confirmed']);
      expect(result[0].cancellable).toBe(false);
      expect(result[1].cancellable).toBe(false);
      expect(result[2].cancellable).toBe(true);
      expect(result[2].event.code).toBe('FUT-1');
    });
  });

  describe('cancelBooking', () => {
    it('cancels own upcoming CONFIRMED booking, sets cancelledAt, and restores seats', async () => {
      const event = anEvent({
        totalSeats: 10,
        seatsAvailable: 7,
        startsAt: new Date('2026-12-25T10:00:00.000Z'),
      });
      eventRepo.seedEvent(event);
      bookingRepo.seedBooking(
        aBooking({
          id: 'b-1',
          userId: 'user-1',
          eventId: event.id,
          tickets: 3,
          status: 'CONFIRMED',
        }),
      );

      const cancelled = await service.cancelBooking('user-1', 'b-1');

      expect(cancelled.status).toBe('CANCELLED');
      expect(cancelled.cancelledAt).toEqual(fixedNow);
      expect((await eventRepo.findById(event.id))?.seatsAvailable).toBe(10);
    });

    it('enforces 404 (missing), 403 (not owner), 409 (already cancelled), and 409 (event started) with seats unchanged', async () => {
      const upcoming = anEvent({
        code: 'UP-C',
        totalSeats: 10,
        seatsAvailable: 8,
        startsAt: new Date('2026-12-25T10:00:00.000Z'),
      });
      const started = anEvent({
        code: 'ST-C',
        totalSeats: 10,
        seatsAvailable: 8,
        startsAt: fixedNow,
      });
      eventRepo.seedEvent(upcoming);
      eventRepo.seedEvent(started);

      bookingRepo.seedBooking(
        aBooking({
          id: 'b-upcoming',
          userId: 'owner-1',
          eventId: upcoming.id,
          tickets: 2,
          status: 'CONFIRMED',
        }),
      );
      bookingRepo.seedBooking(
        aBooking({
          id: 'b-cancelled',
          userId: 'owner-1',
          eventId: upcoming.id,
          tickets: 2,
          status: 'CANCELLED',
          cancelledAt: fixedNow,
        }),
      );
      bookingRepo.seedBooking(
        aBooking({
          id: 'b-started',
          userId: 'owner-1',
          eventId: started.id,
          tickets: 2,
          status: 'CONFIRMED',
        }),
      );

      await expect(service.cancelBooking('owner-1', 'missing-id')).rejects.toThrow(NotFoundError);
      await expect(service.cancelBooking('other-user', 'b-upcoming')).rejects.toThrow(
        ForbiddenError,
      );
      await expect(service.cancelBooking('owner-1', 'b-cancelled')).rejects.toMatchObject({
        statusCode: 409,
        code: 'BOOKING_ALREADY_CANCELLED',
      });
      await expect(service.cancelBooking('owner-1', 'b-started')).rejects.toMatchObject({
        statusCode: 409,
        code: 'EVENT_ALREADY_STARTED',
      });

      expect((await eventRepo.findById(upcoming.id))?.seatsAvailable).toBe(8);
      expect((await eventRepo.findById(started.id))?.seatsAvailable).toBe(8);
    });
  });
});
