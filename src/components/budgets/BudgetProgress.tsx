import React from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { useDompet } from '../../context/DompetContext';
import type { BudgetUsage } from '../../services/financeCalculations';
import { formatCurrency } from '../../utils/formatters';
import { CategoryIcon } from '../ui/CategoryIcon';

interface BudgetProgressProps {
  usage: BudgetUsage;
  onEdit?: () => void;
  onDelete?: () => void;
}

export const BudgetProgress: React.FC<BudgetProgressProps> = ({
  usage,
  onEdit,
  onDelete,
}) => {
  const { db } = useDompet();
  const { budget, category, spent, remaining, percentage, status } = usage;

  const statusColor =
    status === 'over'
      ? 'var(--danger)'
      : status === 'warning'
        ? 'var(--warning)'
        : 'var(--success)';

  const statusLabel =
    status === 'over'
      ? 'Melebihi Batas'
      : status === 'warning'
        ? 'Mendekati Batas'
        : 'Terkendali';

  return (
    <div className="surface-card rounded-2xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-[var(--bg-tertiary)] text-[var(--text-primary)] border border-[var(--glass-border-subtle)]"
          >
            <CategoryIcon name={category?.icon ?? 'PieChart'} className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] truncate">
              {category?.name ?? 'Kategori'}
            </h3>
            <span
              className="inline-block text-[11px] font-medium mt-0.5"
              style={{ color: statusColor }}
            >
              {statusLabel} · {percentage}%
            </span>
          </div>
        </div>

        {(onEdit || onDelete) && (
          <div className="flex items-center gap-1">
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]"
                aria-label="Edit anggaran"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                aria-label="Hapus anggaran"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Progress Bar */}
      <div className="mt-3.5 h-2 rounded-full bg-[var(--bg-tertiary)] overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${Math.min(100, percentage)}%`,
            backgroundColor: statusColor,
          }}
        />
      </div>

      <div className="flex items-center justify-between text-xs mt-2.5 tabular-nums">
        <span className="text-[var(--text-secondary)]">
          Terpakai{' '}
          <strong className="text-[var(--text-primary)] font-medium">
            {formatCurrency(spent, {
              currency: db.profile.currency,
              numberFormat: db.profile.numberFormat,
              hide: db.profile.hideBalance,
            })}
          </strong>{' '}
          dari{' '}
          {formatCurrency(budget.amount, {
            currency: db.profile.currency,
            numberFormat: db.profile.numberFormat,
            hide: db.profile.hideBalance,
          })}
        </span>
        <span
          className="font-medium"
          style={{ color: remaining < 0 ? 'var(--danger)' : 'var(--text-secondary)' }}
        >
          {remaining < 0 ? 'Lewat ' : 'Sisa '}
          {formatCurrency(Math.abs(remaining), {
            currency: db.profile.currency,
            numberFormat: db.profile.numberFormat,
            hide: db.profile.hideBalance,
          })}
        </span>
      </div>
    </div>
  );
};
