import { DEFAULT_CATEGORIES } from '../constants/categories';
import { DEFAULT_WALLETS } from '../constants/wallets';
import type { DompetDatabase } from '../types/finance';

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
      googleSheets: {
        spreadsheetId: '1LZDKCQ5U1BcHbyoEiMUlR0XLPRTt8BfFVG4lSQz93eU',
        webAppUrl:
          (import.meta.env.VITE_GOOGLE_SHEETS_WEBAPP_URL as string | undefined)?.trim() ||
          'https://script.google.com/macros/s/AKfycbxpQ40PhdTBf0uOkZsJC3P6La_IEbXVtDuYOYtH7mQp1crgM2uLmXgBbANIIis42T6F/exec',
        autoSync: true,
      },
    },
    wallets: [...DEFAULT_WALLETS],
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
  const defaultProfile = createEmptyDatabase().profile;
  return {
    ...createEmptyDatabase(),
    ...raw,
    version: CURRENT_DB_VERSION,
    categories: [...DEFAULT_CATEGORIES],
    profile: {
      ...defaultProfile,
      ...raw.profile,
      isDemoData: false,
      googleSheets: {
        spreadsheetId:
          raw.profile?.googleSheets?.spreadsheetId || defaultProfile.googleSheets!.spreadsheetId,
        webAppUrl:
          raw.profile?.googleSheets?.webAppUrl || defaultProfile.googleSheets!.webAppUrl,
        autoSync: raw.profile?.googleSheets?.autoSync ?? true,
        lastSyncedAt: raw.profile?.googleSheets?.lastSyncedAt,
      },
    },
  };
}

export const storageRepository = {
  load(): { db: DompetDatabase; corrupted: boolean } {
    return { db: createEmptyDatabase(), corrupted: false };
  },

  save(_db: DompetDatabase): void {
    // Disimpan langsung ke Google Sheets, tidak menggunakan localStorage
  },

  backupCurrent(): void {
    // Tidak menggunakan localStorage
  },

  exportJson(db: DompetDatabase): string {
    return JSON.stringify(db, null, 2);
  },

  importJson(jsonString: string): DompetDatabase {
    const parsed: unknown = JSON.parse(jsonString);
    if (!isValidDatabaseShape(parsed)) {
      throw new Error('Format file JSON DOMPET tidak valid atau tidak lengkap.');
    }
    return migrateDatabase(parsed);
  },

  resetAll(): DompetDatabase {
    return createEmptyDatabase();
  },

  getStorageUsageBytes(): number {
    return 0;
  },
};
