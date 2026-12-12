import { PrismaBookingRepository } from '../../src/modules/bookings/bookings.repository';
import { createTestPrismaClient, resetDatabase } from '../helpers/db';

describe('PrismaBookingRepository', () => {
  const prisma = createTestPrismaClient();
  const repo = new PrismaBookingRepository(prisma);

  beforeEach(async () => {
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  async function seedUserAndEvent(seatsAvailable = 5) {
    const user = await prisma.user.create({
      data: { name: 'Meet', email: 'meet@example.com', passwordHash: 'hash', role: 'USER' },
    });
    const event = await prisma.event.create({
      data: {
        code: 'CONC-1',
        name: 'Concert',
        venue: 'Arena',
        category: 'CONCERT',
        startsAt: new Date('2026-12-25T18:00:00.000Z'),
        priceMinor: 100000,
        totalSeats: 10,
        seatsAvailable,
      },
    });
    return { user, event };
  }

  it('atomically decrements seats and creates a CONFIRMED booking inside one transaction', async () => {
    const { user, event } = await seedUserAndEvent(5);
    const bookedAt = new Date('2026-12-12T10:00:00.000Z');

    const outcome = await repo.createBookingTransaction({
      userId: user.id,
      eventId: event.id,
      tickets: 3,
      unitPriceMinor: 100000,
      totalPriceMinor: 300000,
      bookedAt,
    });

    expect(outcome.status).toBe('CREATED');
    if (outcome.status === 'CREATED') {
      expect(outcome.booking.tickets).toBe(3);
      expect(outcome.booking.totalPriceMinor).toBe(300000);
      expect(outcome.booking.status).toBe('CONFIRMED');
    }

    const updatedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(updatedEvent?.seatsAvailable).toBe(2);
  });

  it('returns INSUFFICIENT_SEATS and leaves seats unchanged when seatsAvailable < tickets', async () => {
    const { user, event } = await seedUserAndEvent(2);

    const outcome = await repo.createBookingTransaction({
      userId: user.id,
      eventId: event.id,
      tickets: 3,
      unitPriceMinor: 100000,
      totalPriceMinor: 300000,
      bookedAt: new Date('2026-12-12T10:00:00.000Z'),
    });

    expect(outcome).toEqual({ status: 'INSUFFICIENT_SEATS' });
    const unchangedEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(unchangedEvent?.seatsAvailable).toBe(2);
    expect(await prisma.booking.count()).toBe(0);
  });

  it('lists user bookings newest bookedAt first with event summary and finds by id', async () => {
    const { user, event } = await seedUserAndEvent(10);
    const otherUser = await prisma.user.create({
      data: { name: 'Other', email: 'other@example.com', passwordHash: 'hash', role: 'USER' },
    });

    const older = await repo.createBookingTransaction({
      userId: user.id,
      eventId: event.id,
      tickets: 1,
      unitPriceMinor: 100000,
      totalPriceMinor: 100000,
      bookedAt: new Date('2026-12-12T09:00:00.000Z'),
    });
    const newer = await repo.createBookingTransaction({
      userId: user.id,
      eventId: event.id,
      tickets: 2,
      unitPriceMinor: 100000,
      totalPriceMinor: 200000,
      bookedAt: new Date('2026-12-12T11:00:00.000Z'),
    });
    await repo.createBookingTransaction({
      userId: otherUser.id,
      eventId: event.id,
      tickets: 1,
      unitPriceMinor: 100000,
      totalPriceMinor: 100000,
      bookedAt: new Date('2026-12-12T12:00:00.000Z'),
    });

    const list = await repo.findByUserIdWithEvent(user.id);
    expect(list.map((b) => b.id)).toEqual([
      newer.status === 'CREATED' ? newer.booking.id : '',
      older.status === 'CREATED' ? older.booking.id : '',
    ]);
    expect(list[0].event.code).toBe('CONC-1');

    if (older.status === 'CREATED') {
      const found = await repo.findByIdWithEvent(older.booking.id);
      expect(found?.event.id).toBe(event.id);
    }
    expect(await repo.findByIdWithEvent('not-a-valid-id')).toBeNull();
  });

  it('atomically cancels a booking once, restores seats once, and returns ALREADY_CANCELLED on second attempt', async () => {
    const { user, event } = await seedUserAndEvent(5);
    const created = await repo.createBookingTransaction({
      userId: user.id,
      eventId: event.id,
      tickets: 3,
      unitPriceMinor: 100000,
      totalPriceMinor: 300000,
      bookedAt: new Date('2026-12-12T10:00:00.000Z'),
    });
    expect(created.status).toBe('CREATED');
    if (created.status !== 'CREATED') return;

    const cancelledAt = new Date('2026-12-12T12:00:00.000Z');
    const firstCancel = await repo.cancelBookingTransaction(
      created.booking.id,
      event.id,
      3,
      cancelledAt,
    );
    expect(firstCancel.status).toBe('CANCELLED');
    if (firstCancel.status === 'CANCELLED') {
      expect(firstCancel.booking.status).toBe('CANCELLED');
      expect(firstCancel.booking.cancelledAt).toEqual(cancelledAt);
    }

    const secondCancel = await repo.cancelBookingTransaction(
      created.booking.id,
      event.id,
      3,
      cancelledAt,
    );
    expect(secondCancel).toEqual({ status: 'ALREADY_CANCELLED' });

    const finalEvent = await prisma.event.findUnique({ where: { id: event.id } });
    expect(finalEvent?.seatsAvailable).toBe(5);
  });
});
