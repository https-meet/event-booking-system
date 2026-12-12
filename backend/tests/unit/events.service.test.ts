import { EventService } from '../../src/modules/events/events.service';
import { ConflictError, ValidationError } from '../../src/shared/errors/AppError';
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
});
