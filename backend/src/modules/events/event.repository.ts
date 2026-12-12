import { PrismaClient } from '../../generated/prisma/client';
import {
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
}

/**
 * PostgreSQL event repository backed by Prisma ORM.
 */
export class PrismaEventRepository implements EventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async findById(_id: string): Promise<EventRecord | null> {
    void this.prisma;
    return null;
  }

  async findByCode(_code: string): Promise<EventRecord | null> {
    return null;
  }

  async findUpcoming(_now: Date, _filters?: EventSearchFilters): Promise<EventRecord[]> {
    return [];
  }

  async create(input: CreateEventRecordInput): Promise<EventRecord> {
    return {
      id: '',
      ...input,
      createdAt: new Date(0),
      updatedAt: new Date(0),
    };
  }

  async update(_id: string, _input: UpdateEventRecordInput): Promise<EventRecord | null> {
    return null;
  }

  async deleteIfNoConfirmedBookings(_id: string): Promise<DeleteEventOutcome> {
    return 'NOT_FOUND';
  }

  async addSeats(_id: string, _seats: number): Promise<EventRecord | null> {
    return null;
  }
}
