export type ThemeMode = 'dark' | 'light' | 'system';

export type DateFormatPreference = 'DD/MM/YYYY' | 'DD MMM YYYY' | 'YYYY-MM-DD';

export type NumberFormatPreference = 'id-ID' | 'en-US';

export interface GoogleSheetsConfig {
  spreadsheetId: string;
  webAppUrl: string;
  autoSync: boolean;
  lastSyncedAt?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  currency: string;
  theme: ThemeMode;
  dateFormat: DateFormatPreference;
  numberFormat: NumberFormatPreference;
  hideBalance: boolean;
  isDemoData?: boolean;
  googleSheets?: GoogleSheetsConfig;
}

export type WalletType = 'cash' | 'ewallet' | 'bank' | 'other';

export interface Wallet {
  id: string;
  name: string;
  type: WalletType;
  initialBalance: number;
  color: string;
  icon: string;
  note?: string;
  createdAt: string;
}

export type CategoryType = 'income' | 'expense';

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
}

export type TransactionType = 'income' | 'expense' | 'transfer';

export type TransactionSourceType =
  | 'manual'
  | 'debt_payment'
  | 'bill_payment'
  | 'savings_contribution'
  | 'savings_withdrawal';

export interface Attachment {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  dataUrl: string;
}

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number; // Integer rupiah
  categoryId?: string;
  walletId: string;
  destinationWalletId?: string;
  date: string; // YYYY-MM-DD
  note?: string;
  attachment?: Attachment;
  sourceType?: TransactionSourceType;
  sourceId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Budget {
  id: string;
  categoryId: string;
  amount: number;
  month: number; // 1-12
  year: number;
  createdAt: string;
}

export type DebtType = 'debt' | 'receivable';
export type DebtStatus = 'unpaid' | 'partial' | 'paid';

export interface Debt {
  id: string;
  personName: string;
  type: DebtType;
  initialAmount: number;
  remainingAmount: number;
  date: string;
  dueDate?: string;
  description?: string;
  status: DebtStatus;
  createdAt: string;
}

export interface DebtPayment {
  id: string;
  debtId: string;
  walletId: string;
  transactionId: string;
  amount: number;
  date: string;
  note?: string;
  createdAt: string;
}

export type BillFrequency = 'once' | 'weekly' | 'monthly' | 'yearly';
export type BillStatus = 'unpaid' | 'paid' | 'overdue';

export interface Bill {
  id: string;
  name: string;
  amount: number;
  categoryId: string;
  dueDate: string;
  frequency: BillFrequency;
  walletId: string;
  status: BillStatus;
  note?: string;
  createdAt: string;
}

export interface BillPayment {
  id: string;
  billId: string;
  walletId: string;
  transactionId: string;
  amount: number;
  paidAt: string;
  createdAt: string;
}

export interface SavingsGoal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  targetDate?: string;
  description?: string;
  color: string;
  icon: string;
  createdAt: string;
}

export interface SavingsContribution {
  id: string;
  goalId: string;
  walletId: string;
  transactionId?: string;
  type: 'deposit' | 'withdraw';
  amount: number;
  date: string;
  note?: string;
  createdAt: string;
}

export interface DompetDatabase {
  version: number;
  updatedAt: string;
  profile: UserProfile;
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  debts: Debt[];
  debtPayments: DebtPayment[];
  bills: Bill[];
  billPayments: BillPayment[];
  savingsGoals: SavingsGoal[];
  savingsContributions: SavingsContribution[];
}
