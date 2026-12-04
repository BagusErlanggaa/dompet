import type { Category } from '../types/finance';

export const DEFAULT_CATEGORIES: Category[] = [
  // Pemasukan (4 Kategori)
  { id: 'cat-inc-lanzstore', name: 'Lanz Store', type: 'income', icon: 'Store', color: '#FAFAFA' },
  { id: 'cat-inc-lanzboost', name: 'LanzBoost', type: 'income', icon: 'Award', color: '#E4E4E7' },
  { id: 'cat-inc-lanzdev', name: 'Lanz Dev', type: 'income', icon: 'Laptop', color: '#D4D4D8' },
  { id: 'cat-inc-pribadi', name: 'Pribadi', type: 'income', icon: 'Wallet', color: '#A1A1AA' },

  // Pengeluaran (4 Kategori)
  { id: 'cat-exp-lanzstore', name: 'Lanz Store', type: 'expense', icon: 'Store', color: '#FAFAFA' },
  { id: 'cat-exp-lanzboost', name: 'LanzBoost', type: 'expense', icon: 'Award', color: '#E4E4E7' },
  { id: 'cat-exp-lanzdev', name: 'Lanz Dev', type: 'expense', icon: 'Laptop', color: '#D4D4D8' },
  { id: 'cat-exp-pribadi', name: 'Pribadi', type: 'expense', icon: 'Wallet', color: '#A1A1AA' },
];
