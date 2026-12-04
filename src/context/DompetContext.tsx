import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { storageRepository } from '../repositories/storageRepository';
import {
  DEFAULT_WEBAPP_URL,
  formatCombinedDescription,
  pullDatabaseFromGoogleSheets,
  pushDatabaseToGoogleSheets,
  sendTransactionActionToSheet,
} from '../services/googleSheetsService';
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
  storageUsageBytes: number;
  loadingSheets: boolean;
  sheetsError: string | null;
  syncingSheets: boolean;
  syncToGoogleSheets: (customUrl?: string) => Promise<void>;
  pullFromGoogleSheets: (customUrl?: string) => Promise<void>;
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
  const [loadingSheets, setLoadingSheets] = useState(true);
  const [sheetsError, setSheetsError] = useState<string | null>(null);
  const [syncingSheets, setSyncingSheets] = useState(false);
  const autoSyncTimerRef = useRef<number | null>(null);
  const initialPullDoneRef = useRef(false);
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

  const queueSyncToSheets = useCallback(
    (nextDb: DompetDatabase) => {
      if (!initialPullDoneRef.current) return;
      const url = (nextDb.profile.googleSheets?.webAppUrl || DEFAULT_WEBAPP_URL).trim();
      if (!url || nextDb.profile.googleSheets?.autoSync === false) return;

      if (autoSyncTimerRef.current) {
        window.clearTimeout(autoSyncTimerRef.current);
      }
      setSyncingSheets(true);
      autoSyncTimerRef.current = window.setTimeout(() => {
        pushDatabaseToGoogleSheets(url, nextDb)
          .catch((err) => {
            notify({
              type: 'error',
              title: 'Gagal menyimpan ke Google Sheets',
              description: err instanceof Error ? err.message : 'Periksa koneksi internet.',
            });
          })
          .finally(() => setSyncingSheets(false));
      }, 150);
    },
    [notify]
  );

  // Update state & immediately sync to Google Sheets
  const updateDb = useCallback(
    (updater: (prev: DompetDatabase) => DompetDatabase) => {
      setDb((prev) => {
        const next = updater(prev);
        storageRepository.save(next);
        queueSyncToSheets(next);
        return next;
      });
    },
    [queueSyncToSheets]
  );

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

  // Wallets CRUD (synced to Dompet sheet)
  const syncWalletsNow = useCallback(
    (nextWallets: Wallet[]) => {
      const url = (db.profile.googleSheets?.webAppUrl || DEFAULT_WEBAPP_URL).trim();
      if (!url) return;
      setSyncingSheets(true);
      sendTransactionActionToSheet(url, { action: 'sync_wallets', wallets: nextWallets })
        .catch((err) => {
          notify({
            type: 'error',
            title: 'Gagal menyimpan dompet ke Google Sheets',
            description: err instanceof Error ? err.message : 'Periksa koneksi internet.',
          });
        })
        .finally(() => setSyncingSheets(false));
    },
    [db.profile.googleSheets?.webAppUrl, notify]
  );

  const addWallet = useCallback(
    (data: Omit<Wallet, 'id' | 'createdAt'>): Wallet => {
      const newWallet: Wallet = {
        ...data,
        initialBalance: Math.round(data.initialBalance),
        id: generateId('wal'),
        createdAt: new Date().toISOString(),
      };
      const nextWallets = [...db.wallets, newWallet];
      setDb((prev) => ({
        ...prev,
        wallets: nextWallets,
      }));
      syncWalletsNow(nextWallets);
      return newWallet;
    },
    [db.wallets, syncWalletsNow]
  );

  const updateWallet = useCallback(
    (id: string, updates: Partial<Omit<Wallet, 'id' | 'createdAt'>>) => {
      const nextWallets = db.wallets.map((w) =>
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
      );
      setDb((prev) => ({
        ...prev,
        wallets: nextWallets,
      }));
      syncWalletsNow(nextWallets);
    },
    [db.wallets, syncWalletsNow]
  );

  const deleteWallet = useCallback(
    (id: string) => {
      const nextWallets = db.wallets.filter((w) => w.id !== id);
      setDb((prev) => ({
        ...prev,
        wallets: nextWallets,
        transactions: prev.transactions.filter(
          (tx) => tx.walletId !== id && tx.destinationWalletId !== id
        ),
        bills: prev.bills.map((b) => (b.walletId === id ? { ...b, walletId: '' } : b)),
      }));
      syncWalletsNow(nextWallets);
    },
    [db.wallets, syncWalletsNow]
  );

  // Transactions CRUD (synced directly to 6-column Transactions sheet)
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
      setDb((prev) => ({
        ...prev,
        transactions: [tx, ...prev.transactions],
      }));

      const url = (db.profile.googleSheets?.webAppUrl || DEFAULT_WEBAPP_URL).trim();
      if (url) {
        setSyncingSheets(true);
        sendTransactionActionToSheet(url, {
          action: 'add',
          id: tx.id,
          type:
            tx.type === 'transfer'
              ? 'Transfer'
              : tx.type === 'income'
                ? 'Masuk'
                : 'Keluar',
          amount: tx.amount,
          description: formatCombinedDescription({
            type: tx.type,
            categoryId: tx.categoryId,
            walletId: tx.walletId,
            destinationWalletId: tx.destinationWalletId,
            note: tx.note,
            categories: db.categories,
            wallets: db.wallets,
          }),
          date: tx.date,
        })
          .catch((err) => {
            notify({
              type: 'error',
              title: 'Gagal menyimpan transaksi ke Google Sheets',
              description: err instanceof Error ? err.message : 'Periksa koneksi internet.',
            });
          })
          .finally(() => setSyncingSheets(false));
      }
      return tx;
    },
    [db.categories, db.wallets, db.profile.googleSheets?.webAppUrl, notify]
  );

  const updateTransaction = useCallback(
    (id: string, updates: Partial<Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>>) => {
      const now = new Date().toISOString();
      let updatedTx: Transaction | undefined;
      setDb((prev) => ({
        ...prev,
        transactions: prev.transactions.map((tx) => {
          if (tx.id !== id) return tx;
          updatedTx = {
            ...tx,
            ...updates,
            amount: updates.amount !== undefined ? Math.round(updates.amount) : tx.amount,
            updatedAt: now,
          };
          return updatedTx;
        }),
      }));

      if (updatedTx) {
        const url = (db.profile.googleSheets?.webAppUrl || DEFAULT_WEBAPP_URL).trim();
        if (url) {
          setSyncingSheets(true);
          sendTransactionActionToSheet(url, {
            action: 'edit',
            id: updatedTx.id,
            type:
              updatedTx.type === 'transfer'
                ? 'Transfer'
                : updatedTx.type === 'income'
                  ? 'Masuk'
                  : 'Keluar',
            amount: updatedTx.amount,
            description: formatCombinedDescription({
              type: updatedTx.type,
              categoryId: updatedTx.categoryId,
              walletId: updatedTx.walletId,
              destinationWalletId: updatedTx.destinationWalletId,
              note: updatedTx.note,
              categories: db.categories,
              wallets: db.wallets,
            }),
            date: updatedTx.date,
          })
            .catch((err) => {
              notify({
                type: 'error',
                title: 'Gagal memperbarui transaksi di Google Sheets',
                description: err instanceof Error ? err.message : 'Periksa koneksi internet.',
              });
            })
            .finally(() => setSyncingSheets(false));
        }
      }
    },
    [db.categories, db.wallets, db.profile.googleSheets?.webAppUrl, notify]
  );

  const deleteTransaction = useCallback(
    (id: string) => {
      setDb((prev) => ({
        ...prev,
        transactions: prev.transactions.filter((tx) => tx.id !== id),
      }));

      const url = (db.profile.googleSheets?.webAppUrl || DEFAULT_WEBAPP_URL).trim();
      if (url) {
        setSyncingSheets(true);
        sendTransactionActionToSheet(url, { action: 'delete', id })
          .catch((err) => {
            notify({
              type: 'error',
              title: 'Gagal menghapus transaksi di Google Sheets',
              description: err instanceof Error ? err.message : 'Periksa koneksi internet.',
            });
          })
          .finally(() => setSyncingSheets(false));
      }
    },
    [db.profile.googleSheets?.webAppUrl, notify]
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
          categoryId: debt.type === 'debt' ? 'cat-exp-pribadi' : 'cat-inc-pribadi',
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
          categoryId: bill.categoryId || 'cat-exp-pribadi',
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

  const importJson = useCallback(
    (jsonString: string) => {
      const imported = storageRepository.importJson(jsonString);
      setDb(imported);
      queueSyncToSheets(imported);
    },
    [queueSyncToSheets]
  );

  const importDatabase = useCallback(
    (nextDb: DompetDatabase) => {
      setDb(nextDb);
      queueSyncToSheets(nextDb);
    },
    [queueSyncToSheets]
  );

  const resetAllData = useCallback(() => {
    const empty = storageRepository.resetAll();
    setDb(empty);
    queueSyncToSheets(empty);
  }, [queueSyncToSheets]);

  const storageUsageBytes = useMemo(() => {
    void db;
    return storageRepository.getStorageUsageBytes();
  }, [db]);

  const syncToGoogleSheets = useCallback(
    async (customUrl?: string) => {
      const url = (customUrl ?? db.profile.googleSheets?.webAppUrl ?? '').trim();
      if (!url) {
        throw new Error('URL Google Apps Script Web App belum diisi.');
      }
      setSyncingSheets(true);
      try {
        const syncedAt = await pushDatabaseToGoogleSheets(url, db);
        setDb((prev) => ({
          ...prev,
          profile: {
            ...prev.profile,
            googleSheets: {
              spreadsheetId:
                prev.profile.googleSheets?.spreadsheetId ||
                '1LZDKCQ5U1BcHbyoEiMUlR0XLPRTt8BfFVG4lSQz93eU',
              webAppUrl: url,
              autoSync: prev.profile.googleSheets?.autoSync ?? false,
              lastSyncedAt: syncedAt,
            },
          },
        }));
      } finally {
        setSyncingSheets(false);
      }
    },
    [db, updateDb]
  );

  const pullFromGoogleSheets = useCallback(
    async (customUrl?: string) => {
      const url = (customUrl ?? db.profile.googleSheets?.webAppUrl ?? DEFAULT_WEBAPP_URL).trim();
      if (!url) {
        throw new Error('URL Google Apps Script Web App belum diisi.');
      }
      setSyncingSheets(true);
      setSheetsError(null);
      try {
        const pulled = await pullDatabaseFromGoogleSheets(url, db);
        setDb(pulled);
        initialPullDoneRef.current = true;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Gagal memuat dari Google Sheets.';
        setSheetsError(msg);
        throw err;
      } finally {
        setSyncingSheets(false);
        setLoadingSheets(false);
      }
    },
    [db]
  );

  // Load data exclusively from Google Sheets on app startup (no localStorage)
  useEffect(() => {
    const url = (db.profile.googleSheets?.webAppUrl || DEFAULT_WEBAPP_URL).trim();
    if (!url) {
      setLoadingSheets(false);
      initialPullDoneRef.current = true;
      return;
    }

    setLoadingSheets(true);
    setSheetsError(null);
    pullDatabaseFromGoogleSheets(url, db)
      .then((pulled) => {
        setDb(pulled);
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : 'Gagal memuat data dari Google Sheets.';
        setSheetsError(msg);
        notify({
          type: 'error',
          title: 'Gagal memuat dari Google Sheets',
          description: msg,
        });
      })
      .finally(() => {
        initialPullDoneRef.current = true;
        setLoadingSheets(false);
      });
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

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
    storageUsageBytes,
    loadingSheets,
    sheetsError,
    syncingSheets,
    syncToGoogleSheets,
    pullFromGoogleSheets,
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
