import { Prisma, PrismaClient } from '../../generated/prisma/client';
import { ConflictError } from '../../shared/errors/AppError';
import { MAX_SEATS } from '../../shared/limits';
import {
  AddSeatsOutcome,
  CreateEventRecordInput,
  DeleteEventOutcome,
  EventRecord,
  EventSearchFilters,
  UpdateEventRecordInput,
} from './event.types';

/**
 * Persistence contract for event records.
 */
export interface EventRepository {
  findById(id: string): Promise<EventRecord | null>;
  findByCode(code: string): Promise<EventRecord | null>;
  findUpcoming(now: Date, filters?: EventSearchFilters): Promise<EventRecord[]>;
  create(input: CreateEventRecordInput): Promise<EventRecord>;
  update(id: string, input: UpdateEventRecordInput): Promise<EventRecord | null>;
  deleteIfNoConfirmedBookings(id: string): Promise<DeleteEventOutcome>;
  addSeats(id: string, seats: number): Promise<EventRecord | null>;
  addSeatsWithinCap(id: string, seats: number, maxSeats: number): Promise<AddSeatsOutcome>;
}

function isPrismaError(err: unknown, code: string): boolean {
  return err instanceof Prisma.PrismaClientKnownRequestError && err.code === code;
}

/**
 * PostgreSQL event repository backed by Prisma ORM.
 */
export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(id: string): Promise<EventRecord | null> {
    return this.prisma.event.findUnique({ where: { id } });
  }

  async findByCode(code: string): Promise<EventRecord | null> {
    return this.prisma.event.findUnique({ where: { code } });
  }

  async findUpcoming(now: Date, filters: EventSearchFilters = {}): Promise<EventRecord[]> {
    const startsAtFilter: Prisma.DateTimeFilter = {
      gt: now,
      ...(filters.dateFrom ? { gte: filters.dateFrom } : {}),
      ...(filters.dateTo ? { lte: filters.dateTo } : {}),
    };

    const priceFilter: Prisma.IntFilter | undefined =
      filters.minPrice !== undefined || filters.maxPrice !== undefined
        ? {
            ...(filters.minPrice !== undefined ? { gte: filters.minPrice } : {}),
            ...(filters.maxPrice !== undefined ? { lte: filters.maxPrice } : {}),
          }
        : undefined;

    return this.prisma.event.findMany({
      where: {
        startsAt: startsAtFilter,
        ...(filters.name ? { name: { contains: filters.name, mode: 'insensitive' } } : {}),
        ...(filters.venue ? { venue: { contains: filters.venue, mode: 'insensitive' } } : {}),
        ...(filters.category ? { category: filters.category } : {}),
        ...(priceFilter ? { priceMinor: priceFilter } : {}),
      },
      orderBy: { startsAt: 'asc' },
    });
  }

  async create(input: CreateEventRecordInput): Promise<EventRecord> {
    try {
      return await this.prisma.event.create({ data: input });
    } catch (err: unknown) {
      if (isPrismaError(err, 'P2002')) {
        throw new ConflictError('Event code already exists.', 'EVENT_CODE_ALREADY_EXISTS');
      }
      throw err;
    }
  }

  async update(id: string, input: UpdateEventRecordInput): Promise<EventRecord | null> {
    try {
      return await this.prisma.event.update({
        where: { id },
        data: input,
      });
    } catch (err: unknown) {
      if (isPrismaError(err, 'P2002')) {
        throw new ConflictError('Event code already exists.', 'EVENT_CODE_ALREADY_EXISTS');
      }
      if (isPrismaError(err, 'P2025')) {
        return null;
      }
      throw err;
    }
  }

  async deleteIfNoConfirmedBookings(id: string): Promise<DeleteEventOutcome> {
    // Atomic delete prevents a check-then-delete race when a booking is confirmed concurrently.
    const deleted = await this.prisma.event.deleteMany({
      where: {
        id,
        bookings: {
          none: { status: 'CONFIRMED' },
        },
      },
    });

    if (deleted.count > 0) {
      return 'DELETED';
    }

    const existing = await this.findById(id);
    return existing ? 'HAS_ACTIVE_BOOKINGS' : 'NOT_FOUND';
  }

  async addSeatsWithinCap(id: string, seats: number, maxSeats: number): Promise<AddSeatsOutcome> {
    // Atomic conditional update enforces totalSeats <= maxSeats without check-then-write races.
    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.event.updateMany({
        where: {
          id,
          totalSeats: { lte: maxSeats - seats },
        },
        data: {
          totalSeats: { increment: seats },
          seatsAvailable: { increment: seats },
        },
      });

      if (updated.count === 0) {
        const existing = await tx.event.findUnique({ where: { id } });
        return existing ? { status: 'CAPACITY_EXCEEDED' } : { status: 'NOT_FOUND' };
      }

      const event = await tx.event.findUniqueOrThrow({ where: { id } });
      return { status: 'UPDATED', event };
    });
  }

  async addSeats(id: string, seats: number): Promise<EventRecord | null> {
    const outcome = await this.addSeatsWithinCap(id, seats, MAX_SEATS);
    return outcome.status === 'UPDATED' ? outcome.event : null;
  }
}
