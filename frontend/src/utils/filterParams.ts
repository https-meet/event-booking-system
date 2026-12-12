import { EventCategory, EventSearchParams } from '../types/event';

export interface EventFilterDraft {
  name: string;
  venue: string;
  category: '' | EventCategory;
  dateFrom: string;
  dateTo: string;
  minPriceRupees: string;
  maxPriceRupees: string;
}

export const EMPTY_EVENT_FILTER_DRAFT: EventFilterDraft = {
  name: '',
  venue: '',
  category: '',
  dateFrom: '',
  dateTo: '',
  minPriceRupees: '',
  maxPriceRupees: '',
};

/**
 * Converts UI filter inputs (local YYYY-MM-DD dates and INR rupees) into API query params.
 */
export function buildEventSearchParams(_draft: EventFilterDraft): EventSearchParams {
  return {};
}
