import React from 'react';
import { Calendar, CheckCircle2, CreditCard, Pencil, Trash2 } from 'lucide-react';
import { useDompet } from '../../context/DompetContext';
import type { Debt } from '../../types/finance';
import { formatCurrency, formatDate } from '../../utils/formatters';

interface DebtCardProps {
  debt: Debt;
  onPay: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onViewHistory: () => void;
}

export const DebtCard: React.FC<DebtCardProps> = ({
  debt,
  onPay,
  onEdit,
  onDelete,
  onViewHistory,
}) => {
  const { db } = useDompet();
  const isDebt = debt.type === 'debt';
  const paidAmount = debt.initialAmount - debt.remainingAmount;
  const pct = debt.initialAmount > 0 ? Math.round((paidAmount / debt.initialAmount) * 100) : 0;

  return (
    <div className="surface-card rounded-2xl p-4 flex flex-col justify-between gap-3">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-2">
              <span
                className="text-[11px] font-medium px-2 py-0.5 rounded-full"
                style={{
                  backgroundColor: isDebt ? 'var(--danger-soft)' : 'var(--success-soft)',
                  color: isDebt ? 'var(--danger)' : 'var(--success)',
                }}
              >
                {isDebt ? 'Utang' : 'Piutang'}
              </span>
              <span
                className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--bg-tertiary)] text-[var(--text-secondary)]"
              >
                {debt.status === 'paid'
                  ? 'Lunas'
                  : debt.status === 'partial'
                    ? 'Sebagian'
                    : 'Belum Dibayar'}
              </span>
            </div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mt-2">
              {debt.personName}
            </h3>
            {debt.description && (
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">{debt.description}</p>
            )}
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onEdit}
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]"
              aria-label="Edit"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)]"
              aria-label="Hapus"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="mt-3">
          <div className="flex items-baseline justify-between text-xs">
            <span className="text-[var(--text-secondary)]">Sisa</span>
            <span className="text-base font-semibold tabular-nums text-[var(--text-primary)]">
              {formatCurrency(debt.remainingAmount, {
                currency: db.profile.currency,
                numberFormat: db.profile.numberFormat,
                hide: db.profile.hideBalance,
              })}
            </span>
          </div>
          <div className="h-1.5 rounded-full bg-[var(--bg-tertiary)] mt-2 overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${pct}%`,
                backgroundColor: debt.status === 'paid' ? 'var(--success)' : 'var(--accent-blue)',
              }}
            />
          </div>
          <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] mt-1.5 tabular-nums">
            <span>
              Awal:{' '}
              {formatCurrency(debt.initialAmount, {
                currency: db.profile.currency,
                numberFormat: db.profile.numberFormat,
                hide: db.profile.hideBalance,
              })}
            </span>
            {debt.dueDate && (
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                Jatuh tempo {formatDate(debt.dueDate, db.profile.dateFormat)}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 pt-2 border-t border-[var(--glass-border-subtle)]">
        <button
          type="button"
          onClick={onViewHistory}
          className="flex-1 py-2 px-3 rounded-xl text-xs font-medium bg-[var(--bg-tertiary)] text-[var(--text-primary)] hover:opacity-85 ios-press"
        >
          Riwayat
        </button>
        {debt.status !== 'paid' ? (
          <button
            type="button"
            onClick={onPay}
            className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold bg-[var(--accent-blue)] text-[var(--accent-fg)] inline-flex items-center justify-center gap-1.5 hover:opacity-90 ios-press"
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>{isDebt ? 'Bayar' : 'Terima'}</span>
          </button>
        ) : (
          <div className="flex-1 py-2 px-3 rounded-xl text-xs font-medium text-[var(--success)] bg-[var(--success-soft)] inline-flex items-center justify-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Lunas</span>
          </div>
        )}
      </div>
    </div>
  );
};
