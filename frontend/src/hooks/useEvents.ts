import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import { fetchUpcomingEventsApi, searchEventsApi } from '../api/events.api';
import { EventItem, EventSearchParams } from '../types/event';

export interface UseEventsResult {
  events: EventItem[];
  loading: boolean;
  error: string | null;
  reload: () => void;
}

/**
 * Fetches upcoming events or filtered search results whenever params change.
 */
export function useEvents(params: EventSearchParams): UseEventsResult {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const paramsKey = JSON.stringify(params);

  const reload = useCallback(() => {
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const parsedParams = JSON.parse(paramsKey) as EventSearchParams;
    const hasFilters = Object.keys(parsedParams).length > 0;

    setLoading(true);
    setError(null);

    const request = hasFilters ? searchEventsApi(parsedParams) : fetchUpcomingEventsApi();

    request
      .then((res) => {
        if (active) {
          setEvents(res.events);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof ApiError ? err.message : 'Failed to load events.');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [paramsKey, reloadKey]);

  return { events, loading, error, reload };
}
