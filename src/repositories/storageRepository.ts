import { DEFAULT_CATEGORIES } from '../constants/categories';
import type { DompetDatabase } from '../types/finance';
import { addDaysISO, addMonthsISO, getTodayISO } from '../utils/formatters';

const STORAGE_KEY = 'dompet_db_v1';
const BACKUP_KEY = 'dompet_db_backup_v1';
export const CURRENT_DB_VERSION = 1;

export function createEmptyDatabase(): DompetDatabase {
  const now = new Date().toISOString();
  return {
    version: CURRENT_DB_VERSION,
    updatedAt: now,
    profile: {
      id: 'user-default',
      name: 'Pengguna DOMPET',
      email: '',
      currency: 'IDR',
      theme: 'dark',
      dateFormat: 'DD MMM YYYY',
      numberFormat: 'id-ID',
      hideBalance: false,
      isDemoData: false,
    },
    wallets: [],
    categories: [...DEFAULT_CATEGORIES],
    transactions: [],
    budgets: [],
    debts: [],
    debtPayments: [],
    bills: [],
    billPayments: [],
    savingsGoals: [],
    savingsContributions: [],
  };
}

function isValidDatabaseShape(data: unknown): data is DompetDatabase {
  if (!data || typeof data !== 'object') return false;
  const obj = data as Record<string, unknown>;
  return (
    typeof obj.version === 'number' &&
    typeof obj.profile === 'object' &&
    obj.profile !== null &&
    Array.isArray(obj.wallets) &&
    Array.isArray(obj.categories) &&
    Array.isArray(obj.transactions) &&
    Array.isArray(obj.budgets) &&
    Array.isArray(obj.debts) &&
    Array.isArray(obj.debtPayments) &&
    Array.isArray(obj.bills) &&
    Array.isArray(obj.billPayments) &&
    Array.isArray(obj.savingsGoals) &&
    Array.isArray(obj.savingsContributions)
  );
}

function migrateDatabase(raw: DompetDatabase): DompetDatabase {
  // Ensure all default categories exist if missing
  const existingIds = new Set(raw.categories.map((c) => c.id));
  const mergedCategories = [
    ...raw.categories,
    ...DEFAULT_CATEGORIES.filter((c) => !existingIds.has(c.id)),
  ];

  return {
    ...createEmptyDatabase(),
    ...raw,
    version: CURRENT_DB_VERSION,
    categories: mergedCategories,
    profile: {
      ...createEmptyDatabase().profile,
      ...raw.profile,
    },
  };
}

export const storageRepository = {
  load(): { db: DompetDatabase; corrupted: boolean } {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { db: createEmptyDatabase(), corrupted: false };
      }
      const parsed: unknown = JSON.parse(raw);
      if (!isValidDatabaseShape(parsed)) {
        return { db: createEmptyDatabase(), corrupted: true };
      }
      return { db: migrateDatabase(parsed), corrupted: false };
    } catch {
      return { db: createEmptyDatabase(), corrupted: true };
    }
  },

  save(db: DompetDatabase): void {
    const payload: DompetDatabase = {
      ...db,
      version: CURRENT_DB_VERSION,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  },

  backupCurrent(): void {
    try {
      const current = localStorage.getItem(STORAGE_KEY);
      if (current) {
        localStorage.setItem(BACKUP_KEY, current);
      }
    } catch {
      // Ignore storage quota errors during backup
    }
  },

  exportJson(db: DompetDatabase): string {
    return JSON.stringify(db, null, 2);
  },

  importJson(jsonString: string): DompetDatabase {
    const parsed: unknown = JSON.parse(jsonString);
    if (!isValidDatabaseShape(parsed)) {
      throw new Error('Format file JSON DOMPET tidak valid atau tidak lengkap.');
    }
    this.backupCurrent();
    const migrated = migrateDatabase(parsed);
    this.save(migrated);
    return migrated;
  },

  resetAll(): DompetDatabase {
    this.backupCurrent();
    const empty = createEmptyDatabase();
    this.save(empty);
    return empty;
  },

  getStorageUsageBytes(): number {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) ?? '';
      return new Blob([raw]).size;
    } catch {
      return 0;
    }
  },

  createDemoDatabase(currentProfile?: DompetDatabase['profile']): DompetDatabase {
    const today = getTodayISO();
    const nowDate = new Date();
    const currentMonth = nowDate.getMonth() + 1;
    const currentYear = nowDate.getFullYear();
    const nowIso = nowDate.toISOString();

    const db = createEmptyDatabase();
    db.profile = {
      ...(currentProfile ?? db.profile),
      name: currentProfile?.name && currentProfile.name !== 'Pengguna DOMPET' ? currentProfile.name : 'Raka Pratama',
      email: currentProfile?.email || 'raka@dompet.app',
      isDemoData: true,
    };

    db.wallets = [
      {
        id: 'demo-wal-bca',
        name: 'Bank BCA',
        type: 'bank',
        initialBalance: 8500000,
        color: '#2997FF',
        icon: 'Landmark',
        note: 'Rekening utama gaji',
        createdAt: nowIso,
      },
      {
        id: 'demo-wal-gopay',
        name: 'GoPay',
        type: 'ewallet',
        initialBalance: 750000,
        color: '#30D158',
        icon: 'Smartphone',
        note: 'Transaksi harian & transportasi',
        createdAt: nowIso,
      },
      {
        id: 'demo-wal-cash',
        name: 'Cash',
        type: 'cash',
        initialBalance: 450000,
        color: '#FF9F0A',
        icon: 'Banknote',
        note: 'Uang tunai dompet',
        createdAt: nowIso,
      },
    ];

    db.transactions = [
      {
        id: 'demo-tx-1',
        type: 'income',
        amount: 12500000,
        categoryId: 'cat-inc-salary',
        walletId: 'demo-wal-bca',
        date: addDaysISO(today, -14),
        note: 'Gaji bulanan [Demo]',
        sourceType: 'manual',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'demo-tx-2',
        type: 'transfer',
        amount: 1500000,
        walletId: 'demo-wal-bca',
        destinationWalletId: 'demo-wal-gopay',
        date: addDaysISO(today, -12),
        note: 'Top up saldo harian [Demo]',
        sourceType: 'manual',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'demo-tx-3',
        type: 'expense',
        amount: 245000,
        categoryId: 'cat-exp-food',
        walletId: 'demo-wal-gopay',
        date: addDaysISO(today, -8),
        note: 'Belanja bahan makanan mingguan [Demo]',
        sourceType: 'manual',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'demo-tx-4',
        type: 'expense',
        amount: 420000,
        categoryId: 'cat-exp-bills',
        walletId: 'demo-wal-bca',
        date: addDaysISO(today, -6),
        note: 'Tagihan listrik & internet [Demo]',
        sourceType: 'manual',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'demo-tx-5',
        type: 'income',
        amount: 2200000,
        categoryId: 'cat-inc-freelance',
        walletId: 'demo-wal-bca',
        date: addDaysISO(today, -4),
        note: 'Proyek desain antarmuka [Demo]',
        sourceType: 'manual',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'demo-tx-6',
        type: 'expense',
        amount: 185000,
        categoryId: 'cat-exp-transport',
        walletId: 'demo-wal-gopay',
        date: addDaysISO(today, -2),
        note: 'Transportasi & parkir [Demo]',
        sourceType: 'manual',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: 'demo-tx-7',
        type: 'expense',
        amount: 120000,
        categoryId: 'cat-exp-food',
        walletId: 'demo-wal-cash',
        date: today,
        note: 'Makan siang & kopi [Demo]',
        sourceType: 'manual',
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    ];

    db.budgets = [
      {
        id: 'demo-bdg-1',
        categoryId: 'cat-exp-food',
        amount: 1500000,
        month: currentMonth,
        year: currentYear,
        createdAt: nowIso,
      },
      {
        id: 'demo-bdg-2',
        categoryId: 'cat-exp-transport',
        amount: 600000,
        month: currentMonth,
        year: currentYear,
        createdAt: nowIso,
      },
      {
        id: 'demo-bdg-3',
        categoryId: 'cat-exp-shopping',
        amount: 800000,
        month: currentMonth,
        year: currentYear,
        createdAt: nowIso,
      },
    ];

    db.debts = [
      {
        id: 'demo-debt-1',
        personName: 'Dimas Wijaya',
        type: 'receivable',
        initialAmount: 1000000,
        remainingAmount: 1000000,
        date: addDaysISO(today, -10),
        dueDate: addDaysISO(today, 5),
        description: 'Pinjaman sementara [Demo]',
        status: 'unpaid',
        createdAt: nowIso,
      },
      {
        id: 'demo-debt-2',
        personName: 'Kartu Kredit',
        type: 'debt',
        initialAmount: 1200000,
        remainingAmount: 1200000,
        date: addDaysISO(today, -7),
        dueDate: addDaysISO(today, 9),
        description: 'Cicilan perlengkapan kerja [Demo]',
        status: 'unpaid',
        createdAt: nowIso,
      },
    ];

    db.bills = [
      {
        id: 'demo-bill-1',
        name: 'Internet Fiber',
        amount: 385000,
        categoryId: 'cat-exp-bills',
        dueDate: addDaysISO(today, 3),
        frequency: 'monthly',
        walletId: 'demo-wal-bca',
        status: 'unpaid',
        note: 'Tagihan bulanan Wi-Fi rumah [Demo]',
        createdAt: nowIso,
      },
      {
        id: 'demo-bill-2',
        name: 'iCloud+ 200GB',
        amount: 49000,
        categoryId: 'cat-exp-bills',
        dueDate: addDaysISO(today, 12),
        frequency: 'monthly',
        walletId: 'demo-wal-gopay',
        status: 'unpaid',
        note: 'Langganan penyimpanan cloud [Demo]',
        createdAt: nowIso,
      },
    ];

    db.savingsGoals = [
      {
        id: 'demo-sav-1',
        name: 'Dana Darurat',
        targetAmount: 30000000,
        currentAmount: 5000000,
        targetDate: addMonthsISO(today, 10),
        description: 'Cadangan 6 bulan biaya hidup [Demo]',
        color: '#30D158',
        icon: 'ShieldCheck',
        createdAt: nowIso,
      },
      {
        id: 'demo-sav-2',
        name: 'MacBook Air M4',
        targetAmount: 18500000,
        currentAmount: 3500000,
        targetDate: addMonthsISO(today, 6),
        description: 'Upgrade perangkat kerja [Demo]',
        color: '#2997FF',
        icon: 'Laptop',
        createdAt: nowIso,
      },
    ];

    return db;
  },
};
