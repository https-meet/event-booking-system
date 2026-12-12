import { RefreshCw } from 'lucide-react';
import { Button } from './Button';

/**
 * Shared accessible error panel with a Retry button for failed async page loads.
 */
export function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-xs border border-line border-l-4 border-l-danger bg-surface p-6 text-left sm:p-8"
    >
      <p className="text-xs font-semibold tracking-wider text-danger uppercase">Request error</p>
      <p className="mt-1 text-sm font-medium text-ink">{message}</p>
      <Button variant="secondary" className="mt-4" onClick={onRetry}>
        <RefreshCw className="h-4 w-4" aria-hidden="true" />
        Retry
      </Button>
    </div>
  );
}
