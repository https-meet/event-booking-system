import request from 'supertest';
import { FakeClock } from '../fakes/FakeClock';
import { resetDatabase } from '../helpers/db';
import { createTestApp } from '../helpers/test-app';

describe('Bookings routes (/api/events/:id/book, /api/bookings)', () => {
  const initialNow = new Date('2026-12-20T10:00:00.000Z');
  const clock = new FakeClock(initialNow);
  const { app, prisma, tokenService } = createTestApp({ clock });

  const adminToken = tokenService.sign({ sub: 'admin-1', role: 'ADMIN' });

  async function seedUser(email: string) {
    const user = await prisma.user.create({
      data: { name: email, email, passwordHash: 'hash', role: 'USER' },
    });
    const token = tokenService.sign({ sub: user.id, role: 'USER' });
    return { user, token };
  }

  async function seedEvent(
    overrides: Partial<{
      code: string;
      startsAt: Date;
      priceMinor: number;
      totalSeats: number;
      seatsAvailable: number;
    }> = {},
  ) {
    return prisma.event.create({
      data: {
        code: overrides.code ?? 'BOOK-001',
        name: 'Booking Event',
        venue: 'Main Arena',
        category: 'CONCERT',
        startsAt: overrides.startsAt ?? new Date('2026-12-25T10:00:00.000Z'),
        priceMinor: overrides.priceMinor ?? 100000,
        totalSeats: overrides.totalSeats ?? 10,
        seatsAvailable: overrides.seatsAvailable ?? 10,
      },
    });
  }

  beforeEach(async () => {
    clock.setNow(initialNow);
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/events/:id/book', () => {
    it('enforces order of checks (401 -> 400 before 404 -> 404 malformed id -> 409 started/insufficient)', async () => {
      const event = await seedEvent({ totalSeats: 5, seatsAvailable: 2 });
      const { token } = await seedUser('u1@example.com');

      const anonRes = await request(app).post(`/api/events/${event.id}/book`).send({ tickets: 1 });
      expect(anonRes.status).toBe(401);

      // Invalid tickets on a non-existent event must fail validation (400), not 404.
      const invalidMissingEventRes = await request(app)
        .post('/api/events/non-existent-id/book')
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 0 });
      expect(invalidMissingEventRes.status).toBe(400);
      expect(invalidMissingEventRes.body.error.code).toBe('VALIDATION_ERROR');

      for (const badPayload of [
        { tickets: -1 },
        { tickets: 1.5 },
        { tickets: '2' },
        { tickets: null },
        {},
      ]) {
        const badRes = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${token}`)
          .send(badPayload);
        expect(badRes.status).toBe(400);
      }

      const malformedIdRes = await request(app)
        .post('/api/events/not-a-uuid/book')
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 1 });
      expect(malformedIdRes.status).toBe(404);

      const overSeatsRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 3 });
      expect(overSeatsRes.status).toBe(409);
      expect(overSeatsRes.body.error.code).toBe('INSUFFICIENT_SEATS');

      const unchanged = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(unchanged.seatsAvailable).toBe(2);

      const started = await seedEvent({ code: 'PAST-B', startsAt: initialNow });
      const startedRes = await request(app)
        .post(`/api/events/${started.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 1 });
      expect(startedRes.status).toBe(409);
      expect(startedRes.body.error.code).toBe('EVENT_ALREADY_STARTED');
    });

    it('preserves price snapshot when event price later changes and allows booking exact remaining seats', async () => {
      const event = await seedEvent({ totalSeats: 5, seatsAvailable: 2, priceMinor: 120000 });
      const { token } = await seedUser('snap@example.com');

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 2 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking).toMatchObject({
        eventId: event.id,
        tickets: 2,
        unitPriceMinor: 120000,
        totalPriceMinor: 240000,
        status: 'CONFIRMED',
      });

      const afterBook = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(afterBook.seatsAvailable).toBe(0);
      expect(afterBook.seatsAvailable).toBeGreaterThanOrEqual(0);
      expect(afterBook.seatsAvailable).toBeLessThanOrEqual(afterBook.totalSeats);

      const updateRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ priceMinor: 250000 });
      expect(updateRes.status).toBe(200);

      const storedBooking = await prisma.booking.findUniqueOrThrow({
        where: { id: bookRes.body.booking.id },
      });
      expect(storedBooking.unitPriceMinor).toBe(120000);
      expect(storedBooking.totalPriceMinor).toBe(240000);
    });

    it('prevents overbooking under parallel requests for the last seat (one 201, one 409)', async () => {
      const event = await seedEvent({ totalSeats: 10, seatsAvailable: 1 });
      const userA = await seedUser('a@example.com');
      const userB = await seedUser('b@example.com');

      const [resA, resB] = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userA.token}`)
          .send({ tickets: 1 }),
        request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userB.token}`)
          .send({ tickets: 1 }),
      ]);

      expect([resA.status, resB.status].sort((a, b) => a - b)).toEqual([201, 409]);
      const conflictRes = resA.status === 409 ? resA : resB;
      expect(conflictRes.body.error.code).toBe('INSUFFICIENT_SEATS');

      const finalEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(finalEvent.seatsAvailable).toBe(0);
      expect(finalEvent.seatsAvailable).toBeGreaterThanOrEqual(0);
      expect(finalEvent.seatsAvailable).toBeLessThanOrEqual(finalEvent.totalSeats);
    });
  });

  describe('GET /api/bookings/me and POST /api/bookings/:id/cancel', () => {
    it('enforces 401, malformed id 404, 403 non-owner, 409 started, and prevents double-cancel under parallel calls', async () => {
      const event = await seedEvent({ totalSeats: 10, seatsAvailable: 10 });
      const owner = await seedUser('owner@example.com');
      const stranger = await seedUser('stranger@example.com');

      const anonMe = await request(app).get('/api/bookings/me');
      expect(anonMe.status).toBe(401);

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ tickets: 3 });
      const bookingId = bookRes.body.booking.id as string;

      const malformedRes = await request(app)
        .post('/api/bookings/not-a-uuid/cancel')
        .set('Authorization', `Bearer ${owner.token}`);
      expect(malformedRes.status).toBe(404);

      const forbiddenRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${stranger.token}`);
      expect(forbiddenRes.status).toBe(403);

      // Parallel cancel race -> exactly one 200 and one 409, seats restored once
      const [cancel1, cancel2] = await Promise.all([
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${owner.token}`),
        request(app)
          .post(`/api/bookings/${bookingId}/cancel`)
          .set('Authorization', `Bearer ${owner.token}`),
      ]);
      expect([cancel1.status, cancel2.status].sort((a, b) => a - b)).toEqual([200, 409]);
      const conflictCancel = cancel1.status === 409 ? cancel1 : cancel2;
      expect(conflictCancel.body.error.code).toBe('BOOKING_ALREADY_CANCELLED');

      const afterCancel = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(afterCancel.seatsAvailable).toBe(10);
      expect(afterCancel.seatsAvailable).toBeGreaterThanOrEqual(0);
      expect(afterCancel.seatsAvailable).toBeLessThanOrEqual(afterCancel.totalSeats);

      // Booking on a started event cannot be cancelled once startsAt <= now
      const book2Res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${owner.token}`)
        .send({ tickets: 2 });
      clock.setNow(event.startsAt);
      const startedCancelRes = await request(app)
        .post(`/api/bookings/${book2Res.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${owner.token}`);
      expect(startedCancelRes.status).toBe(409);
      expect(startedCancelRes.body.error.code).toBe('EVENT_ALREADY_STARTED');
    });

    it('blocks event deletion (409) when a real API booking is CONFIRMED, and allows deletion (204) after cancelling', async () => {
      const event = await seedEvent({ code: 'DEL-BOOK', totalSeats: 5, seatsAvailable: 5 });
      const { token } = await seedUser('del@example.com');

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 2 });
      expect(bookRes.status).toBe(201);

      const deleteBlocked = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleteBlocked.status).toBe(409);
      expect(deleteBlocked.body.error.code).toBe('EVENT_HAS_ACTIVE_BOOKINGS');

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookRes.body.booking.id}/cancel`)
        .set('Authorization', `Bearer ${token}`);
      expect(cancelRes.status).toBe(200);

      const deleteAllowed = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(deleteAllowed.status).toBe(204);
    });

    it('completes full end-to-end journey: register -> login -> admin create -> book -> my bookings -> cancel -> seats restored', async () => {
      const regRes = await request(app).post('/api/auth/register').send({
        name: 'Journey User',
        email: 'journey@example.com',
        password: 'Password123!',
      });
      expect(regRes.status).toBe(201);

      const loginRes = await request(app).post('/api/auth/login').send({
        email: 'journey@example.com',
        password: 'Password123!',
      });
      expect(loginRes.status).toBe(200);
      const userJwt = loginRes.body.token as string;

      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          code: 'E2E-001',
          name: 'E2E Concert',
          venue: 'Dome',
          category: 'CONCERT',
          startsAt: '2026-12-26T18:00:00.000Z',
          priceMinor: 50000,
          totalSeats: 20,
        });
      expect(createRes.status).toBe(201);
      const eventId = createRes.body.event.id as string;

      const bookRes = await request(app)
        .post(`/api/events/${eventId}/book`)
        .set('Authorization', `Bearer ${userJwt}`)
        .send({ tickets: 4 });
      expect(bookRes.status).toBe(201);
      const bookingId = bookRes.body.booking.id as string;

      const meBefore = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userJwt}`);
      expect(meBefore.status).toBe(200);
      expect(meBefore.body.bookings).toHaveLength(1);
      expect(meBefore.body.bookings[0]).toMatchObject({
        id: bookingId,
        tickets: 4,
        totalPriceMinor: 200000,
        status: 'CONFIRMED',
        cancellable: true,
        event: { id: eventId, code: 'E2E-001' },
      });

      const cancelRes = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userJwt}`);
      expect(cancelRes.status).toBe(200);
      expect(cancelRes.body.booking.status).toBe('CANCELLED');

      const meAfter = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userJwt}`);
      expect(meAfter.body.bookings[0].cancellable).toBe(false);

      const listRes = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userJwt}`);
      expect(listRes.body.events[0].seatsAvailable).toBe(20);
    });
  });

  describe('POST /api/events/:id/book — numeric limits', () => {
    it('rejects tickets > MAX_SEATS and 1e21 with 400 VALIDATION_ERROR without changing seats', async () => {
      const event = await seedEvent({ code: 'BOOK-LIM-1', totalSeats: 50, seatsAvailable: 50 });
      const { token } = await seedUser('lim@example.com');

      const overLimit = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 1_000_001 });
      expect(overLimit.status).toBe(400);
      expect(overLimit.body.error.code).toBe('VALIDATION_ERROR');

      const hugeTickets = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${token}`)
        .send({ tickets: 1e21 });
      expect(hugeTickets.status).toBe(400);

      const unchanged = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(unchanged.seatsAvailable).toBe(50);
    });
  });
});
