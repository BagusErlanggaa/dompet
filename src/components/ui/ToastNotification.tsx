import React from 'react';
import { CheckCircle2, Info, X, XCircle } from 'lucide-react';
import { useDompet } from '../../context/DompetContext';

export const ToastNotification: React.FC = () => {
  const { toasts, dismissToast } = useDompet();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-4 right-4 z-[60] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.type === 'success'
            ? CheckCircle2
            : toast.type === 'error'
              ? XCircle
              : Info;
        const accentColor =
          toast.type === 'success'
            ? 'var(--success)'
            : toast.type === 'error'
              ? 'var(--danger)'
              : 'var(--accent-blue)';

        return (
          <div
            key={toast.id}
            className="pointer-events-auto glass-panel-strong rounded-2xl px-4 py-3 flex items-start gap-3 animate-sheet-in"
          >
            <Icon className="w-5 h-5 shrink-0 mt-0.5" style={{ color: accentColor }} strokeWidth={1.8} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[var(--text-primary)]">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5"
              aria-label="Tutup notifikasi"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
