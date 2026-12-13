import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  message: string;
}

export function Toast({ toast, onDismiss }: { toast: ToastMessage | null; onDismiss: () => void }) {
  if (!toast) return null;

  const isSuccess = toast.type === 'success';
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-x-4 bottom-4 z-50 flex items-center gap-3 rounded-xs border border-line border-l-4 bg-surface px-4 py-3 text-sm font-medium text-ink shadow-[0_1px_0_rgba(22,24,29,0.06)] sm:inset-x-auto sm:bottom-5 sm:left-5 sm:max-w-sm ${
        isSuccess ? 'border-l-success' : 'border-l-danger'
      }`}
    >
      {isSuccess ? (
        <CheckCircle2 className="h-4 w-4 shrink-0 text-success" aria-hidden="true" />
      ) : (
        <AlertCircle className="h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
      )}
      <span className="flex-1">{toast.message}</span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="rounded-xs p-1 text-ink-2 transition-colors duration-150 hover:bg-paper hover:text-ink"
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
