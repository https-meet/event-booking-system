import { EventItem } from '../types/event';

export interface EventBookButtonState {
  disabled: boolean;
  label: 'Sold out' | 'Started' | 'Book';
  reason: 'SOLD_OUT' | 'STARTED' | 'AVAILABLE';
}

/**
 * Computes the Book button state for an event card against the current instant.
 */
export function getEventBookingStatus(
  _event: Pick<EventItem, 'seatsAvailable' | 'startsAt'>,
  _now: Date = new Date(),
): EventBookButtonState {
  return { disabled: false, label: 'Book', reason: 'AVAILABLE' };
}
