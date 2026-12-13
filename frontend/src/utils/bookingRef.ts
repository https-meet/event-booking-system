/**
 * Formats the leading 8 characters of a booking UUID as an uppercase ticket reference.
 */
export function shortBookingRef(bookingId: string): string {
  return bookingId.trim().slice(0, 8).toUpperCase();
}
