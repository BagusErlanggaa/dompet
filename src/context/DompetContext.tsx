import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { storageRepository } from '../repositories/storageRepository';
import {
  calculateTotalBalance,
  calculateWalletBalance,
} from '../services/financeCalculations';
import type {
  Bill,
  BillFrequency,
  BillPayment,
  Budget,
  Debt,
  DebtPayment,
  DompetDatabase,
  SavingsContribution,
  SavingsGoal,
  ThemeMode,
  Transaction,
  UserProfile,
  Wallet,
} from '../types/finance';
import { addDaysISO, addMonthsISO, getTodayISO } from '../utils/formatters';
import { generateId } from '../utils/id';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export interface TransactionSheetConfig {
  open: boolean;
  editingTransaction?: Transaction | null;
  defaultType?: 'income' | 'expense' | 'transfer';
  defaultWalletId?: string;
}

interface DompetContextValue {
  db: DompetDatabase;
  resolvedTheme: 'dark' | 'light';
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  notify: (toast: Omit<ToastMessage, 'id'>) => void;

  // Transaction Sheet modal control
  transactionSheet: TransactionSheetConfig;
  openTransactionSheet: (config?: Partial<Omit<TransactionSheetConfig, 'open'>>) => void;
  closeTransactionSheet: () => void;

  // Derived helpers
  getWalletBalance: (walletId: string) => number;
  totalBalance: number;

  // Profile & Preferences
  updateProfile: (updates: Partial<UserProfile>) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleHideBalance: () => void;

  // Wallets
  addWallet: (data: Omit<Wallet, 'id' | 'createdAt'>) => Wallet;
  updateWallet: (id: string, updates: Partial<Omit<Wallet, 'id' | 'createdAt'>>) => void;
  deleteWallet: (id: string) => void;

  // Transactions
  addTransaction: (
    data: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>
  ) => Transaction;
  updateTransaction: (
    id: string,
    updates: Partial<Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>>
  ) => void;
  deleteTransaction: (id: string) => void;

  // Budgets
  addBudget: (data: Omit<Budget, 'id' | 'createdAt'>) => Budget;
  updateBudget: (id: string, updates: Partial<Omit<Budget, 'id' | 'createdAt'>>) => void;
  deleteBudget: (id: string) => void;

  // Debts & Receivables
  addDebt: (data: Omit<Debt, 'id' | 'remainingAmount' | 'status' | 'createdAt'>) => Debt;
  updateDebt: (id: string, updates: Partial<Omit<Debt, 'id' | 'createdAt'>>) => void;
  deleteDebt: (id: string) => void;
  recordDebtPayment: (params: {
    debtId: string;
    walletId: string;
    amount: number;
    date: string;
    note?: string;
  }) => void;

  // Bills
  addBill: (data: Omit<Bill, 'id' | 'status' | 'createdAt'>) => Bill;
  updateBill: (id: string, updates: Partial<Omit<Bill, 'id' | 'createdAt'>>) => void;
  deleteBill: (id: string) => void;
  payBill: (billId: string, walletId?: string, date?: string) => void;

  // Savings Goals
  addSavingsGoal: (data: Omit<SavingsGoal, 'id' | 'currentAmount' | 'createdAt'>) => SavingsGoal;
  updateSavingsGoal: (id: string, updates: Partial<Omit<SavingsGoal, 'id' | 'createdAt'>>) => void;
  deleteSavingsGoal: (id: string) => void;
  recordSavingsContribution: (params: {
    goalId: string;
    walletId: string;
    type: 'deposit' | 'withdraw';
    amount: number;
    date: string;
    note?: string;
  }) => void;

  // Data management
  exportJson: () => string;
  importJson: (jsonString: string) => void;
  importDatabase: (nextDb: DompetDatabase) => void;
  resetAllData: () => void;
  loadDemoData: () => void;
  clearDemoData: () => void;
  storageUsageBytes: number;
}

const DompetContext = createContext<DompetContextValue | null>(null);

function advanceBillDueDate(currentDueDate: string, frequency: BillFrequency): string {
  if (frequency === 'weekly') return addDaysISO(currentDueDate, 7);
  if (frequency === 'monthly') return addMonthsISO(currentDueDate, 1);
  if (frequency === 'yearly') return addMonthsISO(currentDueDate, 12);
  return currentDueDate;
}

export const DompetProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [initialLoad] = useState(() => storageRepository.load());
  const [db, setDb] = useState<DompetDatabase>(initialLoad.db);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });
  const [transactionSheet, setTransactionSheet] = useState<TransactionSheetConfig>({
    open: false,
    editingTransaction: null,
    defaultType: 'expense',
  });

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = generateId('toast');
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 3600);
    },
    [dismissToast]
  );

  // Notify once if storage was corrupted
  useEffect(() => {
    if (initialLoad.corrupted) {
      notify({
        type: 'error',
        title: 'Data lokal sebelumnya rusak',
        description: 'DOMPET memulai dengan state kosong yang aman.',
      });
    }
  }, [initialLoad.corrupted, notify]);

  // Listen to system theme changes
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = (e: MediaQueryListEvent) => setSystemPrefersDark(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const resolvedTheme: 'dark' | 'light' =
    db.profile.theme === 'system'
      ? systemPrefersDark
        ? 'dark'
        : 'light'
      : db.profile.theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', resolvedTheme === 'dark' ? '#101114' : '#F5F5F7');
    }
  }, [resolvedTheme]);

  // Persist to localStorage on every db change
  const updateDb = useCallback((updater: (prev: DompetDatabase) => DompetDatabase) => {
    setDb((prev) => {
      const next = updater(prev);
      storageRepository.save(next);
      return next;
    });
  }, []);

  const openTransactionSheet = useCallback(
    (config?: Partial<Omit<TransactionSheetConfig, 'open'>>) => {
      setTransactionSheet({
        open: true,
        editingTransaction: config?.editingTransaction ?? null,
        defaultType: config?.defaultType ?? 'expense',
        defaultWalletId: config?.defaultWalletId,
      });
    },
    []
  );

  const closeTransactionSheet = useCallback(() => {
    setTransactionSheet((prev) => ({
      ...prev,
      open: false,
      editingTransaction: null,
    }));
  }, []);

  const getWalletBalance = useCallback(
    (walletId: string) => {
      const wallet = db.wallets.find((w) => w.id === walletId);
      if (!wallet) return 0;
      return calculateWalletBalance(wallet, db.transactions, db.savingsContributions);
    },
    [db.wallets, db.transactions, db.savingsContributions]
  );

  const totalBalance = useMemo(
    () => calculateTotalBalance(db.wallets, db.transactions, db.savingsContributions),
    [db.wallets, db.transactions, db.savingsContributions]
  );

  const updateProfile = useCallback(
    (updates: Partial<UserProfile>) => {
      updateDb((prev) => ({
        ...prev,
        profile: { ...prev.profile, ...updates },
      }));
    },
    [updateDb]
  );

  const setTheme = useCallback(
    (theme: ThemeMode) => {
      updateProfile({ theme });
    },
    [updateProfile]
  );

  const toggleHideBalance = useCallback(() => {
    updateDb((prev) => ({
      ...prev,
      profile: { ...prev.profile, hideBalance: !prev.profile.hideBalance },
    }));
  }, [updateDb]);

  // Wallets CRUD
  const addWallet = useCallback(
    (data: Omit<Wallet, 'id' | 'createdAt'>): Wallet => {
      const newWallet: Wallet = {
        ...data,
        initialBalance: Math.round(data.initialBalance),
        id: generateId('wal'),
        createdAt: new Date().toISOString(),
      };
      updateDb((prev) => ({
        ...prev,
        wallets: [...prev.wallets, newWallet],
      }));
      return newWallet;
    },
    [updateDb]
  );

  const updateWallet = useCallback(
    (id: string, updates: Partial<Omit<Wallet, 'id' | 'createdAt'>>) => {
      updateDb((prev) => ({
        ...prev,
        wallets: prev.wallets.map((w) =>
          w.id === id
            ? {
                ...w,
                ...updates,
                initialBalance:
                  updates.initialBalance !== undefined
                    ? Math.round(updates.initialBalance)
                    : w.initialBalance,
              }
            : w
        ),
      }));
    },
    [updateDb]
  );

  const deleteWallet = useCallback(
    (id: string) => {
      updateDb((prev) => ({
        ...prev,
        wallets: prev.wallets.filter((w) => w.id !== id),
        transactions: prev.transactions.filter(
          (tx) => tx.walletId !== id && tx.destinationWalletId !== id
        ),
        bills: prev.bills.map((b) => (b.walletId === id ? { ...b, walletId: '' } : b)),
      }));
    },
    [updateDb]
  );

  // Transactions CRUD
  const addTransaction = useCallback(
    (data: Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>): Transaction => {
      const now = new Date().toISOString();
      const tx: Transaction = {
        ...data,
        amount: Math.round(data.amount),
        id: generateId('tx'),
        sourceType: data.sourceType ?? 'manual',
        createdAt: now,
        updatedAt: now,
      };
      updateDb((prev) => ({
        ...prev,
        transactions: [tx, ...prev.transactions],
      }));
      return tx;
    },
    [updateDb]
  );

  const updateTransaction = useCallback(
    (id: string, updates: Partial<Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>>) => {
      const now = new Date().toISOString();
      updateDb((prev) => ({
        ...prev,
        transactions: prev.transactions.map((tx) =>
          tx.id === id
            ? {
                ...tx,
                ...updates,
                amount: updates.amount !== undefined ? Math.round(updates.amount) : tx.amount,
                updatedAt: now,
              }
            : tx
        ),
      }));
    },
    [updateDb]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      updateDb((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((tx) => tx.id !== id),
      }));
    },
    [updateDb]
  );

  // Budgets CRUD
  const addBudget = useCallback(
    (data: Omit<Budget, 'id' | 'createdAt'>): Budget => {
      const budget: Budget = {
        ...data,
        amount: Math.round(data.amount),
        id: generateId('bdg'),
        createdAt: new Date().toISOString(),
      };
      updateDb((prev) => ({
        ...prev,
        budgets: [...prev.budgets, budget],
      }));
      return budget;
    },
    [updateDb]
  );

  const updateBudget = useCallback(
    (id: string, updates: Partial<Omit<Budget, 'id' | 'createdAt'>>) => {
      updateDb((prev) => ({
        ...prev,
        budgets: prev.budgets.map((b) =>
          b.id === id
            ? {
                ...b,
                ...updates,
                amount: updates.amount !== undefined ? Math.round(updates.amount) : b.amount,
              }
            : b
        ),
      }));
    },
    [updateDb]
  );

  const deleteBudget = useCallback(
    (id: string) => {
      updateDb((prev) => ({
        ...prev,
        budgets: prev.budgets.filter((b) => b.id !== id),
      }));
    },
    [updateDb]
  );

  // Debts & Receivables
  const addDebt = useCallback(
    (data: Omit<Debt, 'id' | 'remainingAmount' | 'status' | 'createdAt'>): Debt => {
      const amount = Math.round(data.initialAmount);
      const debt: Debt = {
        ...data,
        initialAmount: amount,
        remainingAmount: amount,
        status: 'unpaid',
        id: generateId('debt'),
        createdAt: new Date().toISOString(),
      };
      updateDb((prev) => ({
        ...prev,
        debts: [debt, ...prev.debts],
      }));
      return debt;
    },
    [updateDb]
  );

  const updateDebt = useCallback(
    (id: string, updates: Partial<Omit<Debt, 'id' | 'createdAt'>>) => {
      updateDb((prev) => ({
        ...prev,
        debts: prev.debts.map((d) => (d.id === id ? { ...d, ...updates } : d)),
      }));
    },
    [updateDb]
  );

  const deleteDebt = useCallback(
    (id: string) => {
      updateDb((prev) => ({
        ...prev,
        debts: prev.debts.filter((d) => d.id !== id),
        debtPayments: prev.debtPayments.filter((p) => p.debtId !== id),
      }));
    },
    [updateDb]
  );

  const recordDebtPayment = useCallback(
    (params: { debtId: string; walletId: string; amount: number; date: string; note?: string }) => {
      const payAmount = Math.round(params.amount);
      if (payAmount <= 0) return;

      updateDb((prev) => {
        const debt = prev.debts.find((d) => d.id === params.debtId);
        if (!debt || debt.status === 'paid') return prev;

        const appliedAmount = Math.min(payAmount, debt.remainingAmount);
        const newRemaining = Math.max(0, debt.remainingAmount - appliedAmount);
        const newStatus: Debt['status'] =
          newRemaining === 0 ? 'paid' : newRemaining < debt.initialAmount ? 'partial' : 'unpaid';

        const now = new Date().toISOString();
        const paymentId = generateId('dpay');
        const txId = generateId('tx');

        const tx: Transaction = {
          id: txId,
          type: debt.type === 'debt' ? 'expense' : 'income',
          amount: appliedAmount,
          categoryId: debt.type === 'debt' ? 'cat-exp-debt' : 'cat-inc-receivable',
          walletId: params.walletId,
          date: params.date,
          note:
            params.note ||
            `${debt.type === 'debt' ? 'Pembayaran utang ke' : 'Penerimaan piutang dari'} ${debt.personName}`,
          sourceType: 'debt_payment',
          sourceId: paymentId,
          createdAt: now,
          updatedAt: now,
        };

        const payment: DebtPayment = {
          id: paymentId,
          debtId: debt.id,
          walletId: params.walletId,
          transactionId: txId,
          amount: appliedAmount,
          date: params.date,
          note: params.note,
          createdAt: now,
        };

        return {
          ...prev,
          debts: prev.debts.map((d) =>
            d.id === debt.id ? { ...d, remainingAmount: newRemaining, status: newStatus } : d
          ),
          debtPayments: [payment, ...prev.debtPayments],
          transactions: [tx, ...prev.transactions],
        };
      });
    },
    [updateDb]
  );

  // Bills
  const addBill = useCallback(
    (data: Omit<Bill, 'id' | 'status' | 'createdAt'>): Bill => {
      const bill: Bill = {
        ...data,
        amount: Math.round(data.amount),
        status: 'unpaid',
        id: generateId('bill'),
        createdAt: new Date().toISOString(),
      };
      updateDb((prev) => ({
        ...prev,
        bills: [bill, ...prev.bills],
      }));
      return bill;
    },
    [updateDb]
  );

  const updateBill = useCallback(
    (id: string, updates: Partial<Omit<Bill, 'id' | 'createdAt'>>) => {
      updateDb((prev) => ({
        ...prev,
        bills: prev.bills.map((b) =>
          b.id === id
            ? {
                ...b,
                ...updates,
                amount: updates.amount !== undefined ? Math.round(updates.amount) : b.amount,
              }
            : b
        ),
      }));
    },
    [updateDb]
  );

  const deleteBill = useCallback(
    (id: string) => {
      updateDb((prev) => ({
        ...prev,
        bills: prev.bills.filter((b) => b.id !== id),
        billPayments: prev.billPayments.filter((p) => p.billId !== id),
      }));
    },
    [updateDb]
  );

  const payBill = useCallback(
    (billId: string, walletId?: string, date?: string) => {
      const paidDate = date || getTodayISO();
      updateDb((prev) => {
        const bill = prev.bills.find((b) => b.id === billId);
        if (!bill) return prev;
        // Guard against duplicate clicks on already-paid one-time bills
        if (bill.status === 'paid' && bill.frequency === 'once') return prev;
        // Guard against double payment on the exact same day/cycle
        const alreadyPaidToday = prev.billPayments.some(
          (p) => p.billId === bill.id && p.paidAt === paidDate && p.amount === bill.amount
        );
        if (alreadyPaidToday && bill.status === 'paid') return prev;

        const targetWalletId = walletId || bill.walletId;
        if (!targetWalletId) return prev;

        const now = new Date().toISOString();
        const paymentId = generateId('bpay');
        const txId = generateId('tx');

        const tx: Transaction = {
          id: txId,
          type: 'expense',
          amount: Math.round(bill.amount),
          categoryId: bill.categoryId || 'cat-exp-bills',
          walletId: targetWalletId,
          date: paidDate,
          note: `Pembayaran tagihan: ${bill.name}`,
          sourceType: 'bill_payment',
          sourceId: paymentId,
          createdAt: now,
          updatedAt: now,
        };

        const payment: BillPayment = {
          id: paymentId,
          billId: bill.id,
          walletId: targetWalletId,
          transactionId: txId,
          amount: Math.round(bill.amount),
          paidAt: paidDate,
          createdAt: now,
        };

        const isRecurring = bill.frequency !== 'once';
        const updatedBill: Bill = isRecurring
          ? {
              ...bill,
              dueDate: advanceBillDueDate(bill.dueDate, bill.frequency),
              status: 'unpaid',
            }
          : {
              ...bill,
              status: 'paid',
            };

        return {
          ...prev,
          bills: prev.bills.map((b) => (b.id === bill.id ? updatedBill : b)),
          billPayments: [payment, ...prev.billPayments],
          transactions: [tx, ...prev.transactions],
        };
      });
    },
    [updateDb]
  );

  // Savings Goals
  const addSavingsGoal = useCallback(
    (data: Omit<SavingsGoal, 'id' | 'currentAmount' | 'createdAt'>): SavingsGoal => {
      const goal: SavingsGoal = {
        ...data,
        targetAmount: Math.round(data.targetAmount),
        currentAmount: 0,
        id: generateId('sav'),
        createdAt: new Date().toISOString(),
      };
      updateDb((prev) => ({
        ...prev,
        savingsGoals: [goal, ...prev.savingsGoals],
      }));
      return goal;
    },
    [updateDb]
  );

  const updateSavingsGoal = useCallback(
    (id: string, updates: Partial<Omit<SavingsGoal, 'id' | 'createdAt'>>) => {
      updateDb((prev) => ({
        ...prev,
        savingsGoals: prev.savingsGoals.map((g) =>
          g.id === id
            ? {
                ...g,
                ...updates,
                targetAmount:
                  updates.targetAmount !== undefined
                    ? Math.round(updates.targetAmount)
                    : g.targetAmount,
              }
            : g
        ),
      }));
    },
    [updateDb]
  );

  const deleteSavingsGoal = useCallback(
    (id: string) => {
      updateDb((prev) => ({
        ...prev,
        savingsGoals: prev.savingsGoals.filter((g) => g.id !== id),
        savingsContributions: prev.savingsContributions.filter((c) => c.goalId !== id),
      }));
    },
    [updateDb]
  );

  const recordSavingsContribution = useCallback(
    (params: {
      goalId: string;
      walletId: string;
      type: 'deposit' | 'withdraw';
      amount: number;
      date: string;
      note?: string;
    }) => {
      const amt = Math.round(params.amount);
      if (amt <= 0) return;

      updateDb((prev) => {
        const goal = prev.savingsGoals.find((g) => g.id === params.goalId);
        if (!goal) return prev;

        const applied = params.type === 'withdraw' ? Math.min(amt, goal.currentAmount) : amt;
        if (applied <= 0) return prev;

        const nextAmount =
          params.type === 'deposit' ? goal.currentAmount + applied : goal.currentAmount - applied;

        const contrib: SavingsContribution = {
          id: generateId('scontrib'),
          goalId: goal.id,
          walletId: params.walletId,
          type: params.type,
          amount: applied,
          date: params.date,
          note: params.note,
          createdAt: new Date().toISOString(),
        };

        return {
          ...prev,
          savingsGoals: prev.savingsGoals.map((g) =>
            g.id === goal.id ? { ...g, currentAmount: nextAmount } : g
          ),
          savingsContributions: [contrib, ...prev.savingsContributions],
        };
      });
    },
    [updateDb]
  );

  // Data Management
  const exportJson = useCallback(() => storageRepository.exportJson(db), [db]);

  const importJson = useCallback((jsonString: string) => {
    const imported = storageRepository.importJson(jsonString);
    setDb(imported);
  }, []);

  const importDatabase = useCallback((nextDb: DompetDatabase) => {
    storageRepository.backupCurrent();
    storageRepository.save(nextDb);
    setDb(nextDb);
  }, []);

  const resetAllData = useCallback(() => {
    const empty = storageRepository.resetAll();
    setDb(empty);
  }, []);

  const loadDemoData = useCallback(() => {
    storageRepository.backupCurrent();
    const demo = storageRepository.createDemoDatabase(db.profile);
    storageRepository.save(demo);
    setDb(demo);
  }, [db.profile]);

  const clearDemoData = useCallback(() => {
    const empty = storageRepository.resetAll();
    setDb(empty);
  }, []);

  const storageUsageBytes = useMemo(() => {
    void db;
    return storageRepository.getStorageUsageBytes();
  }, [db]);

  const value: DompetContextValue = {
    db,
    resolvedTheme,
    toasts,
    dismissToast,
    notify,
    transactionSheet,
    openTransactionSheet,
    closeTransactionSheet,
    getWalletBalance,
    totalBalance,
    updateProfile,
    setTheme,
    toggleHideBalance,
    addWallet,
    updateWallet,
    deleteWallet,
    addTransaction,
    updateTransaction,
    deleteTransaction,
    addBudget,
    updateBudget,
    deleteBudget,
    addDebt,
    updateDebt,
    deleteDebt,
    recordDebtPayment,
    addBill,
    updateBill,
    deleteBill,
    payBill,
    addSavingsGoal,
    updateSavingsGoal,
    deleteSavingsGoal,
    recordSavingsContribution,
    exportJson,
    importJson,
    importDatabase,
    resetAllData,
    loadDemoData,
    clearDemoData,
    storageUsageBytes,
  };

  return <DompetContext.Provider value={value}>{children}</DompetContext.Provider>;
};

export function useDompet(): DompetContextValue {
  const ctx = useContext(DompetContext);
  if (!ctx) {
    throw new Error('useDompet must be used within a DompetProvider');
  }
  return ctx;
}
