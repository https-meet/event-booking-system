import { EventCategory, EventSearchParams } from '../types/event';

export interface EventFilterDraft {
  name: string;
  venue: string;
  category: '' | EventCategory;
  dateFrom: string;
  dateTo: string;
  minPriceRupees: string;
  maxPriceRupees: string;
}

export const EMPTY_EVENT_FILTER_DRAFT: EventFilterDraft = {
  name: '',
  venue: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minPriceRupees: '',
  maxPriceRupees: '',
};

export type EventFilterErrors = Partial<Record<keyof EventFilterDraft, string>>;

export interface ValidatedEventFilters {
  params: EventSearchParams;
  errors: EventFilterErrors;
  isValid: boolean;
}

function toLocalDayBoundaryIso(dateInput: string, boundary: 'start' | 'end'): string | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateInput.trim());
  if (!match) return undefined;

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date =
    boundary === 'start'
      ? new Date(year, monthIndex, day, 0, 0, 0, 0)
      : new Date(year, monthIndex, day, 23, 59, 59, 999);

  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

function rupeesToPaise(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0) return undefined;
  return Math.round(parsed * 100);
}

/**
 * Converts UI filter inputs (local YYYY-MM-DD dates and INR rupees) into API query params.
 */
export function buildEventSearchParams(draft: EventFilterDraft): EventSearchParams {
  const params: EventSearchParams = {};

  const name = draft.name.trim();
  if (name) params.name = name;

  const venue = draft.venue.trim();
  if (venue) params.venue = venue;

  if (draft.category) params.category = draft.category;

  const dateFrom = toLocalDayBoundaryIso(draft.dateFrom, 'start');
  if (dateFrom) params.dateFrom = dateFrom;

  const dateTo = toLocalDayBoundaryIso(draft.dateTo, 'end');
  if (dateTo) params.dateTo = dateTo;

  const minPrice = rupeesToPaise(draft.minPriceRupees);
  if (minPrice !== undefined) params.minPrice = minPrice;

  const maxPrice = rupeesToPaise(draft.maxPriceRupees);
  if (maxPrice !== undefined) params.maxPrice = maxPrice;

  return params;
}

export function validateEventFilters(draft: EventFilterDraft): ValidatedEventFilters {
  return {
    params: buildEventSearchParams(draft),
    errors: {},
    isValid: true,
  };
}
