import { EventSearchParams, EventsListResponse } from '../types/event';
import { apiRequest } from './client';

export function fetchUpcomingEventsApi(): Promise<EventsListResponse> {
  return apiRequest<EventsListResponse>('/api/events');
}

export function searchEventsApi(params: EventSearchParams): Promise<EventsListResponse> {
  const query = new URLSearchParams();
  if (params.name) query.set('name', params.name);
  if (params.venue) query.set('venue', params.venue);
  if (params.category) query.set('category', params.category);
  if (params.dateFrom) query.set('dateFrom', params.dateFrom);
  if (params.dateTo) query.set('dateTo', params.dateTo);
  if (params.minPrice !== undefined) query.set('minPrice', String(params.minPrice));
  if (params.maxPrice !== undefined) query.set('maxPrice', String(params.maxPrice));

  const qs = query.toString();
  return apiRequest<EventsListResponse>(qs ? `/api/events/search?${qs}` : '/api/events');
}
