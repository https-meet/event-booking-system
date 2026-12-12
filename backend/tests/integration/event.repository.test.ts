import { PrismaEventRepository } from '../../src/modules/events/event.repository';
import { ConflictError } from '../../src/shared/errors/AppError';
import { createTestPrismaClient, resetDatabase } from '../helpers/db';

describe('PrismaEventRepository', () => {
  const prisma = createTestPrismaClient();
  const repo = new PrismaEventRepository(prisma);

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('creates an event and finds it by id and code', async () => {
    const created = await repo.create({
      code: 'CONC-001',
      name: 'Arijit Live',
      venue: 'Narendra Modi Stadium',
      category: 'CONCERT',
      startsAt: new Date('2026-12-25T13:30:00.000Z'),
      priceMinor: 150000,
      totalSeats: 500,
      seatsAvailable: 500,
    });

    expect(created.id).toBeTruthy();
    expect(await repo.findById(created.id)).toEqual(created);
    expect(await repo.findByCode('CONC-001')).toEqual(created);
    expect(await repo.findById('not-a-valid-id')).toBeNull();
  });

  it('maps Prisma P2002 duplicate code error to ConflictError EVENT_CODE_ALREADY_EXISTS', async () => {
    await repo.create({
      code: 'CONF-100',
      name: 'Tech Conf',
      venue: 'Bengaluru',
      category: 'CONFERENCE',
      startsAt: new Date('2026-12-25T10:00:00.000Z'),
      priceMinor: 50000,
      totalSeats: 100,
      seatsAvailable: 100,
    });

    const promise = repo.create({
      code: 'CONF-100',
      name: 'Duplicate',
      venue: 'Mumbai',
      category: 'CONFERENCE',
      startsAt: new Date('2026-12-26T10:00:00.000Z'),
      priceMinor: 50000,
      totalSeats: 100,
      seatsAvailable: 100,
    });

    await expect(promise).rejects.toThrow(ConflictError);
    await expect(promise).rejects.toMatchObject({
      statusCode: 409,
      code: 'EVENT_CODE_ALREADY_EXISTS',
    });
  });

  it('lists only upcoming events (startsAt > now, excluding startsAt === now) sorted ascending with AND filters', async () => {
    const now = new Date('2026-12-20T10:00:00.000Z');

    await repo.create({
      code: 'PAST-1',
      name: 'Past Show',
      venue: 'Arena',
      category: 'CONCERT',
      startsAt: new Date('2026-12-19T10:00:00.000Z'),
      priceMinor: 10000,
      totalSeats: 50,
      seatsAvailable: 50,
    });
    await repo.create({
      code: 'EXACT-NOW',
      name: 'Starting Exactly Now',
      venue: 'Arena',
      category: 'CONCERT',
      startsAt: new Date('2026-12-20T10:00:00.000Z'),
      priceMinor: 10000,
      totalSeats: 50,
      seatsAvailable: 50,
    });
    const later = await repo.create({
      code: 'LATER-1',
      name: 'Indie Rock Night',
      venue: 'Mumbai Dome',
      category: 'CONCERT',
      startsAt: new Date('2026-12-28T18:00:00.000Z'),
      priceMinor: 80000,
      totalSeats: 200,
      seatsAvailable: 200,
    });
    const sooner = await repo.create({
      code: 'SOONER-1',
      name: 'Jazz Rock Evening',
      venue: 'Mumbai Arena',
      category: 'CONCERT',
      startsAt: new Date('2026-12-22T18:00:00.000Z'),
      priceMinor: 60000,
      totalSeats: 150,
      seatsAvailable: 150,
    });

    const allUpcoming = await repo.findUpcoming(now);
    expect(allUpcoming.map((e) => e.code)).toEqual(['SOONER-1', 'LATER-1']);

    const filtered = await repo.findUpcoming(now, {
      name: 'rock',
      venue: 'mumbai',
      category: 'CONCERT',
      minPrice: 60000,
      maxPrice: 70000,
      dateFrom: new Date('2026-12-22T00:00:00.000Z'),
      dateTo: new Date('2026-12-22T23:59:59.999Z'),
    });
    expect(filtered).toEqual([sooner]);
    expect(later.code).toBe('LATER-1');
  });

  it('updates partial fields, keeps own code, maps duplicate code to 409, and returns null when missing', async () => {
    const first = await repo.create({
      code: 'EV-1',
      name: 'First',
      venue: 'Hall A',
      category: 'SPORTS',
      startsAt: new Date('2026-12-25T10:00:00.000Z'),
      priceMinor: 10000,
      totalSeats: 50,
      seatsAvailable: 50,
    });
    await repo.create({
      code: 'EV-2',
      name: 'Second',
      venue: 'Hall B',
      category: 'SPORTS',
      startsAt: new Date('2026-12-26T10:00:00.000Z'),
      priceMinor: 20000,
      totalSeats: 50,
      seatsAvailable: 50,
    });

    const updated = await repo.update(first.id, { code: 'EV-1', name: 'First Updated' });
    expect(updated?.name).toBe('First Updated');
    expect(updated?.code).toBe('EV-1');

    await expect(repo.update(first.id, { code: 'EV-2' })).rejects.toMatchObject({
      statusCode: 409,
      code: 'EVENT_CODE_ALREADY_EXISTS',
    });

    expect(await repo.update('non-existent', { name: 'X' })).toBeNull();
  });

  it('deletes atomically unless a CONFIRMED booking exists, and allows deleting with only CANCELLED bookings', async () => {
    const user = await prisma.user.create({
      data: { name: 'Booker', email: 'booker@example.com', passwordHash: 'hash', role: 'USER' },
    });
    const eventWithConfirmed = await repo.create({
      code: 'DEL-1',
      name: 'Confirmed Event',
      venue: 'Hall',
      category: 'THEATRE',
      startsAt: new Date('2026-12-25T10:00:00.000Z'),
      priceMinor: 10000,
      totalSeats: 50,
      seatsAvailable: 48,
    });
    await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: eventWithConfirmed.id,
        tickets: 2,
        unitPriceMinor: 10000,
        totalPriceMinor: 20000,
        status: 'CONFIRMED',
      },
    });

    const eventWithCancelled = await repo.create({
      code: 'DEL-2',
      name: 'Cancelled Only',
      venue: 'Hall',
      category: 'THEATRE',
      startsAt: new Date('2026-12-25T10:00:00.000Z'),
      priceMinor: 10000,
      totalSeats: 50,
      seatsAvailable: 50,
    });
    await prisma.booking.create({
      data: {
        userId: user.id,
        eventId: eventWithCancelled.id,
        tickets: 2,
        unitPriceMinor: 10000,
        totalPriceMinor: 20000,
        status: 'CANCELLED',
        cancelledAt: new Date(),
      },
    });

    expect(await repo.deleteIfNoConfirmedBookings(eventWithConfirmed.id)).toBe(
      'HAS_ACTIVE_BOOKINGS',
    );
    expect(await repo.deleteIfNoConfirmedBookings(eventWithCancelled.id)).toBe('DELETED');
    expect(await repo.findById(eventWithCancelled.id)).toBeNull();
    expect(await repo.deleteIfNoConfirmedBookings('missing-id')).toBe('NOT_FOUND');
  });

  it('atomically increments totalSeats and seatsAvailable in addSeats', async () => {
    const event = await repo.create({
      code: 'SEATS-1',
      name: 'Seats Event',
      venue: 'Hall',
      category: 'CONCERT',
      startsAt: new Date('2026-12-25T10:00:00.000Z'),
      priceMinor: 10000,
      totalSeats: 100,
      seatsAvailable: 40,
    });

    const updated = await repo.addSeats(event.id, 25);
    expect(updated?.totalSeats).toBe(125);
    expect(updated?.seatsAvailable).toBe(65);
    expect(await repo.addSeats('missing-id', 10)).toBeNull();
  });
});
