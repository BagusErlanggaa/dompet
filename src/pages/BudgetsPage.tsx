import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, PieChart, Plus } from 'lucide-react';
import { BudgetProgress } from '../components/budgets/BudgetProgress';
import { SummaryCard } from '../components/dashboard/SummaryCard';
import { AppHeader } from '../components/layout/AppHeader';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { GlassSelect } from '../components/ui/GlassSelect';
import { ModalSheet } from '../components/ui/ModalSheet';
import { useDompet } from '../context/DompetContext';
import { calculateBudgetUsage } from '../services/financeCalculations';
import type { Budget } from '../types/finance';
import {
  formatCurrency,
  formatInputRupiah,
  formatMonthYear,
  parseSafeRupiah,
} from '../utils/formatters';

export const BudgetsPage: React.FC = () => {
  const { db, addBudget, updateBudget, deleteBudget, notify } = useDompet();
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());

  const [modalOpen, setModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const expenseCategories = useMemo(
    () => db.categories.filter((c) => c.type === 'expense'),
    [db.categories]
  );

  const [categoryId, setCategoryId] = useState(expenseCategories[0]?.id ?? '');
  const [amountText, setAmountText] = useState('');
  const [error, setError] = useState('');

  const monthlyUsages = useMemo(() => {
    return db.budgets
      .filter((b) => b.month === month && b.year === year)
      .map((b) => calculateBudgetUsage(b, db.transactions, db.categories))
      .sort((a, b) => b.percentage - a.percentage);
  }, [db.budgets, db.transactions, db.categories, month, year]);

  const totals = useMemo(() => {
    const totalLimit = monthlyUsages.reduce((s, u) => s + u.budget.amount, 0);
    const totalSpent = monthlyUsages.reduce((s, u) => s + u.spent, 0);
    const remaining = totalLimit - totalSpent;
    const pct = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
    return { totalLimit, totalSpent, remaining, pct };
  }, [monthlyUsages]);

  const prevMonth = () => {
    if (month === 1) {
      setMonth(12);
      setYear((y) => y - 1);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (month === 12) {
      setMonth(1);
      setYear((y) => y + 1);
    } else {
      setMonth((m) => m + 1);
    }
  };

  const openAdd = () => {
    setEditingBudget(null);
    setCategoryId(expenseCategories[0]?.id ?? '');
    setAmountText('');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (budget: Budget) => {
    setEditingBudget(budget);
    setCategoryId(budget.categoryId);
    setAmountText(formatInputRupiah(String(budget.amount)));
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const amount = parseSafeRupiah(amountText);
    if (amount <= 0) {
      setError('Nominal anggaran wajib lebih besar dari 0.');
      return;
    }
    if (!categoryId) {
      setError('Pilih kategori pengeluaran.');
      return;
    }

    if (editingBudget) {
      updateBudget(editingBudget.id, { categoryId, amount, month, year });
      notify({ type: 'success', title: 'Anggaran diperbarui' });
    } else {
      const duplicate = db.budgets.some(
        (b) => b.categoryId === categoryId && b.month === month && b.year === year
      );
      if (duplicate) {
        setError('Anggaran untuk kategori ini pada bulan tersebut sudah ada.');
        return;
      }
      addBudget({ categoryId, amount, month, year });
      notify({ type: 'success', title: 'Anggaran dibuat' });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <AppHeader
        title="Anggaran"
        subtitle="Batasi pengeluaran bulanan berdasarkan kategori"
        action={
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-xs font-semibold ios-press"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
            <span>Buat Anggaran</span>
          </button>
        }
      />

      {/* Month Switcher */}
      <div className="flex items-center justify-between surface-card rounded-2xl px-4 py-3">
        <button
          type="button"
          onClick={prevMonth}
          className="p-1.5 rounded-xl hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          aria-label="Bulan sebelumnya"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-sm font-semibold text-[var(--text-primary)]">
          {formatMonthYear(month, year)}
        </span>
        <button
          type="button"
          onClick={nextMonth}
          className="p-1.5 rounded-xl hover:bg-[var(--bg-tertiary)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          aria-label="Bulan berikutnya"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Summary Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard
          label="Total Anggaran"
          value={formatCurrency(totals.totalLimit, {
            currency: db.profile.currency,
            numberFormat: db.profile.numberFormat,
            hide: db.profile.hideBalance,
          })}
        />
        <SummaryCard
          label="Total Terpakai"
          value={formatCurrency(totals.totalSpent, {
            currency: db.profile.currency,
            numberFormat: db.profile.numberFormat,
            hide: db.profile.hideBalance,
          })}
        />
        <SummaryCard
          label="Sisa Anggaran"
          value={formatCurrency(totals.remaining, {
            currency: db.profile.currency,
            numberFormat: db.profile.numberFormat,
            hide: db.profile.hideBalance,
          })}
        />
        <SummaryCard label="Persentase" value={`${totals.pct}%`} sublabel="Dari total batas" />
      </div>

      {monthlyUsages.length === 0 ? (
        <EmptyState
          icon={<PieChart className="w-6 h-6 text-[var(--accent-blue)]" />}
          title={`Belum ada anggaran untuk ${formatMonthYear(month, year)}`}
          description="Tetapkan batas pengeluaran per kategori agar pengeluaran Anda lebih terkendali."
          action={
            <button
              type="button"
              onClick={openAdd}
              className="px-4 py-2.5 rounded-xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-xs font-semibold ios-press"
            >
              Buat Anggaran Pertama
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {monthlyUsages.map((usage) => (
            <BudgetProgress
              key={usage.budget.id}
              usage={usage}
              onEdit={() => openEdit(usage.budget)}
              onDelete={() => setDeleteId(usage.budget.id)}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      <ModalSheet
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingBudget ? 'Edit Anggaran' : 'Buat Anggaran Baru'}
        subtitle={formatMonthYear(month, year)}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Kategori Pengeluaran
            </label>
            <GlassSelect
              value={categoryId}
              onChange={setCategoryId}
              ariaLabel="Kategori Pengeluaran"
              options={expenseCategories.map((c) => ({ value: c.id, label: c.name }))}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Batas Anggaran (Rp)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={amountText}
              onChange={(e) => setAmountText(formatInputRupiah(e.target.value))}
              placeholder="1.000.000"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm tabular-nums bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
            />
          </div>

          {error && (
            <p className="text-xs font-medium text-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2 rounded-xl">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-sm font-semibold hover:opacity-95 ios-press"
          >
            {editingBudget ? 'Simpan Perubahan' : 'Simpan Anggaran'}
          </button>
        </form>
      </ModalSheet>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) {
            deleteBudget(deleteId);
            notify({ type: 'success', title: 'Anggaran dihapus' });
          }
        }}
        title="Hapus Anggaran?"
        description="Batas anggaran untuk kategori ini akan dihapus. Transaksi yang sudah tercatat tidak ikut terhapus."
        confirmLabel="Hapus"
      />
    </div>
  );
};
