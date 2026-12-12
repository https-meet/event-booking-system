import { EventCategory, EventSearchParams } from '../types/event';
import { rupeesToPaise } from './eventForm';
import { MAX_PRICE_MINOR } from './limits';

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
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return undefined;
  }

  const monthIndex = month - 1;
  const date =
    boundary === 'start'
      ? new Date(year, monthIndex, day, 0, 0, 0, 0)
      : new Date(year, monthIndex, day, 23, 59, 59, 999);

  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== monthIndex ||
    date.getDate() !== day
  ) {
    return undefined;
  }

  return date.toISOString();
}

function parsePriceFilterField(raw: string): { value?: number; error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return {};
  }

  const paise = rupeesToPaise(trimmed);
  if (paise === null) {
    return { error: 'Enter a valid non-negative price (max 2 decimals).' };
  }
  if (paise > MAX_PRICE_MINOR) {
    return { error: 'Maximum price is INR 10,00,000.' };
  }
  return { value: paise };
}

/**
 * Validates event filter inputs without calling Date.toISOString on invalid dates,
 * returning both converted API search params and field-level error messages.
 */
export function validateEventFilters(draft: EventFilterDraft): ValidatedEventFilters {
  const params: EventSearchParams = {};
  const errors: EventFilterErrors = {};

  const name = draft.name.trim();
  if (name) params.name = name;

  const venue = draft.venue.trim();
  if (venue) params.venue = venue;

  if (draft.category) params.category = draft.category;

  const dateFromRaw = draft.dateFrom.trim();
  if (dateFromRaw) {
    const dateFrom = toLocalDayBoundaryIso(dateFromRaw, 'start');
    if (!dateFrom) {
      errors.dateFrom = 'Enter a valid date.';
    } else {
      params.dateFrom = dateFrom;
    }
  }

  const dateToRaw = draft.dateTo.trim();
  if (dateToRaw) {
    const dateTo = toLocalDayBoundaryIso(dateToRaw, 'end');
    if (!dateTo) {
      errors.dateTo = 'Enter a valid date.';
    } else {
      params.dateTo = dateTo;
    }
  }

  if (params.dateFrom && params.dateTo && dateFromRaw > dateToRaw) {
    errors.dateTo = 'End date must be on or after start date.';
  }

  const minPriceResult = parsePriceFilterField(draft.minPriceRupees);
  if (minPriceResult.error) errors.minPriceRupees = minPriceResult.error;
  if (minPriceResult.value !== undefined) params.minPrice = minPriceResult.value;

  const maxPriceResult = parsePriceFilterField(draft.maxPriceRupees);
  if (maxPriceResult.error) errors.maxPriceRupees = maxPriceResult.error;
  if (maxPriceResult.value !== undefined) params.maxPrice = maxPriceResult.value;

  if (
    params.minPrice !== undefined &&
    params.maxPrice !== undefined &&
    params.minPrice > params.maxPrice
  ) {
    errors.maxPriceRupees = 'Max price cannot be less than min price.';
  }

  return {
    params,
    errors,
    isValid: Object.keys(errors).length === 0,
  };
}

/**
 * Converts UI filter inputs (local YYYY-MM-DD dates and INR rupees) into API query params.
 */
export function buildEventSearchParams(draft: EventFilterDraft): EventSearchParams {
  return validateEventFilters(draft).params;
}
