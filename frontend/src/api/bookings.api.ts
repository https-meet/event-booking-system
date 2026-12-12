import { BookingResponse } from '../types/booking';
import { apiRequest } from './client';

export function bookTicketsApi(eventId: string, tickets: number): Promise<BookingResponse> {
  return apiRequest<BookingResponse>(`/api/events/${eventId}/book`, {
    method: 'POST',
    body: JSON.stringify({ tickets }),
  });
}
