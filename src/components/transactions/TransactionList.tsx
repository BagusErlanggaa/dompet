import React from 'react';
import type { Transaction } from '../../types/finance';
import { TransactionItem } from './TransactionItem';

interface TransactionListProps {
  transactions: Transaction[];
  onSelect?: (tx: Transaction) => void;
}

export const TransactionList: React.FC<TransactionListProps> = ({
  transactions,
  onSelect,
}) => {
  return (
    <div className="surface-card rounded-2xl divide-y divide-[var(--glass-border-subtle)] overflow-hidden">
      {transactions.map((tx) => (
        <TransactionItem key={tx.id} transaction={tx} onSelect={onSelect} />
      ))}
    </div>
  );
};
