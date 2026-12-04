import React from 'react';
import { Minus, Pencil, Plus, Trash2 } from 'lucide-react';
import { useDompet } from '../../context/DompetContext';
import type { SavingsGoal } from '../../types/finance';
import { daysBetween, formatCurrency, formatDate, getTodayISO } from '../../utils/formatters';
import { CategoryIcon } from '../ui/CategoryIcon';

interface SavingsCardProps {
  goal: SavingsGoal;
  onContribute: (type: 'deposit' | 'withdraw') => void;
  onEdit: () => void;
  onDelete: () => void;
  onHistory: () => void;
}

export const SavingsCard: React.FC<SavingsCardProps> = ({
  goal,
  onContribute,
  onEdit,
  onDelete,
  onHistory,
}) => {
  const { db } = useDompet();
  const remaining = Math.max(0, goal.targetAmount - goal.currentAmount);
  const pct =
    goal.targetAmount > 0
      ? Math.min(100, Math.round((goal.currentAmount / goal.targetAmount) * 100))
      : 0;

  let monthlyEstimate: number | null = null;
  if (goal.targetDate && remaining > 0) {
    const daysLeft = Math.max(1, daysBetween(getTodayISO(), goal.targetDate));
    const monthsLeft = Math.max(1, Math.ceil(daysLeft / 30));
    monthlyEstimate = Math.ceil(remaining / monthsLeft);
  }

  return (
    <div className="surface-card rounded-2xl p-4 flex flex-col justify-between gap-3">
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: `${goal.color}1F`,
                color: goal.color,
              }}
            >
              <CategoryIcon name={goal.icon || 'PiggyBank'} className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-[var(--text-primary)] truncate">
                {goal.name}
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                {goal.targetDate
                  ? `Target ${formatDate(goal.targetDate, db.profile.dateFormat)}`
                  : 'Tanpa tenggat waktu'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onEdit}
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]"
              aria-label="Edit target"
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onDelete}
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)]"
              aria-label="Hapus target"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {goal.description && (
          <p className="text-xs text-[var(--text-secondary)] mt-2 line-clamp-2">
            {goal.description}
          </p>
        )}

        <div className="mt-3.5">
          <div className="flex items-baseline justify-between text-xs tabular-nums">
            <span className="font-semibold text-[var(--text-primary)]">
              {formatCurrency(goal.currentAmount, {
                currency: db.profile.currency,
                numberFormat: db.profile.numberFormat,
                hide: db.profile.hideBalance,
              })}
            </span>
            <span className="text-[var(--text-secondary)]">
              dari{' '}
              {formatCurrency(goal.targetAmount, {
                currency: db.profile.currency,
                numberFormat: db.profile.numberFormat,
                hide: db.profile.hideBalance,
              })}
            </span>
          </div>

          <div className="h-2 rounded-full bg-[var(--bg-tertiary)] mt-2 overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{ width: `${pct}%`, backgroundColor: goal.color }}
            />
          </div>

          <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)] mt-1.5 tabular-nums">
            <span>{pct}% tercapai</span>
            <span>
              Sisa{' '}
              {formatCurrency(remaining, {
                currency: db.profile.currency,
                numberFormat: db.profile.numberFormat,
                hide: db.profile.hideBalance,
              })}
            </span>
          </div>

          {monthlyEstimate !== null && (
            <p className="text-[11px] text-[var(--accent-blue)] mt-1.5 tabular-nums">
              Estimasi kebutuhan:{' '}
              {formatCurrency(monthlyEstimate, {
                currency: db.profile.currency,
                numberFormat: db.profile.numberFormat,
                hide: db.profile.hideBalance,
              })}
              /bulan
            </p>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 pt-2 border-t border-[var(--glass-border-subtle)]">
        <button
          type="button"
          onClick={onHistory}
          className="py-2 px-3 rounded-xl text-xs font-medium bg-[var(--bg-tertiary)] text-[var(--text-primary)] hover:opacity-85 ios-press"
        >
          Riwayat
        </button>
        <button
          type="button"
          onClick={() => onContribute('withdraw')}
          disabled={goal.currentAmount <= 0}
          className="py-2 px-2.5 rounded-xl text-xs font-medium bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] disabled:opacity-40 ios-press"
          title="Koreksi / tarik dana"
        >
          <Minus className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onContribute('deposit')}
          className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold bg-[var(--accent-blue)] text-[var(--accent-fg)] inline-flex items-center justify-center gap-1 hover:opacity-90 ios-press"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Tambah Dana</span>
        </button>
      </div>
    </div>
  );
};
