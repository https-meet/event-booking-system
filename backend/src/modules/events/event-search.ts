import { ValidationError } from '../../shared/errors/AppError';
import { EventSearchFilters } from './event.types';

/**
 * Normalizes an event code by trimming whitespace and uppercasing it (G#14).
 */
export function normalizeEventCode(code: string): string {
  return code.trim().toUpperCase();
}

/**
 * Returns true once the event's start instant has been reached (startsAt <= now, G#11).
 */
export function hasEventStarted(startsAt: Date, now: Date): boolean {
  return startsAt.getTime() <= now.getTime();
}

/**
 * Validates search range bounds and returns normalized filter values.
 * @throws ValidationError if dateFrom > dateTo or minPrice > maxPrice.
 */
export function validateSearchFilters(filters: EventSearchFilters): EventSearchFilters {
  if (
    filters.dateFrom &&
    filters.dateTo &&
    filters.dateFrom.getTime() > filters.dateTo.getTime()
  ) {
    throw new ValidationError('dateFrom must be before or equal to dateTo.', [
      { field: 'dateFrom', message: 'dateFrom must be before or equal to dateTo' },
    ]);
  }

  if (
    filters.minPrice !== undefined &&
    filters.maxPrice !== undefined &&
    filters.minPrice > filters.maxPrice
  ) {
    throw new ValidationError('minPrice must be less than or equal to maxPrice.', [
      { field: 'minPrice', message: 'minPrice must be less than or equal to maxPrice' },
    ]);
  }

  return {
    ...(filters.name ? { name: filters.name.trim() } : {}),
    ...(filters.venue ? { venue: filters.venue.trim() } : {}),
    ...(filters.category ? { category: filters.category } : {}),
    ...(filters.dateFrom ? { dateFrom: filters.dateFrom } : {}),
    ...(filters.dateTo ? { dateTo: filters.dateTo } : {}),
    ...(filters.minPrice !== undefined ? { minPrice: filters.minPrice } : {}),
    ...(filters.maxPrice !== undefined ? { maxPrice: filters.maxPrice } : {}),
  };
}
