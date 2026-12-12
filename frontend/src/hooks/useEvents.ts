import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import { fetchUpcomingEventsApi, searchEventsApi } from '../api/events.api';
import { ApiErrorDetail } from '../types/api';
import { EventItem, EventSearchParams } from '../types/event';

export interface FilterValidationError {
  message: string;
  details: ApiErrorDetail[];
}

export interface UseEventsResult {
  events: EventItem[];
  loading: boolean;
  error: string | null;
  filterError: FilterValidationError | null;
  reload: () => void;
  clearFilterError: () => void;
}

/**
 * Fetches upcoming events or filtered search results whenever valid params change.
 * Keeps the last successful event list intact on 400 filter validation errors or
 * when paused due to invalid client-side filter inputs.
 */
export function useEvents(params: EventSearchParams, enabled: boolean = true): UseEventsResult {
  const [reloadKey, setReloadKey] = useState(0);
  const paramsKey = JSON.stringify(params);
  const requestKey = `${paramsKey}::${reloadKey}`;

  const [state, setState] = useState<{
    loadedKey: string | null;
    events: EventItem[];
    error: string | null;
    filterError: FilterValidationError | null;
  }>({
    loadedKey: null,
    events: [],
    error: null,
    filterError: null,
  });

  const reload = useCallback(() => {
    setReloadKey((prev) => prev + 1);
  }, []);

  const clearFilterError = useCallback(() => {
    setState((prev) => (prev.filterError ? { ...prev, filterError: null } : prev));
  }, []);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let active = true;
    const parsedParams = JSON.parse(paramsKey) as EventSearchParams;
    const hasFilters = Object.keys(parsedParams).length > 0;
    const request = hasFilters ? searchEventsApi(parsedParams) : fetchUpcomingEventsApi();

    request
      .then((res) => {
        if (active) {
          setState({
            loadedKey: requestKey,
            events: res.events,
            error: null,
            filterError: null,
          });
        }
      })
      .catch((err: unknown) => {
        if (!active) return;

        if (err instanceof ApiError && err.status === 400 && err.code === 'VALIDATION_ERROR') {
          setState((prev) => ({
            loadedKey: requestKey,
            events: prev.events,
            error: null,
            filterError: {
              message: 'Please check your filters.',
              details: err.details ?? [],
            },
          }));
          return;
        }

        setState({
          loadedKey: requestKey,
          events: [],
          error: err instanceof ApiError ? err.message : 'Failed to load events.',
          filterError: null,
        });
      });

    return () => {
      active = false;
    };
  }, [enabled, paramsKey, requestKey]);

  const loading = enabled && state.loadedKey !== requestKey;
  const error = loading ? null : state.error;

  return {
    events: state.events,
    loading,
    error,
    filterError: state.filterError,
    reload,
    clearFilterError,
  };
}
