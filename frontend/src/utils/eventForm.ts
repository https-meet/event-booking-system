import { CreateEventRequest, EventCategory, UpdateEventRequest } from '../types/event';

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

export function rupeesToPaise(_value: string): number | null {
  return null;
}

export function paiseToRupeesInput(_priceMinor: number): string {
  return '';
}

export function isoToLocalDateTimeInput(_isoString: string): string {
  return '';
}

export function localDateTimeInputToIso(_localValue: string): string | null {
  return null;
}

export function buildCreateEventPayload(
  _values: EventFormValues,
  _now?: Date,
): { payload?: CreateEventRequest; errors: EventFormErrors } {
  return { errors: {} };
}

export function buildUpdateEventPayload(
  _values: EventFormValues,
  _now?: Date,
): { payload?: UpdateEventRequest; errors: EventFormErrors } {
  return { errors: {} };
}
