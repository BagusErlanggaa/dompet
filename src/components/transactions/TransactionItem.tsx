import React from 'react';
import { ArrowLeftRight, Paperclip } from 'lucide-react';
import { useDompet } from '../../context/DompetContext';
import type { Transaction } from '../../types/finance';
import { formatCurrency, formatDate } from '../../utils/formatters';
import { CategoryIcon } from '../ui/CategoryIcon';

interface TransactionItemProps {
  transaction: Transaction;
  onSelect?: (tx: Transaction) => void;
}

export const TransactionItem: React.FC<TransactionItemProps> = ({
  transaction,
  onSelect,
}) => {
  const { db } = useDompet();
  const category = db.categories.find((c) => c.id === transaction.categoryId);
  const wallet = db.wallets.find((w) => w.id === transaction.walletId);
  const destWallet = db.wallets.find((w) => w.id === transaction.destinationWalletId);

  const isTransfer = transaction.type === 'transfer';
  const isIncome = transaction.type === 'income';

  const title = isTransfer
    ? `Transfer ${wallet?.name ?? 'Dompet'} → ${destWallet?.name ?? 'Dompet'}`
    : transaction.note || category?.name || 'Transaksi';

  const subtitle = isTransfer
    ? `${formatDate(transaction.date, db.profile.dateFormat)}${transaction.note ? ` · ${transaction.note}` : ''}`
    : `${category?.name ?? 'Lainnya'} · ${wallet?.name ?? 'Dompet'} · ${formatDate(
        transaction.date,
        db.profile.dateFormat
      )}`;

  const amountColor = isTransfer
    ? 'var(--text-primary)'
    : isIncome
      ? 'var(--success)'
      : 'var(--text-primary)';

  const prefix = isTransfer ? '' : isIncome ? '+' : '-';

  return (
    <button
      type="button"
      onClick={() => onSelect?.(transaction)}
      className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[var(--bg-tertiary)] transition-colors first:rounded-t-2xl last:rounded-b-2xl"
    >
      <div className="flex items-center gap-3 min-w-0">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-[var(--bg-tertiary)] text-[var(--text-primary)] border border-[var(--glass-border-subtle)]"
        >
          {isTransfer ? (
            <ArrowLeftRight className="w-4 h-4" strokeWidth={1.75} />
          ) : (
            <CategoryIcon name={category?.icon ?? 'Wallet'} className="w-4 h-4" />
          )}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-medium text-[var(--text-primary)] truncate">{title}</p>
            {transaction.attachment && (
              <Paperclip className="w-3 h-3 text-[var(--text-muted)] shrink-0" />
            )}
          </div>
          <p className="text-xs text-[var(--text-secondary)] truncate mt-0.5">{subtitle}</p>
        </div>
      </div>

      <span
        className="text-sm font-semibold tabular-nums shrink-0"
        style={{ color: amountColor }}
      >
        {prefix}
        {formatCurrency(transaction.amount, {
          currency: db.profile.currency,
          numberFormat: db.profile.numberFormat,
          hide: db.profile.hideBalance,
        })}
      </span>
    </button>
  );
};
