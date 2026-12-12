import { EventItem } from '../types/event';

export interface EventBookButtonState {
  disabled: boolean;
  label: 'Sold out' | 'Started' | 'Book';
  reason: 'SOLD_OUT' | 'STARTED' | 'AVAILABLE';
}

export type SeatLevel = 'sold' | 'low' | 'ok';

/**
 * Computes the Book button state for an event card against the current instant.
 */
export function getEventBookingStatus(
  event: Pick<EventItem, 'seatsAvailable' | 'startsAt'>,
  now: Date = new Date(),
): EventBookButtonState {
  if (event.seatsAvailable <= 0) {
    return { disabled: true, label: 'Sold out', reason: 'SOLD_OUT' };
  }

  if (new Date(event.startsAt).getTime() <= now.getTime()) {
    return { disabled: true, label: 'Started', reason: 'STARTED' };
  }

  return { disabled: false, label: 'Book', reason: 'AVAILABLE' };
}

/**
 * Categorizes remaining seat ratio for visual meter and "Few left" tag thresholds.
 */
export function getSeatLevel(seatsAvailable: number, totalSeats: number): SeatLevel {
  if (seatsAvailable <= 0) {
    return 'sold';
  }
  const ratio = totalSeats > 0 ? (seatsAvailable / totalSeats) * 100 : 0;
  return ratio <= 20 ? 'low' : 'ok';
}
