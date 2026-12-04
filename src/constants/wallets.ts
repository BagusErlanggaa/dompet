import type { Wallet, WalletType } from '../types/finance';

export const WALLET_TYPES: { value: WalletType; label: string; defaultIcon: string }[] = [
  { value: 'cash', label: 'Tunai / Cash', defaultIcon: 'Banknote' },
  { value: 'ewallet', label: 'E-Wallet (DANA, GoPay, OVO)', defaultIcon: 'Smartphone' },
  { value: 'bank', label: 'Rekening Bank', defaultIcon: 'Landmark' },
  { value: 'other', label: 'Lainnya', defaultIcon: 'Wallet' },
];

export const WALLET_COLORS: string[] = [
  '#FAFAFA',
  '#D4D4D8',
  '#A1A1AA',
  '#71717A',
  '#52525B',
  '#3F3F46',
  '#27272A',
  '#18181B',
];

export const DEFAULT_WALLETS: Wallet[] = [
  {
    id: 'wal-dana',
    name: 'DANA',
    type: 'ewallet',
    initialBalance: 0,
    color: '#FAFAFA',
    icon: 'Smartphone',
    note: 'Saldo e-wallet DANA',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'wal-bank-mamah',
    name: 'BANK MAMAH',
    type: 'bank',
    initialBalance: 0,
    color: '#D4D4D8',
    icon: 'Landmark',
    note: 'Rekening Bank Mamah',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'wal-dana-goals',
    name: 'DANA GOALS',
    type: 'other',
    initialBalance: 0,
    color: '#A1A1AA',
    icon: 'Target',
    note: 'Alokasi DANA Goals',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'wal-emas',
    name: 'EMAS',
    type: 'other',
    initialBalance: 0,
    color: '#E4E4E7',
    icon: 'Award',
    note: 'Tabungan Emas',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'wal-dompet',
    name: 'DOMPET',
    type: 'cash',
    initialBalance: 0,
    color: '#71717A',
    icon: 'Wallet',
    note: 'Uang tunai dompet fisik',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

export const WALLET_PRESETS: { name: string; type: WalletType; color: string; icon: string }[] = [
  { name: 'DANA', type: 'ewallet', color: '#FAFAFA', icon: 'Smartphone' },
  { name: 'BANK MAMAH', type: 'bank', color: '#D4D4D8', icon: 'Landmark' },
  { name: 'DANA GOALS', type: 'other', color: '#A1A1AA', icon: 'Target' },
  { name: 'EMAS', type: 'other', color: '#E4E4E7', icon: 'Award' },
  { name: 'DOMPET', type: 'cash', color: '#71717A', icon: 'Wallet' },
];
