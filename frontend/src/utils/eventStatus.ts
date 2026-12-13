import { EventItem } from '../types/event';

export interface EventBookButtonState {
  disabled: boolean;
  label: 'Sold out' | 'Started' | 'Book';
  reason: 'SOLD_OUT' | 'STARTED' | 'AVAILABLE';
}

export type SeatLevel = 'sold' | 'low' | 'ok';

export interface EventsSummary {
  upcomingCount: number;
  soldOutCount: number;
  fewLeftCount: number;
  totalOpenSeats: number;
}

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

/**
 * Computes summary counts across upcoming events for the Admin summary strip.
 * Stub implementation to drive strict TDD.
 */
export function summarizeEvents(
  _events: readonly Pick<EventItem, 'seatsAvailable' | 'totalSeats'>[],
): EventsSummary {
  return {
    upcomingCount: 0,
    soldOutCount: 0,
    fewLeftCount: 0,
    totalOpenSeats: 0,
  };
}
