import { CreateEventRequest, EventCategory, UpdateEventRequest } from '../types/event';
import { MAX_PRICE_MINOR, MAX_SEATS } from './limits';

export interface EventFormValues {
  code: string;
  name: string;
  venue: string;
  category: EventCategory;
  startsAtLocal: string;
  priceRupees: string;
  totalSeats: string;
}

export type EventFormErrors = Partial<Record<keyof EventFormValues, string>>;

const RUPEE_PATTERN = /^\d+(?:\.\d{1,2})?$/;
const LOCAL_DATETIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const POSITIVE_INT_PATTERN = /^\d+$/;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/**
 * Parses a non-negative rupee string (max 2 decimal places) into exact integer paise
 * via string digit math so floating-point rounding (e.g. 19.99 * 100) cannot happen.
 */
export function rupeesToPaise(value: string): number | null {
  const trimmed = value.trim();
  if (!RUPEE_PATTERN.test(trimmed)) {
    return null;
  }

  const [wholePart, decimalPart = ''] = trimmed.split('.');
  const paise = Number(wholePart) * 100 + Number(decimalPart.padEnd(2, '0'));
  return Number.isSafeInteger(paise) ? paise : null;
}

/**
 * Formats integer paise back into a clean rupee input string without float division drift.
 */
export function paiseToRupeesInput(priceMinor: number): string {
  if (!Number.isInteger(priceMinor) || priceMinor < 0) {
    return '0';
  }
  const whole = Math.trunc(priceMinor / 100);
  const remainder = priceMinor % 100;
  return remainder === 0 ? String(whole) : `${whole}.${pad2(remainder)}`;
}

/**
 * Converts a UTC ISO timestamp into a local YYYY-MM-DDTHH:mm string for <input type="datetime-local">.
 */
export function isoToLocalDateTimeInput(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

/**
 * Converts a local YYYY-MM-DDTHH:mm string back into a UTC ISO-8601 timestamp.
 */
export function localDateTimeInputToIso(localValue: string): string | null {
  const match = LOCAL_DATETIME_PATTERN.exec(localValue.trim());
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);

  const date = new Date(year, month - 1, day, hour, minute, 0, 0);
  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute
  ) {
    return null;
  }

  return date.toISOString();
}

function validateCommonEventFields(
  values: EventFormValues,
  now: Date,
): { payload?: UpdateEventRequest; errors: EventFormErrors } {
  const errors: EventFormErrors = {};
  const code = values.code.trim().toUpperCase();
  const name = values.name.trim();
  const venue = values.venue.trim();

  if (!code) {
    errors.code = 'Event code is required.';
  } else if (code.length > 30) {
    errors.code = 'Event code must be at most 30 characters.';
  }

  if (!name) {
    errors.name = 'Event name is required.';
  }

  if (!venue) {
    errors.venue = 'Venue is required.';
  }

  const startsAtIso = localDateTimeInputToIso(values.startsAtLocal);
  if (!startsAtIso) {
    errors.startsAtLocal = 'Please enter a valid date and time.';
  } else if (new Date(startsAtIso).getTime() <= now.getTime()) {
    errors.startsAtLocal = 'Event date and time must be in the future.';
  }

  const priceMinor = rupeesToPaise(values.priceRupees);
  if (priceMinor === null) {
    errors.priceRupees = 'Price must be 0 or more with up to 2 decimal places.';
  } else if (priceMinor > MAX_PRICE_MINOR) {
    errors.priceRupees = 'Maximum price is INR 10,00,000.';
  }

  if (
    Object.keys(errors).length > 0 ||
    !startsAtIso ||
    priceMinor === null ||
    priceMinor > MAX_PRICE_MINOR
  ) {
    return { errors };
  }

  return {
    errors: {},
    payload: {
      code,
      name,
      venue,
      category: values.category,
      startsAt: startsAtIso,
      priceMinor,
    },
  };
}

/**
 * Validates all fields for creating a new event, converting rupees to paise and local time to ISO.
 */
export function buildCreateEventPayload(
  values: EventFormValues,
  now: Date = new Date(),
): { payload?: CreateEventRequest; errors: EventFormErrors } {
  const common = validateCommonEventFields(values, now);
  const errors: EventFormErrors = { ...common.errors };
  const seatsRaw = values.totalSeats.trim();
  const totalSeats = POSITIVE_INT_PATTERN.test(seatsRaw) ? Number(seatsRaw) : NaN;

  if (!Number.isInteger(totalSeats) || totalSeats < 1) {
    errors.totalSeats = 'Total seats must be a whole number of at least 1.';
  } else if (totalSeats > MAX_SEATS) {
    errors.totalSeats = 'Maximum seats allowed is 1,000,000.';
  }

  if (Object.keys(errors).length > 0 || !common.payload) {
    return { errors };
  }

  return {
    errors: {},
    payload: {
      ...common.payload,
      totalSeats,
    },
  };
}

/**
 * Validates fields for updating an existing event while deliberately excluding seat fields.
 */
export function buildUpdateEventPayload(
  values: EventFormValues,
  now: Date = new Date(),
): { payload?: UpdateEventRequest; errors: EventFormErrors } {
  return validateCommonEventFields(values, now);
}
