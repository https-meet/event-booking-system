import { BookingService } from '../../src/modules/bookings/bookings.service';
import { ConflictError, NotFoundError, ValidationError } from '../../src/shared/errors/AppError';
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
});
