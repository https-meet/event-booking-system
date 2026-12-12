import { z } from 'zod';
import { EventCategory } from './event.types';

export const createEventSchema = z.object({
  code: z.string(),
  name: z.string(),
  venue: z.string(),
  category: z.custom<EventCategory>(),
  startsAt: z.coerce.date(),
  priceMinor: z.number(),
  totalSeats: z.number(),
});

export const updateEventSchema = z.object({
  code: z.string().optional(),
  name: z.string().optional(),
  venue: z.string().optional(),
  category: z.custom<EventCategory>().optional(),
  startsAt: z.coerce.date().optional(),
  priceMinor: z.number().optional(),
});

export const addSeatsSchema = z.object({
  seats: z.number(),
});

export const searchEventsQuerySchema = z.object({
  name: z.string().optional(),
  venue: z.string().optional(),
  category: z.custom<EventCategory>().optional(),
  dateFrom: z.coerce.date().optional(),
  dateTo: z.coerce.date().optional(),
  minPrice: z.number().optional(),
  maxPrice: z.number().optional(),
});

export type CreateEventBody = z.infer<typeof createEventSchema>;
export type UpdateEventBody = z.infer<typeof updateEventSchema>;
export type AddSeatsBody = z.infer<typeof addSeatsSchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
