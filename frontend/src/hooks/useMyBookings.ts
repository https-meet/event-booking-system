import { BookingWithEvent } from '../types/booking';

export interface UseMyBookingsResult {
  bookings: BookingWithEvent[];
  loading: boolean;
  error: string | null;
  reload: () => void;
}

export function useMyBookings(): UseMyBookingsResult {
  return {
    bookings: [],
    loading: false,
    error: null,
    reload: () => undefined,
  };
}
