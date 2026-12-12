import { BookingResponse, BookingsListResponse } from '../types/booking';
import { apiRequest } from './client';

export function bookTicketsApi(eventId: string, tickets: number): Promise<BookingResponse> {
  return apiRequest<BookingResponse>(`/api/events/${eventId}/book`, {
    method: 'POST',
    body: JSON.stringify({ tickets }),
  });
}

export function fetchMyBookingsApi(): Promise<BookingsListResponse> {
  return apiRequest<BookingsListResponse>('/api/bookings/me');
}

export function cancelBookingApi(bookingId: string): Promise<BookingResponse> {
  return apiRequest<BookingResponse>(`/api/bookings/${bookingId}/cancel`, {
    method: 'POST',
  });
}
