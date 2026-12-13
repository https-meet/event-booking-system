import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  message: string;
}

export function Toast({
  toast,
  toasts,
  onDismiss,
}: {
  toast: ToastMessage | null;
  toasts?: ToastMessage[];
  onDismiss: (id?: number) => void;
}) {
  const items = toasts ?? (toast ? [toast] : []);
  if (items.length === 0) return null;

  return (
    <div className="toast-stack pointer-events-none fixed inset-x-4 top-20 z-[60] flex flex-col gap-2 sm:inset-x-auto sm:right-4 sm:w-full sm:max-w-sm">
      {items.map((item) => {
        const isSuccess = item.type === 'success';
        return (
          <div
            key={item.id}
            role="status"
            aria-live="polite"
            className={`pointer-events-auto flex items-center gap-3 rounded-xs border border-line border-l-4 bg-surface px-4 py-3 text-sm font-medium text-ink shadow-[0_1px_0_rgba(22,24,29,0.06)] ${
              isSuccess ? 'border-l-success' : 'border-l-danger'
            }`}
          >
            {isSuccess ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
            )}
            <span className="flex-1">{item.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(item.id)}
              aria-label="Dismiss notification"
              className="rounded-xs p-1 text-ink-2 transition-colors duration-150 hover:bg-paper hover:text-ink"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
