import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  HandCoins,
  PieChart,
  PiggyBank,
  Plus,
  Wallet as WalletIcon,
} from 'lucide-react';
import { CategoryChart } from '../components/charts/CategoryChart';
import { FinancialChart, type FinancialChartPoint } from '../components/charts/FinancialChart';
import { BalanceCard } from '../components/dashboard/BalanceCard';
import { AppHeader } from '../components/layout/AppHeader';
import { TransactionList } from '../components/transactions/TransactionList';
import { DateFilter } from '../components/ui/DateFilter';
import { EmptyState } from '../components/ui/EmptyState';
import { useDompet } from '../context/DompetContext';
import {
  calculateBudgetUsage,
  calculateExpenseByCategory,
  calculateTotalExpense,
  calculateTotalIncome,
  filterTransactionsByMonth,
} from '../services/financeCalculations';
import {
  addDaysISO,
  addMonthsISO,
  formatCurrency,
  formatDate,
  getTodayISO,
} from '../utils/formatters';

type ChartRange = '7d' | 'month' | '3m' | 'year';

export const DashboardPage: React.FC = () => {
  const { db, getWalletBalance, openTransactionSheet } = useDompet();
  const [chartRange, setChartRange] = useState<ChartRange>('month');

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const today = getTodayISO();

  const monthlyTransactions = useMemo(
    () => filterTransactionsByMonth(db.transactions, currentMonth, currentYear),
    [db.transactions, currentMonth, currentYear]
  );

  const monthlyIncome = useMemo(
    () => calculateTotalIncome(monthlyTransactions),
    [monthlyTransactions]
  );
  const monthlyExpense = useMemo(
    () => calculateTotalExpense(monthlyTransactions),
    [monthlyTransactions]
  );

  const chartData = useMemo((): FinancialChartPoint[] => {
    if (db.transactions.length === 0) return [];

    if (chartRange === '7d') {
      const points: FinancialChartPoint[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = addDaysISO(today, -i);
        const dayTxs = db.transactions.filter((t) => t.date === d);
        points.push({
          label: formatDate(d, 'DD MMM YYYY').slice(0, 6),
          income: calculateTotalIncome(dayTxs),
          expense: calculateTotalExpense(dayTxs),
        });
      }
      return points;
    }

    if (chartRange === 'month') {
      const daysInMonth = new Date(currentYear, currentMonth, 0).getDate();
      const buckets: FinancialChartPoint[] = [];
      for (let start = 1; start <= daysInMonth; start += 5) {
        const end = Math.min(start + 4, daysInMonth);
        const startStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(start).padStart(2, '0')}`;
        const endStr = `${currentYear}-${String(currentMonth).padStart(2, '0')}-${String(end).padStart(2, '0')}`;
        const rangeTxs = db.transactions.filter((t) => t.date >= startStr && t.date <= endStr);
        buckets.push({
          label: `${start}-${end}`,
          income: calculateTotalIncome(rangeTxs),
          expense: calculateTotalExpense(rangeTxs),
        });
      }
      return buckets;
    }

    if (chartRange === '3m') {
      const points: FinancialChartPoint[] = [];
      for (let i = 2; i >= 0; i--) {
        const ref = new Date(`${addMonthsISO(today, -i)}T00:00:00`);
        const m = ref.getMonth() + 1;
        const y = ref.getFullYear();
        const mTxs = filterTransactionsByMonth(db.transactions, m, y);
        points.push({
          label: ref.toLocaleDateString('id-ID', { month: 'short' }),
          income: calculateTotalIncome(mTxs),
          expense: calculateTotalExpense(mTxs),
        });
      }
      return points;
    }

    // year
    const points: FinancialChartPoint[] = [];
    for (let m = 1; m <= 12; m++) {
      const mTxs = filterTransactionsByMonth(db.transactions, m, currentYear);
      const ref = new Date(currentYear, m - 1, 1);
      points.push({
        label: ref.toLocaleDateString('id-ID', { month: 'short' }),
        income: calculateTotalIncome(mTxs),
        expense: calculateTotalExpense(mTxs),
      });
    }
    return points;
  }, [db.transactions, chartRange, today, currentMonth, currentYear]);

  const categoryBreakdown = useMemo(
    () => calculateExpenseByCategory(monthlyTransactions, db.categories),
    [monthlyTransactions, db.categories]
  );

  const recentTransactions = useMemo(() => {
    return [...db.transactions]
      .sort((a, b) => (b.date !== a.date ? b.date.localeCompare(a.date) : b.createdAt.localeCompare(a.createdAt)))
      .slice(0, 6);
  }, [db.transactions]);

  const topWallet = useMemo(() => {
    if (db.wallets.length === 0) return null;
    let best = db.wallets[0];
    let bestBalance = getWalletBalance(best.id);
    for (const w of db.wallets.slice(1)) {
      const bal = getWalletBalance(w.id);
      if (bal > bestBalance) {
        best = w;
        bestBalance = bal;
      }
    }
    return { wallet: best, balance: bestBalance };
  }, [db.wallets, getWalletBalance]);

  const nearLimitBudgets = useMemo(() => {
    return db.budgets
      .filter((b) => b.month === currentMonth && b.year === currentYear)
      .map((b) => calculateBudgetUsage(b, db.transactions, db.categories))
      .filter((u) => u.percentage >= 70)
      .sort((a, b) => b.percentage - a.percentage)
      .slice(0, 3);
  }, [db.budgets, db.transactions, db.categories, currentMonth, currentYear]);

  const upcomingBills = useMemo(() => {
    return db.bills
      .filter((b) => b.status !== 'paid')
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 3);
  }, [db.bills]);

  const unpaidDebts = useMemo(() => {
    return db.debts
      .filter((d) => d.type === 'debt' && d.status !== 'paid')
      .reduce((sum, d) => sum + d.remainingAmount, 0);
  }, [db.debts]);

  const totalSavings = useMemo(() => {
    return db.savingsGoals.reduce((sum, g) => sum + g.currentAmount, 0);
  }, [db.savingsGoals]);

  const isFirstTimeEmpty = db.wallets.length === 0 && db.transactions.length === 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <AppHeader
        title="Dashboard"
        subtitle={`Ringkasan keuangan pribadi · ${db.profile.name}`}
      />

      {isFirstTimeEmpty ? (
        <EmptyState
          icon={<WalletIcon className="w-6 h-6 text-[var(--accent-blue)]" strokeWidth={1.75} />}
          title="Selamat datang di DOMPET"
          description="Mulai kelola keuangan Anda dengan membuat dompet pertama (seperti Cash, Bank BCA, atau GoPay), lalu catat transaksi harian Anda."
          action={
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <Link
                to="/dompet"
                className="px-4 py-2.5 rounded-xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-xs font-semibold ios-press"
              >
                Buat Dompet Pertama
              </Link>
              <Link
                to="/pengaturan"
                className="px-4 py-2.5 rounded-xl bg-[var(--bg-tertiary)] text-[var(--text-primary)] text-xs font-medium ios-press"
              >
                Coba Data Demo
              </Link>
            </div>
          }
          className="py-16"
        />
      ) : (
        <>
          <BalanceCard monthlyIncome={monthlyIncome} monthlyExpense={monthlyExpense} />

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="surface-card rounded-2xl p-5 lg:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Arus Kas
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Perbandingan pemasukan dan pengeluaran
                  </p>
                </div>
                <DateFilter
                  value={chartRange}
                  onChange={(v) => setChartRange(v as ChartRange)}
                  options={[
                    { value: '7d', label: '7 Hari' },
                    { value: 'month', label: 'Bulan Ini' },
                    { value: '3m', label: '3 Bulan' },
                    { value: 'year', label: 'Tahun Ini' },
                  ]}
                />
              </div>
              <FinancialChart data={chartData} />
            </div>

            <div className="surface-card rounded-2xl p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Kategori Pengeluaran
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">Bulan ini</p>
                </div>
                <Link
                  to="/laporan"
                  className="text-xs text-[var(--accent-blue)] hover:underline"
                >
                  Detail
                </Link>
              </div>
              <CategoryChart data={categoryBreakdown} />
            </div>
          </div>

          {/* Recent Transactions & Secondary Summaries */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  Transaksi Terbaru
                </h2>
                <Link
                  to="/transaksi"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-blue)] hover:underline"
                >
                  <span>Lihat semua</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {recentTransactions.length === 0 ? (
                <EmptyState
                  icon={<Plus className="w-5 h-5" />}
                  title="Belum ada transaksi"
                  description="Catat pemasukan atau pengeluaran pertama Anda untuk melihat riwayat di sini."
                  action={
                    <button
                      type="button"
                      onClick={() => openTransactionSheet({ defaultType: 'expense' })}
                      className="px-4 py-2 rounded-xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-xs font-semibold ios-press"
                    >
                      Tambah Transaksi
                    </button>
                  }
                />
              ) : (
                <TransactionList
                  transactions={recentTransactions}
                  onSelect={(tx) => openTransactionSheet({ editingTransaction: tx })}
                />
              )}
            </div>

            {/* Right Column: Insights & Reminders */}
            <div className="space-y-4">
              {/* Top Wallet */}
              {topWallet && (
                <Link to="/dompet" className="block surface-card rounded-2xl p-4 hover:border-[var(--accent-blue)]/40 transition-colors">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-[var(--text-secondary)]">Dompet Terbesar</span>
                    <WalletIcon className="w-4 h-4 text-[var(--accent-blue)]" strokeWidth={1.75} />
                  </div>
                  <p className="text-sm font-semibold text-[var(--text-primary)] mt-1">
                    {topWallet.wallet.name}
                  </p>
                  <p className="text-base font-semibold tabular-nums text-[var(--text-primary)] mt-0.5">
                    {formatCurrency(topWallet.balance, {
                      currency: db.profile.currency,
                      numberFormat: db.profile.numberFormat,
                      hide: db.profile.hideBalance,
                    })}
                  </p>
                </Link>
              )}

              {/* Quick Financial Snapshots */}
              <div className="grid grid-cols-2 gap-3">
                <Link to="/utang-piutang" className="surface-card rounded-2xl p-3.5 hover:border-[var(--accent-blue)]/40 transition-colors">
                  <div className="flex items-center justify-between text-[var(--text-secondary)]">
                    <span className="text-[11px]">Utang Aktif</span>
                    <HandCoins className="w-3.5 h-3.5 text-[var(--danger)]" />
                  </div>
                  <p className="text-sm font-semibold tabular-nums text-[var(--text-primary)] mt-1.5">
                    {formatCurrency(unpaidDebts, {
                      currency: db.profile.currency,
                      numberFormat: db.profile.numberFormat,
                      hide: db.profile.hideBalance,
                    })}
                  </p>
                </Link>

                <Link to="/tabungan" className="surface-card rounded-2xl p-3.5 hover:border-[var(--accent-blue)]/40 transition-colors">
                  <div className="flex items-center justify-between text-[var(--text-secondary)]">
                    <span className="text-[11px]">Tabungan</span>
                    <PiggyBank className="w-3.5 h-3.5 text-[var(--success)]" />
                  </div>
                  <p className="text-sm font-semibold tabular-nums text-[var(--text-primary)] mt-1.5">
                    {formatCurrency(totalSavings, {
                      currency: db.profile.currency,
                      numberFormat: db.profile.numberFormat,
                      hide: db.profile.hideBalance,
                    })}
                  </p>
                </Link>
              </div>

              {/* Near-Limit Budgets */}
              <div className="surface-card rounded-2xl p-4">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                    <PieChart className="w-3.5 h-3.5 text-[var(--warning)]" />
                    Anggaran Hampir Habis
                  </span>
                  <Link to="/anggaran" className="text-[11px] text-[var(--accent-blue)]">
                    Kelola
                  </Link>
                </div>
                {nearLimitBudgets.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Tidak ada anggaran yang mendekati batas bulan ini.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {nearLimitBudgets.map((u) => (
                      <div key={u.budget.id} className="text-xs">
                        <div className="flex justify-between mb-1">
                          <span className="text-[var(--text-primary)]">{u.category?.name}</span>
                          <span
                            className="tabular-nums font-medium"
                            style={{
                              color: u.status === 'over' ? 'var(--danger)' : 'var(--warning)',
                            }}
                          >
                            {u.percentage}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-[var(--bg-tertiary)] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${Math.min(100, u.percentage)}%`,
                              backgroundColor:
                                u.status === 'over' ? 'var(--danger)' : 'var(--warning)',
                            }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Upcoming Bills */}
              <div className="surface-card rounded-2xl p-4">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-semibold text-[var(--text-primary)] inline-flex items-center gap-1.5">
                    <CalendarClock className="w-3.5 h-3.5 text-[var(--accent-blue)]" />
                    Tagihan Mendatang
                  </span>
                  <Link to="/tagihan" className="text-[11px] text-[var(--accent-blue)]">
                    Semua
                  </Link>
                </div>
                {upcomingBills.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">
                    Tidak ada tagihan yang belum dibayar.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {upcomingBills.map((bill) => (
                      <div key={bill.id} className="flex items-center justify-between text-xs">
                        <div className="min-w-0 pr-2">
                          <p className="text-[var(--text-primary)] truncate">{bill.name}</p>
                          <p className="text-[11px] text-[var(--text-secondary)]">
                            {formatDate(bill.dueDate, db.profile.dateFormat)}
                          </p>
                        </div>
                        <span className="font-medium tabular-nums text-[var(--text-primary)] shrink-0">
                          {formatCurrency(bill.amount, {
                            currency: db.profile.currency,
                            numberFormat: db.profile.numberFormat,
                            hide: db.profile.hideBalance,
                          })}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
