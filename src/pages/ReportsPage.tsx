import React, { useMemo, useState } from 'react';
import { BarChart3, Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CategoryChart } from '../components/charts/CategoryChart';
import { FinancialChart, type FinancialChartPoint } from '../components/charts/FinancialChart';
import { SummaryCard } from '../components/dashboard/SummaryCard';
import { AppHeader } from '../components/layout/AppHeader';
import { DateFilter } from '../components/ui/DateFilter';
import { EmptyState } from '../components/ui/EmptyState';
import { useDompet } from '../context/DompetContext';
import {
  calculateExpenseByCategory,
  calculateTotalExpense,
  calculateTotalIncome,
  calculateTotalTransfer,
  filterTransactionsByDateRange,
  filterTransactionsByMonth,
} from '../services/financeCalculations';
import { addDaysISO, formatCurrency, getTodayISO } from '../utils/formatters';

type PeriodFilter = 'weekly' | 'monthly' | 'yearly' | 'custom';

export const ReportsPage: React.FC = () => {
  const { db, resolvedTheme, notify } = useDompet();
  const primaryBar = resolvedTheme === 'dark' ? '#FAFAFA' : '#09090B';
  const secondaryBar = resolvedTheme === 'dark' ? '#52525B' : '#A1A1AA';
  const today = getTodayISO();
  const now = new Date();

  const [period, setPeriod] = useState<PeriodFilter>('monthly');
  const [customStart, setCustomStart] = useState(addDaysISO(today, -30));
  const [customEnd, setCustomEnd] = useState(today);

  const dateRange = useMemo(() => {
    if (period === 'weekly') {
      return { start: addDaysISO(today, -6), end: today };
    }
    if (period === 'monthly') {
      const y = now.getFullYear();
      const m = String(now.getMonth() + 1).padStart(2, '0');
      const lastDay = new Date(y, now.getMonth() + 1, 0).getDate();
      return { start: `${y}-${m}-01`, end: `${y}-${m}-${String(lastDay).padStart(2, '0')}` };
    }
    if (period === 'yearly') {
      const y = now.getFullYear();
      return { start: `${y}-01-01`, end: `${y}-12-31` };
    }
    return { start: customStart, end: customEnd };
  }, [period, customStart, customEnd, today, now]);

  const filteredTxs = useMemo(
    () => filterTransactionsByDateRange(db.transactions, dateRange.start, dateRange.end),
    [db.transactions, dateRange]
  );

  const totalIncome = useMemo(() => calculateTotalIncome(filteredTxs), [filteredTxs]);
  const totalExpense = useMemo(() => calculateTotalExpense(filteredTxs), [filteredTxs]);
  const netCashFlow = totalIncome - totalExpense;
  const totalTransfer = useMemo(() => calculateTotalTransfer(filteredTxs), [filteredTxs]);

  const biggestExpenseTx = useMemo(() => {
    return filteredTxs
      .filter((tx) => tx.type === 'expense')
      .sort((a, b) => b.amount - a.amount)[0];
  }, [filteredTxs]);

  const categoryBreakdown = useMemo(
    () => calculateExpenseByCategory(filteredTxs, db.categories),
    [filteredTxs, db.categories]
  );

  const trendData = useMemo((): FinancialChartPoint[] => {
    const map = new Map<string, { income: number; expense: number }>();
    const sorted = [...filteredTxs].sort((a, b) => a.date.localeCompare(b.date));
    for (const tx of sorted) {
      const key = period === 'yearly' ? tx.date.slice(0, 7) : tx.date;
      const cur = map.get(key) ?? { income: 0, expense: 0 };
      if (tx.type === 'income') cur.income += tx.amount;
      if (tx.type === 'expense') cur.expense += tx.amount;
      map.set(key, cur);
    }
    return Array.from(map.entries()).map(([label, vals]) => ({
      label,
      income: vals.income,
      expense: vals.expense,
    }));
  }, [filteredTxs, period]);

  const monthlyComparisonData = useMemo(() => {
    const year = now.getFullYear();
    const list: { month: string; income: number; expense: number }[] = [];
    for (let m = 1; m <= 12; m++) {
      const txs = filterTransactionsByMonth(db.transactions, m, year);
      const inc = calculateTotalIncome(txs);
      const exp = calculateTotalExpense(txs);
      if (inc > 0 || exp > 0 || m <= now.getMonth() + 1) {
        list.push({
          month: new Date(year, m - 1, 1).toLocaleDateString('id-ID', { month: 'short' }),
          income: inc,
          expense: exp,
        });
      }
    }
    return list;
  }, [db.transactions, now]);

  // Data-driven analysis (only when sufficient data exists)
  const analysis = useMemo(() => {
    if (filteredTxs.length < 2) return null;
    const topCat = categoryBreakdown[0];
    const expCount = filteredTxs.filter((t) => t.type === 'expense').length;
    const incCount = filteredTxs.filter((t) => t.type === 'income').length;
    const avgExpense = expCount > 0 ? Math.round(totalExpense / expCount) : 0;
    const avgIncome = incCount > 0 ? Math.round(totalIncome / incCount) : 0;

    const highestMonth = [...monthlyComparisonData].sort((a, b) => b.expense - a.expense)[0];

    return {
      topCat,
      avgExpense,
      avgIncome,
      highestMonth: highestMonth && highestMonth.expense > 0 ? highestMonth : null,
    };
  }, [filteredTxs, categoryBreakdown, totalExpense, totalIncome, monthlyComparisonData]);

  const handleExportCsv = () => {
    if (filteredTxs.length === 0) {
      notify({ type: 'error', title: 'Tidak ada data untuk diekspor' });
      return;
    }
    const headers = ['Tanggal', 'Jenis', 'Kategori', 'Dompet', 'Dompet Tujuan', 'Nominal', 'Catatan'];
    const rows = filteredTxs.map((tx) => {
      const cat = db.categories.find((c) => c.id === tx.categoryId)?.name ?? '';
      const wal = db.wallets.find((w) => w.id === tx.walletId)?.name ?? '';
      const dest = db.wallets.find((w) => w.id === tx.destinationWalletId)?.name ?? '';
      return [
        tx.date,
        tx.type,
        cat,
        wal,
        dest,
        String(tx.amount),
        `"${(tx.note ?? '').replace(/"/g, '""')}"`,
      ].join(',');
    });
    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dompet-laporan-${dateRange.start}-${dateRange.end}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify({ type: 'success', title: 'Laporan CSV berhasil diunduh' });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <AppHeader
        title="Laporan Keuangan"
        subtitle="Analisis arus kas berdasarkan data transaksi aktual"
        action={
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] ios-press"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Ekspor CSV</span>
          </button>
        }
      />

      {/* Period Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <DateFilter
          value={period}
          onChange={(v) => setPeriod(v as PeriodFilter)}
          options={[
            { value: 'weekly', label: 'Mingguan' },
            { value: 'monthly', label: 'Bulanan' },
            { value: 'yearly', label: 'Tahunan' },
            { value: 'custom', label: 'Kustom' },
          ]}
        />

        {period === 'custom' && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-3 py-1.5 rounded-xl text-xs bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
            />
            <span className="text-xs text-[var(--text-secondary)]">s/d</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-3 py-1.5 rounded-xl text-xs bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
            />
          </div>
        )}
      </div>

      {/* Summary Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <SummaryCard
          label="Total Pemasukan"
          value={formatCurrency(totalIncome, {
            currency: db.profile.currency,
            numberFormat: db.profile.numberFormat,
            hide: db.profile.hideBalance,
          })}
          accentColor="var(--success)"
        />
        <SummaryCard
          label="Total Pengeluaran"
          value={formatCurrency(totalExpense, {
            currency: db.profile.currency,
            numberFormat: db.profile.numberFormat,
            hide: db.profile.hideBalance,
          })}
          accentColor="var(--danger)"
        />
        <SummaryCard
          label="Selisih Bersih"
          value={formatCurrency(netCashFlow, {
            currency: db.profile.currency,
            numberFormat: db.profile.numberFormat,
            hide: db.profile.hideBalance,
            showSign: true,
          })}
        />
        <SummaryCard
          label="Total Transfer"
          value={formatCurrency(totalTransfer, {
            currency: db.profile.currency,
            numberFormat: db.profile.numberFormat,
            hide: db.profile.hideBalance,
          })}
        />
        <SummaryCard
          label="Pengeluaran Terbesar"
          value={
            biggestExpenseTx
              ? formatCurrency(biggestExpenseTx.amount, {
                  currency: db.profile.currency,
                  numberFormat: db.profile.numberFormat,
                  hide: db.profile.hideBalance,
                })
              : '-'
          }
          sublabel={biggestExpenseTx?.note ?? undefined}
          className="col-span-2 lg:col-span-1"
        />
      </div>

      {filteredTxs.length === 0 ? (
        <EmptyState
          icon={<BarChart3 className="w-6 h-6 text-[var(--accent-blue)]" />}
          title="Belum ada data pada periode ini"
          description="Catat transaksi pemasukan atau pengeluaran untuk melihat grafik dan analisis laporan."
        />
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="surface-card rounded-2xl p-5 lg:col-span-2">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-1">
                Tren Pemasukan vs Pengeluaran
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mb-4">
                Periode {dateRange.start} s/d {dateRange.end}
              </p>
              <FinancialChart data={trendData} height={250} />
            </div>

            <div className="surface-card rounded-2xl p-5">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-1">
                Pengeluaran per Kategori
              </h2>
              <p className="text-xs text-[var(--text-secondary)] mb-4">Distribusi kategori</p>
              <CategoryChart data={categoryBreakdown} />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="surface-card rounded-2xl p-5 lg:col-span-2">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-4">
                Perbandingan Antarbulan ({now.getFullYear()})
              </h2>
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monthlyComparisonData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--glass-border-subtle)" />
                    <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: 'var(--text-secondary)', fontSize: 11 }} />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'var(--text-secondary)', fontSize: 11 }}
                      tickFormatter={(v: number) => formatCurrency(v, { compact: true, hide: db.profile.hideBalance })}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'var(--bg-secondary)',
                        border: '1px solid var(--glass-border)',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                      formatter={(val, name) => [
                        formatCurrency(Number(val ?? 0), { hide: db.profile.hideBalance }),
                        name === 'income' ? 'Pemasukan' : 'Pengeluaran',
                      ]}
                    />
                    <Bar dataKey="income" fill={primaryBar} radius={[6, 6, 0, 0]} />
                    <Bar dataKey="expense" fill={secondaryBar} radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="surface-card rounded-2xl p-5">
              <h2 className="text-sm font-semibold text-[var(--text-primary)] mb-3">
                Ringkasan Analisis
              </h2>
              {!analysis ? (
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Jumlah data pada periode ini belum mencukupi untuk menghasilkan analisis mendalam.
                </p>
              ) : (
                <div className="space-y-3 text-xs">
                  {analysis.topCat && (
                    <div className="p-3 rounded-xl bg-[var(--bg-tertiary)]">
                      <span className="text-[var(--text-secondary)]">Kategori Terbesar</span>
                      <p className="font-semibold text-[var(--text-primary)] mt-0.5">
                        {analysis.topCat.name} ({analysis.topCat.percentage}%)
                      </p>
                    </div>
                  )}
                  <div className="p-3 rounded-xl bg-[var(--bg-tertiary)]">
                    <span className="text-[var(--text-secondary)]">Rata-rata Pengeluaran / Transaksi</span>
                    <p className="font-semibold tabular-nums text-[var(--text-primary)] mt-0.5">
                      {formatCurrency(analysis.avgExpense, {
                        currency: db.profile.currency,
                        numberFormat: db.profile.numberFormat,
                        hide: db.profile.hideBalance,
                      })}
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-[var(--bg-tertiary)]">
                    <span className="text-[var(--text-secondary)]">Rata-rata Pemasukan / Transaksi</span>
                    <p className="font-semibold tabular-nums text-[var(--text-primary)] mt-0.5">
                      {formatCurrency(analysis.avgIncome, {
                        currency: db.profile.currency,
                        numberFormat: db.profile.numberFormat,
                        hide: db.profile.hideBalance,
                      })}
                    </p>
                  </div>
                  {analysis.highestMonth && (
                    <div className="p-3 rounded-xl bg-[var(--bg-tertiary)]">
                      <span className="text-[var(--text-secondary)]">Bulan Pengeluaran Tertinggi</span>
                      <p className="font-semibold text-[var(--text-primary)] mt-0.5">
                        {analysis.highestMonth.month} (
                        {formatCurrency(analysis.highestMonth.expense, {
                          currency: db.profile.currency,
                          numberFormat: db.profile.numberFormat,
                          hide: db.profile.hideBalance,
                        })}
                        )
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
