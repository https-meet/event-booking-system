import { useCallback, useEffect, useState } from 'react';
import { fetchMyBookingsApi } from '../api/bookings.api';
import { ApiError } from '../api/client';
import { BookingWithEvent } from '../types/booking';

export interface UseMyBookingsResult {
  bookings: BookingWithEvent[];
  loading: boolean;
  error: string | null;
  reload: () => void;
}

/**
 * Loads the current user's bookings and tracks reload cycles without setting
 * state synchronously inside useEffect.
 */
export function useMyBookings(): UseMyBookingsResult {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState<{
    loadedKey: number | null;
    bookings: BookingWithEvent[];
    error: string | null;
  }>({
    loadedKey: null,
    bookings: [],
    error: null,
  });

  const reload = useCallback(() => {
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let active = true;

    fetchMyBookingsApi()
      .then((res) => {
        if (active) {
          setState({ loadedKey: reloadKey, bookings: res.bookings, error: null });
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setState({
            loadedKey: reloadKey,
            bookings: [],
            error: err instanceof ApiError ? err.message : 'Failed to load bookings.',
          });
        }
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const loading = state.loadedKey !== reloadKey;
  const error = loading ? null : state.error;

  return { bookings: state.bookings, loading, error, reload };
}
