import { z } from 'zod';
import { MAX_PRICE_MINOR, MAX_SEATS } from '../../shared/limits';
import { validatePosterImageUrl } from '../../shared/poster-url';
import { EventCategory } from './event.types';

const VALID_CATEGORIES: readonly EventCategory[] = ['CONCERT', 'CONFERENCE', 'SPORTS', 'THEATRE'];
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const NON_NEGATIVE_INT_REGEX = /^\d+$/;

const categorySchema = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .refine((value): value is EventCategory => VALID_CATEGORIES.includes(value as EventCategory), {
    message: 'Category must be one of CONCERT, CONFERENCE, SPORTS, THEATRE',
  });

const eventCodeSchema = z
  .string()
  .trim()
  .min(1, 'Event code is required')
  .max(30, 'Event code must be at most 30 characters')
  .transform((value) => value.toUpperCase());

function parseIsoDate(value: string, dateOnlySuffix: string): Date | null {
  const trimmed = value.trim();
  if (DATE_ONLY_REGEX.test(trimmed)) {
    const parsed = new Date(`${trimmed}${dateOnlySuffix}`);
    if (Number.isNaN(parsed.getTime()) || !parsed.toISOString().startsWith(trimmed)) {
      return null;
    }
    return parsed;
  }

  // Require an explicit time/ISO format rather than loose Date.parse strings.
  if (!/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) {
    return null;
  }
  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

const strictIsoDateTimeSchema = z
  .string()
  .trim()
  .transform((value, ctx) => {
    const parsed = parseIsoDate(value, 'T00:00:00.000Z');
    if (!parsed || DATE_ONLY_REGEX.test(value.trim())) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'startsAt must be a valid ISO-8601 date-time string',
      });
      return z.NEVER;
    }
    return parsed;
  });

function makeQueryDateSchema(dateOnlySuffix: string) {
  return z
    .string()
    .trim()
    .transform((value, ctx) => {
      const parsed = parseIsoDate(value, dateOnlySuffix);
      if (!parsed) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Must be a valid ISO-8601 date or date-time string',
        });
        return z.NEVER;
      }
      return parsed;
    });
}

const queryPriceSchema = z
  .string()
  .trim()
  .refine((value) => NON_NEGATIVE_INT_REGEX.test(value), {
    message: 'Price filter must be a non-negative integer in minor units',
  })
  .transform((value) => Number(value))
  .refine((value) => Number.isSafeInteger(value) && value <= MAX_PRICE_MINOR, {
    message: `Price filter must be at most ${MAX_PRICE_MINOR} minor units`,
  });

const priceMinorSchema = z
  .number()
  .int('priceMinor must be an integer')
  .min(0)
  .max(MAX_PRICE_MINOR, `priceMinor must be at most ${MAX_PRICE_MINOR}`);

const posterImageUrlSchema = z
  .union([
    z.null(),
    z.string().transform((value, ctx) => {
      const result = validatePosterImageUrl(value);
      if (!result.valid || result.value === undefined) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: result.error ?? 'Invalid poster image URL',
        });
        return z.NEVER;
      }
      return result.value;
    }),
  ])
  .optional();

export const createEventSchema = z
  .object({
    code: eventCodeSchema,
    name: z.string().trim().min(1, 'Name is required').max(120),
    venue: z.string().trim().min(1, 'Venue is required').max(160),
    category: categorySchema,
    startsAt: strictIsoDateTimeSchema,
    priceMinor: priceMinorSchema,
    totalSeats: z
      .number()
      .int('totalSeats must be an integer')
      .min(1)
      .max(MAX_SEATS, `totalSeats must be at most ${MAX_SEATS}`),
    imageUrl: posterImageUrlSchema,
  })
  .strict();

export const updateEventSchema = z
  .object({
    code: eventCodeSchema.optional(),
    name: z.string().trim().min(1).max(120).optional(),
    venue: z.string().trim().min(1).max(160).optional(),
    category: categorySchema.optional(),
    startsAt: strictIsoDateTimeSchema.optional(),
    priceMinor: priceMinorSchema.optional(),
    imageUrl: posterImageUrlSchema,
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one updatable field must be provided',
  });

export const addSeatsSchema = z
  .object({
    seats: z
      .number()
      .int('seats must be an integer')
      .min(1)
      .max(MAX_SEATS, `seats must be at most ${MAX_SEATS}`),
  })
  .strict();

export const searchEventsQuerySchema = z
  .object({
    name: z.string().trim().min(1).optional(),
    venue: z.string().trim().min(1).optional(),
    category: categorySchema.optional(),
    dateFrom: makeQueryDateSchema('T00:00:00.000Z').optional(),
    dateTo: makeQueryDateSchema('T23:59:59.999Z').optional(),
    minPrice: queryPriceSchema.optional(),
    maxPrice: queryPriceSchema.optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.dateFrom && data.dateTo && data.dateFrom.getTime() > data.dateTo.getTime()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dateFrom'],
        message: 'dateFrom must be before or equal to dateTo',
      });
    }
    if (
      data.minPrice !== undefined &&
      data.maxPrice !== undefined &&
      data.minPrice > data.maxPrice
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minPrice'],
        message: 'minPrice must be less than or equal to maxPrice',
      });
    }
  });

export type CreateEventBody = z.infer<typeof createEventSchema>;
export type UpdateEventBody = z.infer<typeof updateEventSchema>;
export type AddSeatsBody = z.infer<typeof addSeatsSchema>;
export type SearchEventsQuery = z.infer<typeof searchEventsQuerySchema>;
