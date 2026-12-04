import React from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { WALLET_TYPES } from '../../constants/wallets';
import { useDompet } from '../../context/DompetContext';
import type { Wallet } from '../../types/finance';
import { formatCurrency } from '../../utils/formatters';
import { CategoryIcon } from '../ui/CategoryIcon';

interface WalletCardProps {
  wallet: Wallet;
  balance: number;
  selected?: boolean;
  onSelect?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
}

export const WalletCard: React.FC<WalletCardProps> = ({
  wallet,
  balance,
  selected = false,
  onSelect,
  onEdit,
  onDelete,
}) => {
  const { db } = useDompet();
  const typeLabel = WALLET_TYPES.find((t) => t.value === wallet.type)?.label ?? 'Dompet';

  return (
    <div
      className={`surface-card rounded-2xl p-4 transition-colors relative ${
        selected ? 'ring-1 ring-[var(--accent-blue)] border-[var(--accent-blue)]' : ''
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <button
          type="button"
          onClick={onSelect}
          className="flex items-center gap-3 min-w-0 flex-1 text-left rounded-xl focus-visible:outline-none"
          aria-pressed={selected}
        >
          <span
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 bg-[var(--bg-tertiary)] text-[var(--text-primary)] border border-[var(--glass-border-subtle)]"
            aria-hidden="true"
          >
            <CategoryIcon name={wallet.icon} className="w-5 h-5" />
          </span>
          <span className="min-w-0 block">
            <span className="block text-sm font-semibold text-[var(--text-primary)] truncate">
              {wallet.name}
            </span>
            <span className="block text-[11px] text-[var(--text-secondary)] truncate">
              {typeLabel}
            </span>
          </span>
        </button>

        {(onEdit || onDelete) && (
          <div className="flex items-center gap-1 shrink-0">
            {onEdit && (
              <button
                type="button"
                onClick={onEdit}
                className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]"
                aria-label={`Edit ${wallet.name}`}
              >
                <Pencil className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                aria-label={`Hapus ${wallet.name}`}
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onSelect}
        className="mt-4 w-full text-left block"
      >
        <span className="block text-[11px] text-[var(--text-secondary)]">Saldo Saat Ini</span>
        <span className="block text-lg font-semibold tabular-nums text-[var(--text-primary)] mt-0.5">
          {formatCurrency(balance, {
            currency: db.profile.currency,
            numberFormat: db.profile.numberFormat,
            hide: db.profile.hideBalance,
          })}
        </span>
      </button>
    </div>
  );
};
