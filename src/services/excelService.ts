import * as XLSX from 'xlsx';
import type {
  Bill,
  BillFrequency,
  BillPayment,
  BillStatus,
  Budget,
  Debt,
  DebtPayment,
  DebtStatus,
  DebtType,
  DompetDatabase,
  SavingsContribution,
  SavingsGoal,
  Transaction,
  TransactionSourceType,
  TransactionType,
  Wallet,
  WalletType,
} from '../types/finance';
import { CURRENT_DB_VERSION } from '../repositories/storageRepository';
import { getTodayISO } from '../utils/formatters';

function toSafeInt(val: unknown): number {
  const n = Number(val);
  return Number.isFinite(n) ? Math.round(n) : 0;
}

function toSafeStr(val: unknown, fallback = ''): string {
  if (val === undefined || val === null) return fallback;
  return String(val).trim();
}

export function exportDatabaseToExcel(db: DompetDatabase): void {
  const wb = XLSX.utils.book_new();

  const walletsRows = db.wallets.map((w) => ({
    id: w.id,
    name: w.name,
    type: w.type,
    initialBalance: w.initialBalance,
    color: w.color,
    icon: w.icon,
    note: w.note ?? '',
    createdAt: w.createdAt,
  }));

  const txRows = db.transactions.map((tx) => ({
    id: tx.id,
    type: tx.type,
    amount: tx.amount,
    categoryId: tx.categoryId ?? '',
    walletId: tx.walletId,
    destinationWalletId: tx.destinationWalletId ?? '',
    date: tx.date,
    note: tx.note ?? '',
    sourceType: tx.sourceType ?? 'manual',
    sourceId: tx.sourceId ?? '',
    createdAt: tx.createdAt,
    updatedAt: tx.updatedAt,
  }));

  const budgetRows = db.budgets.map((b) => ({
    id: b.id,
    categoryId: b.categoryId,
    amount: b.amount,
    month: b.month,
    year: b.year,
    createdAt: b.createdAt,
  }));

  const debtRows = db.debts.map((d) => ({
    id: d.id,
    personName: d.personName,
    type: d.type,
    initialAmount: d.initialAmount,
    remainingAmount: d.remainingAmount,
    date: d.date,
    dueDate: d.dueDate ?? '',
    description: d.description ?? '',
    status: d.status,
    createdAt: d.createdAt,
  }));

  const billRows = db.bills.map((b) => ({
    id: b.id,
    name: b.name,
    amount: b.amount,
    categoryId: b.categoryId,
    dueDate: b.dueDate,
    frequency: b.frequency,
    walletId: b.walletId,
    status: b.status,
    note: b.note ?? '',
    createdAt: b.createdAt,
  }));

  const savingsRows = db.savingsGoals.map((g) => ({
    id: g.id,
    name: g.name,
    targetAmount: g.targetAmount,
    currentAmount: g.currentAmount,
    targetDate: g.targetDate ?? '',
    description: g.description ?? '',
    color: g.color,
    icon: g.icon,
    createdAt: g.createdAt,
  }));

  const debtPayRows = db.debtPayments.map((p) => ({
    id: p.id,
    debtId: p.debtId,
    walletId: p.walletId,
    transactionId: p.transactionId,
    amount: p.amount,
    date: p.date,
    note: p.note ?? '',
    createdAt: p.createdAt,
  }));

  const billPayRows = db.billPayments.map((p) => ({
    id: p.id,
    billId: p.billId,
    walletId: p.walletId,
    transactionId: p.transactionId,
    amount: p.amount,
    paidAt: p.paidAt,
    createdAt: p.createdAt,
  }));

  const savingsContribRows = db.savingsContributions.map((c) => ({
    id: c.id,
    goalId: c.goalId,
    walletId: c.walletId,
    type: c.type,
    amount: c.amount,
    date: c.date,
    note: c.note ?? '',
    createdAt: c.createdAt,
  }));

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(txRows), 'Transaksi');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(walletsRows), 'Dompet');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(budgetRows), 'Anggaran');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(debtRows), 'Utang_Piutang');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(billRows), 'Tagihan');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(savingsRows), 'Tabungan');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(debtPayRows), 'Riwayat_Utang');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(billPayRows), 'Riwayat_Tagihan');
  XLSX.utils.book_append_sheet(
    wb,
    XLSX.utils.json_to_sheet(savingsContribRows),
    'Riwayat_Tabungan'
  );

  const fileName = `dompet-backup-${getTodayISO()}.xlsx`;
  XLSX.writeFile(wb, fileName);
}

function readSheetRows(wb: XLSX.WorkBook, sheetName: string): Record<string, unknown>[] {
  const ws = wb.Sheets[sheetName];
  if (!ws) return [];
  return XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' });
}

export function parseExcelToDatabase(
  buffer: ArrayBuffer,
  currentDb: DompetDatabase
): DompetDatabase {
  const wb = XLSX.read(buffer, { type: 'array' });
  const requiredSheets = ['Transaksi', 'Dompet'];
  const hasAny = requiredSheets.some((s) => Boolean(wb.Sheets[s]));
  if (!hasAny) {
    throw new Error(
      'File Excel tidak memiliki sheet DOMPET yang valid (minimal sheet Transaksi atau Dompet).'
    );
  }

  const nowIso = new Date().toISOString();

  const wallets: Wallet[] = readSheetRows(wb, 'Dompet')
    .filter((r) => toSafeStr(r.id) && toSafeStr(r.name))
    .map((r) => ({
      id: toSafeStr(r.id),
      name: toSafeStr(r.name),
      type: (toSafeStr(r.type, 'other') as WalletType),
      initialBalance: toSafeInt(r.initialBalance),
      color: toSafeStr(r.color, '#FAFAFA'),
      icon: toSafeStr(r.icon, 'Wallet'),
      note: toSafeStr(r.note) || undefined,
      createdAt: toSafeStr(r.createdAt, nowIso),
    }));

  const transactions: Transaction[] = readSheetRows(wb, 'Transaksi')
    .filter((r) => toSafeStr(r.id) && toSafeInt(r.amount) > 0 && toSafeStr(r.walletId))
    .map((r) => ({
      id: toSafeStr(r.id),
      type: toSafeStr(r.type, 'expense') as TransactionType,
      amount: toSafeInt(r.amount),
      categoryId: toSafeStr(r.categoryId) || undefined,
      walletId: toSafeStr(r.walletId),
      destinationWalletId: toSafeStr(r.destinationWalletId) || undefined,
      date: toSafeStr(r.date, getTodayISO()),
      note: toSafeStr(r.note) || undefined,
      sourceType: (toSafeStr(r.sourceType, 'manual') as TransactionSourceType),
      sourceId: toSafeStr(r.sourceId) || undefined,
      createdAt: toSafeStr(r.createdAt, nowIso),
      updatedAt: toSafeStr(r.updatedAt, nowIso),
    }));

  const budgets: Budget[] = readSheetRows(wb, 'Anggaran')
    .filter((r) => toSafeStr(r.id) && toSafeStr(r.categoryId))
    .map((r) => ({
      id: toSafeStr(r.id),
      categoryId: toSafeStr(r.categoryId),
      amount: toSafeInt(r.amount),
      month: toSafeInt(r.month) || new Date().getMonth() + 1,
      year: toSafeInt(r.year) || new Date().getFullYear(),
      createdAt: toSafeStr(r.createdAt, nowIso),
    }));

  const debts: Debt[] = readSheetRows(wb, 'Utang_Piutang')
    .filter((r) => toSafeStr(r.id) && toSafeStr(r.personName))
    .map((r) => ({
      id: toSafeStr(r.id),
      personName: toSafeStr(r.personName),
      type: toSafeStr(r.type, 'debt') as DebtType,
      initialAmount: toSafeInt(r.initialAmount),
      remainingAmount: toSafeInt(r.remainingAmount),
      date: toSafeStr(r.date, getTodayISO()),
      dueDate: toSafeStr(r.dueDate) || undefined,
      description: toSafeStr(r.description) || undefined,
      status: toSafeStr(r.status, 'unpaid') as DebtStatus,
      createdAt: toSafeStr(r.createdAt, nowIso),
    }));

  const bills: Bill[] = readSheetRows(wb, 'Tagihan')
    .filter((r) => toSafeStr(r.id) && toSafeStr(r.name))
    .map((r) => ({
      id: toSafeStr(r.id),
      name: toSafeStr(r.name),
      amount: toSafeInt(r.amount),
      categoryId: toSafeStr(r.categoryId, 'cat-exp-pribadi'),
      dueDate: toSafeStr(r.dueDate, getTodayISO()),
      frequency: toSafeStr(r.frequency, 'monthly') as BillFrequency,
      walletId: toSafeStr(r.walletId),
      status: toSafeStr(r.status, 'unpaid') as BillStatus,
      note: toSafeStr(r.note) || undefined,
      createdAt: toSafeStr(r.createdAt, nowIso),
    }));

  const savingsGoals: SavingsGoal[] = readSheetRows(wb, 'Tabungan')
    .filter((r) => toSafeStr(r.id) && toSafeStr(r.name))
    .map((r) => ({
      id: toSafeStr(r.id),
      name: toSafeStr(r.name),
      targetAmount: toSafeInt(r.targetAmount),
      currentAmount: toSafeInt(r.currentAmount),
      targetDate: toSafeStr(r.targetDate) || undefined,
      description: toSafeStr(r.description) || undefined,
      color: toSafeStr(r.color, '#FAFAFA'),
      icon: toSafeStr(r.icon, 'PiggyBank'),
      createdAt: toSafeStr(r.createdAt, nowIso),
    }));

  const debtPayments: DebtPayment[] = readSheetRows(wb, 'Riwayat_Utang')
    .filter((r) => toSafeStr(r.id) && toSafeStr(r.debtId))
    .map((r) => ({
      id: toSafeStr(r.id),
      debtId: toSafeStr(r.debtId),
      walletId: toSafeStr(r.walletId),
      transactionId: toSafeStr(r.transactionId),
      amount: toSafeInt(r.amount),
      date: toSafeStr(r.date, getTodayISO()),
      note: toSafeStr(r.note) || undefined,
      createdAt: toSafeStr(r.createdAt, nowIso),
    }));

  const billPayments: BillPayment[] = readSheetRows(wb, 'Riwayat_Tagihan')
    .filter((r) => toSafeStr(r.id) && toSafeStr(r.billId))
    .map((r) => ({
      id: toSafeStr(r.id),
      billId: toSafeStr(r.billId),
      walletId: toSafeStr(r.walletId),
      transactionId: toSafeStr(r.transactionId),
      amount: toSafeInt(r.amount),
      paidAt: toSafeStr(r.paidAt, getTodayISO()),
      createdAt: toSafeStr(r.createdAt, nowIso),
    }));

  const savingsContributions: SavingsContribution[] = readSheetRows(wb, 'Riwayat_Tabungan')
    .filter((r) => toSafeStr(r.id) && toSafeStr(r.goalId))
    .map((r) => ({
      id: toSafeStr(r.id),
      goalId: toSafeStr(r.goalId),
      walletId: toSafeStr(r.walletId),
      type: toSafeStr(r.type, 'deposit') === 'withdraw' ? 'withdraw' : 'deposit',
      amount: toSafeInt(r.amount),
      date: toSafeStr(r.date, getTodayISO()),
      note: toSafeStr(r.note) || undefined,
      createdAt: toSafeStr(r.createdAt, nowIso),
    }));

  return {
    version: CURRENT_DB_VERSION,
    updatedAt: nowIso,
    profile: { ...currentDb.profile, isDemoData: false },
    categories: currentDb.categories,
    wallets,
    transactions,
    budgets,
    debts,
    debtPayments,
    bills,
    billPayments,
    savingsGoals,
    savingsContributions,
  };
}
