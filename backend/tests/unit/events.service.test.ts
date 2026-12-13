import { EventService } from '../../src/modules/events/events.service';
import { ConflictError, NotFoundError, ValidationError } from '../../src/shared/errors/AppError';
import { FakeClock } from '../fakes/FakeClock';
import { FakeEventRepository } from '../fakes/FakeEventRepository';
import { anEvent } from '../helpers/builders';

describe('EventService', () => {
  const fixedNow = new Date('2026-12-20T10:00:00.000Z');
  let eventRepo: FakeEventRepository;
  let clock: FakeClock;
  let service: EventService;

  beforeEach(() => {
    eventRepo = new FakeEventRepository();
    clock = new FakeClock(fixedNow);
    service = new EventService(eventRepo, clock);
  });

  describe('createEvent', () => {
    it('creates an event with normalized uppercase code and seatsAvailable equal to totalSeats', async () => {
      const created = await service.createEvent({
        code: '  conc-001 ',
        name: '  Arijit Live  ',
        venue: '  Stadium ',
        category: 'CONCERT',
        startsAt: new Date('2026-12-25T13:30:00.000Z'),
        priceMinor: 150000,
        totalSeats: 500,
      });

      expect(created.id).toBeTruthy();
      expect(created).toEqual({
        id: created.id,
        code: 'CONC-001',
        name: 'Arijit Live',
        venue: 'Stadium',
        category: 'CONCERT',
        startsAt: new Date('2026-12-25T13:30:00.000Z'),
        priceMinor: 150000,
        totalSeats: 500,
        seatsAvailable: 500,
        imageUrl: null,
      });
    });

    it('rejects startsAt in the past or equal to now with ValidationError', async () => {
      await expect(
        service.createEvent({
          code: 'PAST-1',
          name: 'Past',
          venue: 'Venue',
          category: 'CONCERT',
          startsAt: new Date('2026-12-20T10:00:00.000Z'),
          priceMinor: 1000,
          totalSeats: 10,
        }),
      ).rejects.toThrow(ValidationError);
    });

    it('rejects duplicate code (case-insensitive) with 409 EVENT_CODE_ALREADY_EXISTS', async () => {
      eventRepo.seedEvent(anEvent({ code: 'CONC-001' }));

      const promise = service.createEvent({
        code: ' conc-001 ',
        name: 'Another',
        venue: 'Venue',
        category: 'CONCERT',
        startsAt: new Date('2026-12-25T13:30:00.000Z'),
        priceMinor: 1000,
        totalSeats: 10,
      });

      await expect(promise).rejects.toThrow(ConflictError);
      await expect(promise).rejects.toMatchObject({
        statusCode: 409,
        code: 'EVENT_CODE_ALREADY_EXISTS',
      });
    });
  });

  describe('listUpcoming and searchUpcoming', () => {
    it('excludes past events and events with startsAt equal to now, sorting ascending', async () => {
      eventRepo.seedEvent(
        anEvent({ code: 'PAST', startsAt: new Date('2026-12-20T09:59:59.000Z') }),
      );
      eventRepo.seedEvent(
        anEvent({ code: 'EXACT-NOW', startsAt: new Date('2026-12-20T10:00:00.000Z') }),
      );
      eventRepo.seedEvent(
        anEvent({ code: 'LATER', startsAt: new Date('2026-12-25T10:00:00.000Z') }),
      );
      eventRepo.seedEvent(
        anEvent({ code: 'SOONER', startsAt: new Date('2026-12-21T10:00:00.000Z') }),
      );

      const listed = await service.listUpcoming();
      const searched = await service.searchUpcoming({});

      expect(listed.map((e) => e.code)).toEqual(['SOONER', 'LATER']);
      expect(searched.map((e) => e.code)).toEqual(['SOONER', 'LATER']);
    });

    it('filters upcoming events with AND-combined search parameters and rejects invalid ranges', async () => {
      eventRepo.seedEvent(
        anEvent({
          code: 'EXACT-NOW',
          name: 'Rock Live',
          venue: 'Mumbai Arena',
          category: 'CONCERT',
          startsAt: fixedNow,
          priceMinor: 50000,
        }),
      );
      eventRepo.seedEvent(
        anEvent({
          code: 'MATCH',
          name: 'Rock Symphony',
          venue: 'Mumbai Dome',
          category: 'CONCERT',
          startsAt: new Date('2026-12-22T18:00:00.000Z'),
          priceMinor: 50000,
        }),
      );
      eventRepo.seedEvent(
        anEvent({
          code: 'WRONG-PRICE',
          name: 'Rock Festival',
          venue: 'Mumbai Dome',
          category: 'CONCERT',
          startsAt: new Date('2026-12-22T18:00:00.000Z'),
          priceMinor: 90000,
        }),
      );

      const results = await service.searchUpcoming({
        name: 'rock',
        venue: 'mumbai',
        category: 'CONCERT',
        minPrice: 40000,
        maxPrice: 60000,
      });

      expect(results.map((e) => e.code)).toEqual(['MATCH']);
      await expect(service.searchUpcoming({ name: 'nonexistent' })).resolves.toEqual([]);
      await expect(
        service.searchUpcoming({
          dateFrom: new Date('2026-12-25T00:00:00.000Z'),
          dateTo: new Date('2026-12-20T00:00:00.000Z'),
        }),
      ).rejects.toThrow(ValidationError);
      await expect(service.searchUpcoming({ minPrice: 2000, maxPrice: 1000 })).rejects.toThrow(
        ValidationError,
      );
    });
  });

  describe('updateEvent', () => {
    it('updates a subset of fields and allows keeping own normalized code', async () => {
      const existing = anEvent({
        code: 'EV-1',
        name: 'Original Name',
        venue: 'Original Venue',
        priceMinor: 10000,
        startsAt: new Date('2026-12-25T10:00:00.000Z'),
      });
      eventRepo.seedEvent(existing);

      const updated = await service.updateEvent(existing.id, {
        code: ' ev-1 ',
        name: 'Updated Name',
        priceMinor: 25000,
      });

      expect(updated.code).toBe('EV-1');
      expect(updated.name).toBe('Updated Name');
      expect(updated.venue).toBe('Original Venue');
      expect(updated.priceMinor).toBe(25000);
    });

    it('throws NotFoundError for unknown id and ConflictError for started event or duplicate code', async () => {
      await expect(service.updateEvent('missing-id', { name: 'X' })).rejects.toThrow(NotFoundError);

      const started = anEvent({ code: 'OLD-1', startsAt: fixedNow });
      eventRepo.seedEvent(started);
      await expect(service.updateEvent(started.id, { name: 'X' })).rejects.toMatchObject({
        statusCode: 409,
        code: 'EVENT_ALREADY_STARTED',
      });

      const first = anEvent({ code: 'EV-1', startsAt: new Date('2026-12-25T10:00:00.000Z') });
      const second = anEvent({ code: 'EV-2', startsAt: new Date('2026-12-26T10:00:00.000Z') });
      eventRepo.seedEvent(first);
      eventRepo.seedEvent(second);

      await expect(service.updateEvent(first.id, { code: ' ev-2 ' })).rejects.toMatchObject({
        statusCode: 409,
        code: 'EVENT_CODE_ALREADY_EXISTS',
      });

      await expect(service.updateEvent(first.id, { startsAt: fixedNow })).rejects.toThrow(
        ValidationError,
      );
    });
  });

  describe('deleteEvent', () => {
    it('deletes an event when it has no bookings or only CANCELLED bookings', async () => {
      const event = anEvent({ code: 'DEL-OK' });
      eventRepo.seedEvent(event);
      eventRepo.seedBookingStatus(event.id, 'CANCELLED');

      await service.deleteEvent(event.id);

      await expect(eventRepo.findById(event.id)).resolves.toBeNull();
    });

    it('throws 409 EVENT_HAS_ACTIVE_BOOKINGS when a CONFIRMED booking exists and 404 when missing', async () => {
      const event = anEvent({ code: 'DEL-ACTIVE' });
      eventRepo.seedEvent(event);
      eventRepo.seedBookingStatus(event.id, 'CONFIRMED');

      await expect(service.deleteEvent(event.id)).rejects.toMatchObject({
        statusCode: 409,
        code: 'EVENT_HAS_ACTIVE_BOOKINGS',
      });
      await expect(service.deleteEvent('missing-id')).rejects.toThrow(NotFoundError);
    });
  });

  describe('addSeats', () => {
    it('increases totalSeats and seatsAvailable together on an upcoming event', async () => {
      const event = anEvent({ totalSeats: 100, seatsAvailable: 40 });
      eventRepo.seedEvent(event);

      const updated = await service.addSeats(event.id, 30);

      expect(updated.totalSeats).toBe(130);
      expect(updated.seatsAvailable).toBe(70);
    });

    it('rejects non-positive/non-integer seats (400), unknown id (404), and started events (409)', async () => {
      const upcoming = anEvent({ startsAt: new Date('2026-12-25T10:00:00.000Z') });
      const started = anEvent({ code: 'OLD-2', startsAt: fixedNow });
      eventRepo.seedEvent(upcoming);
      eventRepo.seedEvent(started);

      await expect(service.addSeats(upcoming.id, 0)).rejects.toThrow(ValidationError);
      await expect(service.addSeats(upcoming.id, -5)).rejects.toThrow(ValidationError);
      await expect(service.addSeats(upcoming.id, 1.5)).rejects.toThrow(ValidationError);
      await expect(service.addSeats('missing-id', 10)).rejects.toThrow(NotFoundError);
      await expect(service.addSeats(started.id, 10)).rejects.toMatchObject({
        statusCode: 409,
        code: 'EVENT_ALREADY_STARTED',
      });
    });

    it('rejects seats > 1_000_000 (400) and totalSeats + seats > 1_000_000 (409 SEAT_CAPACITY_EXCEEDED) leaving event unchanged', async () => {
      const nearCap = anEvent({
        code: 'CAP-1',
        totalSeats: 999_990,
        seatsAvailable: 999_990,
      });
      eventRepo.seedEvent(nearCap);

      await expect(service.addSeats(nearCap.id, 1_000_001)).rejects.toThrow(ValidationError);

      await expect(service.addSeats(nearCap.id, 11)).rejects.toMatchObject({
        statusCode: 409,
        code: 'SEAT_CAPACITY_EXCEEDED',
      });

      const unchanged = await eventRepo.findById(nearCap.id);
      expect(unchanged?.totalSeats).toBe(999_990);
      expect(unchanged?.seatsAvailable).toBe(999_990);

      const exactCap = await service.addSeats(nearCap.id, 10);
      expect(exactCap.totalSeats).toBe(1_000_000);
      expect(exactCap.seatsAvailable).toBe(1_000_000);
    });
  });
});
