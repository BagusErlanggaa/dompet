import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { ModalSheet } from './ModalSheet';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Lanjutkan',
  cancelLabel = 'Batal',
  variant = 'danger',
}) => {
  return (
    <ModalSheet open={open} onClose={onClose} maxWidthClass="max-w-sm">
      <div className="flex flex-col items-center text-center py-2">
        <div
          className="w-11 h-11 rounded-2xl flex items-center justify-center mb-3"
          style={{
            backgroundColor: variant === 'danger' ? 'var(--danger-soft)' : 'var(--accent-blue-soft)',
            color: variant === 'danger' ? 'var(--danger)' : 'var(--accent-blue)',
          }}
        >
          <AlertTriangle className="w-5 h-5" strokeWidth={1.75} />
        </div>
        <h3 className="text-base font-semibold text-[var(--text-primary)]">{title}</h3>
        <p className="text-sm text-[var(--text-secondary)] mt-1.5 leading-relaxed">{description}</p>

        <div className="flex items-center gap-2.5 w-full mt-5">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 py-2.5 px-4 rounded-xl text-sm font-medium bg-[var(--bg-tertiary)] text-[var(--text-primary)] hover:opacity-85 ios-press"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="flex-1 py-2.5 px-4 rounded-xl text-sm font-semibold bg-[var(--accent-blue)] text-[var(--accent-fg)] ios-press"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </ModalSheet>
  );
};
