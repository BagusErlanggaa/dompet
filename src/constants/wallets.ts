import type { WalletType } from '../types/finance';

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

export const WALLET_PRESETS: { name: string; type: WalletType; color: string; icon: string }[] = [
  { name: 'Cash', type: 'cash', color: '#E4E4E7', icon: 'Banknote' },
  { name: 'Bank BCA', type: 'bank', color: '#FAFAFA', icon: 'Landmark' },
  { name: 'Bank Mandiri', type: 'bank', color: '#D4D4D8', icon: 'Landmark' },
  { name: 'Bank BRI', type: 'bank', color: '#A1A1AA', icon: 'Landmark' },
  { name: 'DANA', type: 'ewallet', color: '#A1A1AA', icon: 'Smartphone' },
  { name: 'GoPay', type: 'ewallet', color: '#D4D4D8', icon: 'Smartphone' },
  { name: 'OVO', type: 'ewallet', color: '#71717A', icon: 'Smartphone' },
  { name: 'ShopeePay', type: 'ewallet', color: '#52525B', icon: 'Smartphone' },
];
