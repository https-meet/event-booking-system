import request from 'supertest';
import { FakeClock } from '../fakes/FakeClock';
import { resetDatabase } from '../helpers/db';
import { createTestApp } from '../helpers/test-app';

describe('Events routes (/api/events)', () => {
  const initialNow = new Date('2026-12-20T10:00:00.000Z');
  const clock = new FakeClock(initialNow);
  const { app, prisma, tokenService } = createTestApp({ clock });

  const adminToken = tokenService.sign({ sub: 'admin-1', role: 'ADMIN' });
  const userToken = tokenService.sign({ sub: 'user-1', role: 'USER' });

  beforeEach(async () => {
    clock.setNow(initialNow);
    await resetDatabase(prisma);
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('POST /api/events', () => {
    const validBody = {
      code: ' conc-001 ',
      name: 'Arijit Live',
      venue: 'Narendra Modi Stadium',
      category: 'concert',
      startsAt: '2026-12-25T13:30:00.000Z',
      priceMinor: 150000,
      totalSeats: 500,
    };

    it('allows ADMIN to create an event with normalized code/category and seatsAvailable = totalSeats', async () => {
      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validBody);

      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        event: {
          id: expect.any(String),
          code: 'CONC-001',
          name: 'Arijit Live',
          venue: 'Narendra Modi Stadium',
          category: 'CONCERT',
          startsAt: '2026-12-25T13:30:00.000Z',
          priceMinor: 150000,
          totalSeats: 500,
          seatsAvailable: 500,
          imageUrl: null,
        },
      });
    });

    it('rejects anonymous (401), USER (403), invalid payloads (400), and duplicate code (409)', async () => {
      const anonRes = await request(app).post('/api/events').send(validBody);
      expect(anonRes.status).toBe(401);

      const userRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send(validBody);
      expect(userRes.status).toBe(403);

      const badRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validBody, startsAt: '2026-12-19T10:00:00.000Z' });
      expect(badRes.status).toBe(400);
      expect(badRes.body.error.code).toBe('VALIDATION_ERROR');

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validBody);

      const dupRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validBody, code: 'CONC-001' });
      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error.code).toBe('EVENT_CODE_ALREADY_EXISTS');
    });

    it('handles concurrent event creation with the same code (one 201, one 409)', async () => {
      const [first, second] = await Promise.all([
        request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ ...validBody, code: 'RACE-001' }),
        request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ ...validBody, code: 'race-001' }),
      ]);

      expect([first.status, second.status].sort((a, b) => a - b)).toEqual([201, 409]);
      const conflict = first.status === 409 ? first : second;
      expect(conflict.body.error.code).toBe('EVENT_CODE_ALREADY_EXISTS');
    });
  });

  describe('GET /api/events and GET /api/events/search', () => {
    it('requires login (401) and lists only upcoming events (excluding startsAt === now) ascending', async () => {
      const anonRes = await request(app).get('/api/events');
      expect(anonRes.status).toBe(401);

      await prisma.event.createMany({
        data: [
          {
            code: 'PAST-1',
            name: 'Past',
            venue: 'V1',
            category: 'CONCERT',
            startsAt: new Date('2026-12-19T10:00:00.000Z'),
            priceMinor: 1000,
            totalSeats: 10,
            seatsAvailable: 10,
          },
          {
            code: 'EXACT-NOW',
            name: 'Exact Now',
            venue: 'V1',
            category: 'CONCERT',
            startsAt: initialNow,
            priceMinor: 1000,
            totalSeats: 10,
            seatsAvailable: 10,
          },
          {
            code: 'LATER-1',
            name: 'Later',
            venue: 'V2',
            category: 'SPORTS',
            startsAt: new Date('2026-12-28T10:00:00.000Z'),
            priceMinor: 2000,
            totalSeats: 20,
            seatsAvailable: 20,
          },
          {
            code: 'SOONER-1',
            name: 'Sooner',
            venue: 'V3',
            category: 'CONCERT',
            startsAt: new Date('2026-12-22T20:00:00.000Z'),
            priceMinor: 3000,
            totalSeats: 30,
            seatsAvailable: 30,
          },
        ],
      });

      const res = await request(app).get('/api/events').set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events.map((e: { code: string }) => e.code)).toEqual(['SOONER-1', 'LATER-1']);
    });

    it('search receives parsed query values (date-only dateTo = end of day UTC) and combines filters', async () => {
      await prisma.event.createMany({
        data: [
          {
            code: 'EV-DAY-END',
            name: 'Jazz Night',
            venue: 'Mumbai Arena',
            category: 'CONCERT',
            startsAt: new Date('2026-12-22T20:00:00.000Z'),
            priceMinor: 15000,
            totalSeats: 50,
            seatsAvailable: 50,
          },
          {
            code: 'EV-NEXT-DAY',
            name: 'Jazz Morning',
            venue: 'Mumbai Arena',
            category: 'CONCERT',
            startsAt: new Date('2026-12-23T08:00:00.000Z'),
            priceMinor: 15000,
            totalSeats: 50,
            seatsAvailable: 50,
          },
        ],
      });

      const res = await request(app)
        .get('/api/events/search')
        .query({
          name: 'jazz',
          venue: 'mumbai',
          category: 'concert',
          dateFrom: '2026-12-22',
          dateTo: '2026-12-22',
          minPrice: '10000',
          maxPrice: '20000',
        })
        .set('Authorization', `Bearer ${userToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events.map((e: { code: string }) => e.code)).toEqual(['EV-DAY-END']);

      const badRangeRes = await request(app)
        .get('/api/events/search')
        .query({ dateFrom: '2026-12-25', dateTo: '2026-12-20' })
        .set('Authorization', `Bearer ${userToken}`);
      expect(badRangeRes.status).toBe(400);
      expect(badRangeRes.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('PUT /api/events/:id', () => {
    it('updates partial fields, rejects seat fields (400), missing/malformed id (404), and started events (409)', async () => {
      const event = await prisma.event.create({
        data: {
          code: 'UPD-1',
          name: 'Original',
          venue: 'Venue A',
          category: 'THEATRE',
          startsAt: new Date('2026-12-25T10:00:00.000Z'),
          priceMinor: 10000,
          totalSeats: 40,
          seatsAvailable: 40,
        },
      });

      const okRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ code: 'upd-1', name: 'Updated Show', priceMinor: 12000 });
      expect(okRes.status).toBe(200);
      expect(okRes.body.event.name).toBe('Updated Show');
      expect(okRes.body.event.priceMinor).toBe(12000);

      const seatFieldRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ totalSeats: 999 });
      expect(seatFieldRes.status).toBe(400);
      expect(seatFieldRes.body.error.code).toBe('VALIDATION_ERROR');

      const userRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Nope' });
      expect(userRes.status).toBe(403);

      const notFoundRes = await request(app)
        .put('/api/events/malformed-id')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Missing' });
      expect(notFoundRes.status).toBe(404);

      clock.setNow(new Date('2026-12-25T10:00:00.000Z'));
      const startedRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Too Late' });
      expect(startedRes.status).toBe(409);
      expect(startedRes.body.error.code).toBe('EVENT_ALREADY_STARTED');
    });
  });

  describe('DELETE /api/events/:id and POST /api/events/:id/add-seats', () => {
    it('deletes event with no confirmed bookings (204) and returns 409 when CONFIRMED booking exists', async () => {
      const user = await prisma.user.create({
        data: { name: 'U', email: 'u@example.com', passwordHash: 'h', role: 'USER' },
      });
      const activeEvent = await prisma.event.create({
        data: {
          code: 'ACT-1',
          name: 'Active',
          venue: 'V',
          category: 'SPORTS',
          startsAt: new Date('2026-12-25T10:00:00.000Z'),
          priceMinor: 5000,
          totalSeats: 20,
          seatsAvailable: 18,
        },
      });
      await prisma.booking.create({
        data: {
          userId: user.id,
          eventId: activeEvent.id,
          tickets: 2,
          unitPriceMinor: 5000,
          totalPriceMinor: 10000,
          status: 'CONFIRMED',
        },
      });

      const conflictRes = await request(app)
        .delete(`/api/events/${activeEvent.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(conflictRes.status).toBe(409);
      expect(conflictRes.body.error.code).toBe('EVENT_HAS_ACTIVE_BOOKINGS');

      const freeEvent = await prisma.event.create({
        data: {
          code: 'FREE-1',
          name: 'Free',
          venue: 'V',
          category: 'SPORTS',
          startsAt: new Date('2026-12-25T10:00:00.000Z'),
          priceMinor: 5000,
          totalSeats: 20,
          seatsAvailable: 20,
        },
      });
      const delRes = await request(app)
        .delete(`/api/events/${freeEvent.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(204);

      const missingRes = await request(app)
        .delete('/api/events/not-found-id')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(missingRes.status).toBe(404);
    });

    it('adds seats atomically (200) and rejects invalid count (400), unknown id (404), and started event (409)', async () => {
      const event = await prisma.event.create({
        data: {
          code: 'SEAT-1',
          name: 'Seats',
          venue: 'V',
          category: 'CONFERENCE',
          startsAt: new Date('2026-12-25T10:00:00.000Z'),
          priceMinor: 5000,
          totalSeats: 50,
          seatsAvailable: 10,
        },
      });

      const okRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 25 });
      expect(okRes.status).toBe(200);
      expect(okRes.body.event.totalSeats).toBe(75);
      expect(okRes.body.event.seatsAvailable).toBe(35);

      const badRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 0 });
      expect(badRes.status).toBe(400);

      const missingRes = await request(app)
        .post('/api/events/unknown-id/add-seats')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 10 });
      expect(missingRes.status).toBe(404);

      clock.setNow(new Date('2026-12-25T10:00:00.000Z'));
      const startedRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 10 });
      expect(startedRes.status).toBe(409);
      expect(startedRes.body.error.code).toBe('EVENT_ALREADY_STARTED');
    });
  });

  describe('GET /api/events/search — numeric limits', () => {
    it('reproduces bug: rejects minPrice or maxPrice above MAX_PRICE_MINOR (e.g. 524444444400000) with 400 instead of 500', async () => {
      const maxRes = await request(app)
        .get('/api/events/search?minPrice=1000&maxPrice=524444444400000')
        .set('Authorization', `Bearer ${userToken}`);

      expect(maxRes.status).toBe(400);
      expect(maxRes.body.error.code).toBe('VALIDATION_ERROR');
      expect(maxRes.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'maxPrice' })]),
      );

      const minRes = await request(app)
        .get('/api/events/search?minPrice=100000001')
        .set('Authorization', `Bearer ${userToken}`);

      expect(minRes.status).toBe(400);
      expect(minRes.body.error.code).toBe('VALIDATION_ERROR');
      expect(minRes.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'minPrice' })]),
      );
    });
  });

  describe('POST /api/events and PUT /api/events/:id — numeric limits', () => {
    it('rejects priceMinor > MAX_PRICE_MINOR, totalSeats > MAX_SEATS, and 1e21/"1e400" with 400 VALIDATION_ERROR', async () => {
      const base = {
        code: 'LIM-HTTP-1',
        name: 'Limit Show',
        venue: 'Arena',
        category: 'CONCERT',
        startsAt: '2026-12-25T10:00:00.000Z',
        priceMinor: 10000,
        totalSeats: 100,
      };

      const overPrice = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...base, priceMinor: 100_000_001 });
      expect(overPrice.status).toBe(400);
      expect(overPrice.body.error.code).toBe('VALIDATION_ERROR');

      const hugePrice = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...base, priceMinor: 1e21 });
      expect(hugePrice.status).toBe(400);

      const overSeats = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...base, totalSeats: 1_000_001 });
      expect(overSeats.status).toBe(400);
      expect(overSeats.body.error.code).toBe('VALIDATION_ERROR');

      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(base);
      expect(created.status).toBe(201);

      const updateOverPrice = await request(app)
        .put(`/api/events/${created.body.event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ priceMinor: 100_000_001 });
      expect(updateOverPrice.status).toBe(400);
      expect(updateOverPrice.body.error.code).toBe('VALIDATION_ERROR');

      const rawJsonOverflow = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .set('Content-Type', 'application/json')
        .send(
          '{"code":"RAW-1","name":"Raw","venue":"V","category":"CONCERT","startsAt":"2026-12-25T10:00:00.000Z","priceMinor":1e400,"totalSeats":10}',
        );
      expect(rawJsonOverflow.status).toBe(400);
    });
  });

  describe('POST /api/events/:id/add-seats — numeric limits and SEAT_CAPACITY_EXCEEDED', () => {
    it('rejects seats > MAX_SEATS (400) and enforces totalSeats <= MAX_SEATS atomically (409 SEAT_CAPACITY_EXCEEDED)', async () => {
      const event = await prisma.event.create({
        data: {
          code: 'CAP-INT-1',
          name: 'Capacity Test',
          venue: 'Mega Dome',
          category: 'SPORTS',
          startsAt: new Date('2026-12-25T10:00:00.000Z'),
          priceMinor: 10000,
          totalSeats: 999_990,
          seatsAvailable: 999_990,
        },
      });

      const overSeats = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 1_000_001 });
      expect(overSeats.status).toBe(400);

      const hugeSeats = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 1e21 });
      expect(hugeSeats.status).toBe(400);

      const exceeded = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ seats: 11 });
      expect(exceeded.status).toBe(409);
      expect(exceeded.body.error.code).toBe('SEAT_CAPACITY_EXCEEDED');

      const stillUnchanged = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(stillUnchanged.totalSeats).toBe(999_990);
      expect(stillUnchanged.seatsAvailable).toBe(999_990);

      const [resA, resB] = await Promise.all([
        request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: 6 }),
        request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ seats: 6 }),
      ]);
      expect([resA.status, resB.status].sort((a, b) => a - b)).toEqual([200, 409]);
      const finalEvent = await prisma.event.findUniqueOrThrow({ where: { id: event.id } });
      expect(finalEvent.totalSeats).toBe(999_996);
    });
  });

  describe('optional poster imageUrl on POST and PUT /api/events', () => {
    const baseBody = {
      code: 'POSTER-1',
      name: 'Poster Event',
      venue: 'Canvas Hall',
      category: 'CONCERT',
      startsAt: '2026-12-25T13:30:00.000Z',
      priceMinor: 100000,
      totalSeats: 100,
    };

    it('creates events with trimmed https:// or /posters/... URLs, preserves on unrelated PUT, and clears with null', async () => {
      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...baseBody, imageUrl: '  https://cdn.example.com/posters/show.jpg  ' });

      expect(createRes.status).toBe(201);
      expect(createRes.body.event.imageUrl).toBe('https://cdn.example.com/posters/show.jpg');
      const eventId = createRes.body.event.id as string;

      const keepRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Renamed Event' });

      expect(keepRes.status).toBe(200);
      expect(keepRes.body.event.imageUrl).toBe('https://cdn.example.com/posters/show.jpg');

      const relRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ imageUrl: ' /posters/conc-01.svg ' });

      expect(relRes.status).toBe(200);
      expect(relRes.body.event.imageUrl).toBe('/posters/conc-01.svg');

      const clearRes = await request(app)
        .put(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ imageUrl: null });

      expect(clearRes.status).toBe(200);
      expect(clearRes.body.event.imageUrl).toBeNull();
    });

    it('rejects javascript:, data:, http://, //evil.com, /\\evil.com, and credentialed URLs with 400 VALIDATION_ERROR', async () => {
      const maliciousAndInvalid = [
        'javascript:alert(1)',
        'data:image/svg+xml,<svg></svg>',
        'http://example.com/poster.png',
        '//evil.com/x.png',
        '/\\evil.com',
        'https://user:pass@host/x.png',
      ];

      for (const badUrl of maliciousAndInvalid) {
        const res = await request(app)
          .post('/api/events')
          .set('Authorization', `Bearer ${adminToken}`)
          .send({ ...baseBody, code: 'BAD-POSTER', imageUrl: badUrl });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
      }
    });
  });
});
