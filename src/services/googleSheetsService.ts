import { DEFAULT_CATEGORIES } from '../constants/categories';
import { DEFAULT_WALLETS } from '../constants/wallets';
import { CURRENT_DB_VERSION } from '../repositories/storageRepository';
import type { Category, DompetDatabase, Transaction, Wallet } from '../types/finance';
import { getTodayISO } from '../utils/formatters';

export const DEFAULT_SPREADSHEET_ID = '1LZDKCQ5U1BcHbyoEiMUlR0XLPRTt8BfFVG4lSQz93eU';
export const DEFAULT_SPREADSHEET_URL = `https://docs.google.com/spreadsheets/d/${DEFAULT_SPREADSHEET_ID}/edit?gid=0#gid=0`;
export const DEFAULT_WEBAPP_URL: string =
  (import.meta.env.VITE_GOOGLE_SHEETS_WEBAPP_URL as string | undefined)?.trim() ||
  'https://script.google.com/macros/s/AKfycbxpQ40PhdTBf0uOkZsJC3P6La_IEbXVtDuYOYtH7mQp1crgM2uLmXgBbANIIis42T6F/exec';

export const DEFAULT_WALLET_ID = 'wal-dompet';

interface SheetTransactionRow {
  id: string;
  date: string;
  type: string;
  amount: number;
  description: string;
  timestamp?: string;
}

function findWalletIdByName(name: string, wallets: Wallet[]): string | undefined {
  const clean = name.trim().toLowerCase();
  if (!clean) return undefined;
  return wallets.find((w) => w.name.toLowerCase() === clean)?.id;
}

function findCategoryIdByName(
  name: string,
  txType: 'income' | 'expense',
  categories: Category[]
): string {
  const prefix = txType === 'income' ? 'cat-inc-' : 'cat-exp-';
  const lower = name.trim().toLowerCase();

  if (lower.includes('lanz store') || lower.includes('lanzstore')) {
    return `${prefix}lanzstore`;
  }
  if (lower.includes('lanz boost') || lower.includes('lanzboost')) {
    return `${prefix}lanzboost`;
  }
  if (lower.includes('lanz dev') || lower.includes('lanzdev')) {
    return `${prefix}lanzdev`;
  }
  if (lower === 'pribadi') {
    return `${prefix}pribadi`;
  }

  const found = categories.find(
    (c) => c.type === txType && lower.includes(c.name.toLowerCase())
  );
  return found ? found.id : `${prefix}pribadi`;
}

function parseDescriptionMetadata(
  rawDesc: string,
  txType: 'income' | 'expense' | 'transfer',
  categories: Category[],
  wallets: Wallet[]
): { categoryId?: string; walletId: string; destinationWalletId?: string; note: string } {
  const desc = rawDesc.trim();
  const bracketMatch = desc.match(/^\[([^\]]+)\]\s*(.*)$/);
  const tag = bracketMatch ? bracketMatch[1].trim() : '';
  const remainingNote = bracketMatch ? bracketMatch[2].trim() : desc;

  if (txType === 'transfer' && tag.includes('->')) {
    const [fromName, toName] = tag.split('->').map((s) => s.trim());
    return {
      walletId: findWalletIdByName(fromName, wallets) ?? DEFAULT_WALLET_ID,
      destinationWalletId: findWalletIdByName(toName, wallets) ?? wallets[0]?.id,
      note: remainingNote,
    };
  }

  const resolvedType: 'income' | 'expense' = txType === 'income' ? 'income' : 'expense';

  if (tag.includes('|')) {
    const [catPart, walPart] = tag.split('|').map((s) => s.trim());
    return {
      categoryId: findCategoryIdByName(catPart, resolvedType, categories),
      walletId: findWalletIdByName(walPart, wallets) ?? DEFAULT_WALLET_ID,
      note: remainingNote,
    };
  }

  const candidate = tag || desc;
  return {
    categoryId: findCategoryIdByName(candidate, resolvedType, categories),
    walletId: DEFAULT_WALLET_ID,
    note: remainingNote || desc,
  };
}

export function formatCombinedDescription(params: {
  type: 'income' | 'expense' | 'transfer';
  categoryId?: string;
  walletId: string;
  destinationWalletId?: string;
  note?: string;
  categories: Category[];
  wallets: Wallet[];
}): string {
  const cleanNote = (params.note ?? '').trim();
  const fromWallet = params.wallets.find((w) => w.id === params.walletId)?.name ?? 'DOMPET';

  if (params.type === 'transfer') {
    const toWallet =
      params.wallets.find((w) => w.id === params.destinationWalletId)?.name ?? 'DOMPET';
    return cleanNote ? `[${fromWallet} -> ${toWallet}] ${cleanNote}` : `[${fromWallet} -> ${toWallet}]`;
  }

  const catName =
    params.categories.find((c) => c.id === params.categoryId)?.name ?? 'Pribadi';
  return cleanNote ? `[${catName} | ${fromWallet}] ${cleanNote}` : `[${catName} | ${fromWallet}]`;
}

export async function pullDatabaseFromGoogleSheets(
  webAppUrl: string,
  currentDb: DompetDatabase
): Promise<DompetDatabase> {
  const baseUrl = webAppUrl.trim();
  const listUrl = baseUrl.includes('?') ? `${baseUrl}&action=list` : `${baseUrl}?action=list`;

  const res = await fetch(listUrl, { method: 'GET' });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} saat membaca Google Sheets`);
  }

  const text = await res.text();
  let data: {
    ok?: boolean;
    error?: string;
    transactions?: SheetTransactionRow[];
    wallets?: Wallet[];
  };
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(
      'Web App belum mengembalikan JSON. Pastikan Code.gs sudah diperbarui dan di-Deploy ulang (New version).'
    );
  }

  if (!data.ok || !Array.isArray(data.transactions)) {
    throw new Error(data.error || 'Respon Google Sheets tidak valid');
  }

  const nowIso = new Date().toISOString();
  const sheetWallets: Wallet[] =
    Array.isArray(data.wallets) && data.wallets.length > 0
      ? data.wallets.map((w) => ({
          id: String(w.id),
          name: String(w.name),
          type: w.type || 'other',
          initialBalance: Math.round(Number(w.initialBalance) || 0),
          color: w.color || '#FAFAFA',
          icon: w.icon || 'Wallet',
          note: w.note || undefined,
          createdAt: w.createdAt || nowIso,
        }))
      : [...DEFAULT_WALLETS];

  // Ensure DEFAULT_WALLET_ID ('wal-dompet') exists if transactions default to it
  const activeWallets: Wallet[] = sheetWallets.some((w) => w.id === DEFAULT_WALLET_ID)
    ? sheetWallets
    : [
        ...sheetWallets,
        DEFAULT_WALLETS.find((w) => w.id === DEFAULT_WALLET_ID)!,
      ];

  const transactions: Transaction[] = data.transactions
    .filter((r) => r.id && Number(r.amount) > 0)
    .map((r) => {
      const txType: 'income' | 'expense' | 'transfer' =
        r.type === 'Transfer' || r.type === 'transfer'
          ? 'transfer'
          : r.type === 'Masuk' || r.type === 'income'
            ? 'income'
            : 'expense';
      const parsed = parseDescriptionMetadata(
        r.description ?? '',
        txType,
        DEFAULT_CATEGORIES,
        activeWallets
      );
      const ts = r.timestamp || nowIso;
      return {
        id: String(r.id),
        type: txType,
        amount: Math.round(Number(r.amount)),
        categoryId: parsed.categoryId,
        walletId: parsed.walletId,
        destinationWalletId: parsed.destinationWalletId,
        date: (r.date || getTodayISO()).slice(0, 10),
        note: parsed.note || undefined,
        sourceType: 'manual',
        createdAt: ts,
        updatedAt: ts,
      };
    });

  return {
    ...currentDb,
    version: CURRENT_DB_VERSION,
    updatedAt: nowIso,
    categories: [...DEFAULT_CATEGORIES],
    wallets: activeWallets,
    transactions,
    profile: {
      ...currentDb.profile,
      isDemoData: false,
      googleSheets: {
        spreadsheetId: DEFAULT_SPREADSHEET_ID,
        webAppUrl: baseUrl,
        autoSync: true,
        lastSyncedAt: nowIso,
      },
    },
  };
}

export async function sendTransactionActionToSheet(
  webAppUrl: string,
  payload:
    | {
        action: 'add' | 'edit';
        id: string;
        type: 'Masuk' | 'Keluar' | 'Transfer';
        amount: number;
        description: string;
        date: string;
      }
    | {
        action: 'delete';
        id: string;
      }
    | {
        action: 'sync_wallets';
        wallets: Wallet[];
      }
): Promise<void> {
  const res = await fetch(webAppUrl.trim(), {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} saat menyimpan ke Google Sheets`);
  }
  const text = await res.text();
  try {
    const data = JSON.parse(text) as { success?: boolean; error?: string };
    if (!data.success) {
      throw new Error(data.error || 'Gagal menyimpan ke Google Sheets');
    }
  } catch (err) {
    if (err instanceof SyntaxError) {
      throw new Error('Pastikan Code.gs sudah di-Deploy ulang sebagai Web App versi terbaru.');
    }
    throw err;
  }
}

export async function pushDatabaseToGoogleSheets(
  webAppUrl: string,
  db: DompetDatabase
): Promise<string> {
  await pullDatabaseFromGoogleSheets(webAppUrl, db);
  return new Date().toISOString();
}
