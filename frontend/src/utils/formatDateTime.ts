export interface FormattedDateParts {
  weekday: string;
  day: string;
  month: string;
  time: string;
}

/**
 * Formats a UTC ISO-8601 timestamp string into the user's local date and time.
 */
export function formatDateTime(isoString: string): string {
  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(isoString));
}

export function formatDateParts(_isoString: string): FormattedDateParts {
  return { weekday: '', day: '', month: '', time: '' };
}
