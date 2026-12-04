import type {
  Budget,
  Category,
  SavingsContribution,
  Transaction,
  Wallet,
} from '../types/finance';

/**
 * Calculate single wallet balance:
 * initialBalance + income - expense + transferIn - transferOut - savingsDeposits + savingsWithdrawals
 */
export function calculateWalletBalance(
  wallet: Wallet,
  transactions: Transaction[],
  savingsContributions: SavingsContribution[] = []
): number {
  let balance = Math.round(wallet.initialBalance);

  for (const tx of transactions) {
    const amt = Math.round(tx.amount);
    if (tx.type === 'income' && tx.walletId === wallet.id) {
      balance += amt;
    } else if (tx.type === 'expense' && tx.walletId === wallet.id) {
      balance -= amt;
    } else if (tx.type === 'transfer') {
      if (tx.walletId === wallet.id) {
        balance -= amt;
      }
      if (tx.destinationWalletId === wallet.id) {
        balance += amt;
      }
    }
  }

  for (const contrib of savingsContributions) {
    if (contrib.walletId !== wallet.id) continue;
    const amt = Math.round(contrib.amount);
    if (contrib.type === 'deposit') {
      balance -= amt;
    } else if (contrib.type === 'withdraw') {
      balance += amt;
    }
  }

  return balance;
}

export function calculateTotalBalance(
  wallets: Wallet[],
  transactions: Transaction[],
  savingsContributions: SavingsContribution[] = []
): number {
  return wallets.reduce(
    (sum, w) => sum + calculateWalletBalance(w, transactions, savingsContributions),
    0
  );
}

/**
 * Total Income (only type === 'income', excludes transfers and savings)
 */
export function calculateTotalIncome(transactions: Transaction[]): number {
  return transactions
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + Math.round(tx.amount), 0);
}

/**
 * Total Expense (only type === 'expense', excludes transfers and savings)
 */
export function calculateTotalExpense(transactions: Transaction[]): number {
  return transactions
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + Math.round(tx.amount), 0);
}

export function calculateTotalTransfer(transactions: Transaction[]): number {
  return transactions
    .filter((tx) => tx.type === 'transfer')
    .reduce((sum, tx) => sum + Math.round(tx.amount), 0);
}

export function filterTransactionsByMonth(
  transactions: Transaction[],
  month: number,
  year: number
): Transaction[] {
  const prefix = `${year}-${String(month).padStart(2, '0')}`;
  return transactions.filter((tx) => tx.date.startsWith(prefix));
}

export function filterTransactionsByDateRange(
  transactions: Transaction[],
  startDate?: string,
  endDate?: string
): Transaction[] {
  return transactions.filter((tx) => {
    if (startDate && tx.date < startDate) return false;
    if (endDate && tx.date > endDate) return false;
    return true;
  });
}

export interface BudgetUsage {
  budget: Budget;
  category?: Category;
  spent: number;
  remaining: number;
  percentage: number;
  status: 'normal' | 'warning' | 'over';
}

export function calculateBudgetUsage(
  budget: Budget,
  transactions: Transaction[],
  categories: Category[]
): BudgetUsage {
  const monthlyExpenses = filterTransactionsByMonth(
    transactions,
    budget.month,
    budget.year
  ).filter((tx) => tx.type === 'expense' && tx.categoryId === budget.categoryId);

  const spent = monthlyExpenses.reduce((sum, tx) => sum + Math.round(tx.amount), 0);
  const limit = Math.round(budget.amount);
  const remaining = limit - spent;
  const percentage = limit > 0 ? Math.round((spent / limit) * 100) : 0;

  let status: BudgetUsage['status'] = 'normal';
  if (percentage >= 100) {
    status = 'over';
  } else if (percentage >= 80) {
    status = 'warning';
  }

  return {
    budget,
    category: categories.find((c) => c.id === budget.categoryId),
    spent,
    remaining,
    percentage,
    status,
  };
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  color: string;
  amount: number;
  percentage: number;
}

export function calculateExpenseByCategory(
  transactions: Transaction[],
  categories: Category[]
): CategoryBreakdownItem[] {
  const expenses = transactions.filter((tx) => tx.type === 'expense');
  const total = calculateTotalExpense(expenses);
  const map = new Map<string, number>();

  for (const tx of expenses) {
    const key = tx.categoryId ?? 'cat-exp-pribadi';
    map.set(key, (map.get(key) ?? 0) + Math.round(tx.amount));
  }

  const items: CategoryBreakdownItem[] = [];
  for (const [catId, amount] of map.entries()) {
    const cat = categories.find((c) => c.id === catId);
    items.push({
      categoryId: catId,
      name: cat?.name ?? 'Lainnya',
      color: cat?.color ?? '#8E8E93',
      amount,
      percentage: total > 0 ? Math.round((amount / total) * 100) : 0,
    });
  }

  return items.sort((a, b) => b.amount - a.amount);
}
