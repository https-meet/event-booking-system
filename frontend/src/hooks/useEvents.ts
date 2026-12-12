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
  const [reloadKey, setReloadKey] = useState(0);
  const paramsKey = JSON.stringify(params);
  const requestKey = `${paramsKey}::${reloadKey}`;

  const [state, setState] = useState<{
    loadedKey: string | null;
    events: EventItem[];
    error: string | null;
  }>({
    loadedKey: null,
    events: [],
    error: null,
  });

  const reload = useCallback(() => {
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;
    const parsedParams = JSON.parse(paramsKey) as EventSearchParams;
    const hasFilters = Object.keys(parsedParams).length > 0;
    const request = hasFilters ? searchEventsApi(parsedParams) : fetchUpcomingEventsApi();

    request
      .then((res) => {
        if (active) {
          setState({ loadedKey: requestKey, events: res.events, error: null });
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setState({
            loadedKey: requestKey,
            events: [],
            error: err instanceof ApiError ? err.message : 'Failed to load events.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [paramsKey, requestKey]);

  const loading = state.loadedKey !== requestKey;
  const error = loading ? null : state.error;

  return { events: state.events, loading, error, reload };
}
