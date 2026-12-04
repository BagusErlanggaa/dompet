import type { Category } from '../types/finance';

export const DEFAULT_CATEGORIES: Category[] = [
  // Income (Monochrome Architectural Tones)
  { id: 'cat-inc-salary', name: 'Gaji', type: 'income', icon: 'Briefcase', color: '#E4E4E7' },
  { id: 'cat-inc-business', name: 'Hasil Usaha', type: 'income', icon: 'Store', color: '#D4D4D8' },
  { id: 'cat-inc-freelance', name: 'Freelance', type: 'income', icon: 'Laptop', color: '#A1A1AA' },
  { id: 'cat-inc-bonus', name: 'Bonus', type: 'income', icon: 'Award', color: '#FAFAFA' },
  { id: 'cat-inc-gift', name: 'Hadiah', type: 'income', icon: 'Gift', color: '#71717A' },
  { id: 'cat-inc-receivable', name: 'Pelunasan Piutang', type: 'income', icon: 'ArrowDownLeft', color: '#A1A1AA' },
  { id: 'cat-inc-other', name: 'Pendapatan Lainnya', type: 'income', icon: 'PlusCircle', color: '#71717A' },

  // Expense (Monochrome Architectural Tones)
  { id: 'cat-exp-food', name: 'Makanan', type: 'expense', icon: 'Utensils', color: '#FAFAFA' },
  { id: 'cat-exp-transport', name: 'Transportasi', type: 'expense', icon: 'Car', color: '#D4D4D8' },
  { id: 'cat-exp-shopping', name: 'Belanja', type: 'expense', icon: 'ShoppingBag', color: '#A1A1AA' },
  { id: 'cat-exp-bills', name: 'Tagihan', type: 'expense', icon: 'Receipt', color: '#71717A' },
  { id: 'cat-exp-entertainment', name: 'Hiburan', type: 'expense', icon: 'Film', color: '#52525B' },
  { id: 'cat-exp-education', name: 'Pendidikan', type: 'expense', icon: 'GraduationCap', color: '#E4E4E7' },
  { id: 'cat-exp-health', name: 'Kesehatan', type: 'expense', icon: 'HeartPulse', color: '#A1A1AA' },
  { id: 'cat-exp-debt', name: 'Pembayaran Utang', type: 'expense', icon: 'ArrowUpRight', color: '#71717A' },
  { id: 'cat-exp-other', name: 'Kebutuhan Lainnya', type: 'expense', icon: 'MoreHorizontal', color: '#52525B' },
];
