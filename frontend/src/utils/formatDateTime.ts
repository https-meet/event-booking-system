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

/**
 * Breaks a UTC ISO-8601 timestamp into uppercase local weekday/day/month and short local time
 * for display inside Box Office ticket stubs.
 */
export function formatDateParts(isoString: string): FormattedDateParts {
  const date = new Date(isoString);
  return {
    weekday: new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(date).toUpperCase(),
    day: new Intl.DateTimeFormat('en-IN', { day: '2-digit' }).format(date),
    month: new Intl.DateTimeFormat('en-IN', { month: 'short' }).format(date).toUpperCase(),
    time: new Intl.DateTimeFormat('en-IN', { timeStyle: 'short' }).format(date),
  };
}
