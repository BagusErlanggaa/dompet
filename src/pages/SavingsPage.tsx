import React, { useMemo, useState } from 'react';
import { PiggyBank, Plus } from 'lucide-react';
import { SummaryCard } from '../components/dashboard/SummaryCard';
import { AppHeader } from '../components/layout/AppHeader';
import { SavingsCard } from '../components/savings/SavingsCard';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { GlassSelect } from '../components/ui/GlassSelect';
import { ModalSheet } from '../components/ui/ModalSheet';
import { WALLET_COLORS } from '../constants/wallets';
import { useDompet } from '../context/DompetContext';
import type { SavingsGoal } from '../types/finance';
import {
  formatCurrency,
  formatDate,
  formatInputRupiah,
  getTodayISO,
  parseSafeRupiah,
} from '../utils/formatters';

export const SavingsPage: React.FC = () => {
  const {
    db,
    addSavingsGoal,
    updateSavingsGoal,
    deleteSavingsGoal,
    recordSavingsContribution,
    notify,
  } = useDompet();

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SavingsGoal | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [contribModal, setContribModal] = useState<{
    goal: SavingsGoal;
    type: 'deposit' | 'withdraw';
  } | null>(null);
  const [historyGoal, setHistoryGoal] = useState<SavingsGoal | null>(null);

  // Goal Form
  const [name, setName] = useState('');
  const [targetAmountText, setTargetAmountText] = useState('');
  const [targetDate, setTargetDate] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(WALLET_COLORS[1]);
  const [formError, setFormError] = useState('');

  // Contribution Form
  const [contribAmountText, setContribAmountText] = useState('');
  const [contribWalletId, setContribWalletId] = useState(db.wallets[0]?.id ?? '');
  const [contribDate, setContribDate] = useState(getTodayISO());
  const [contribNote, setContribNote] = useState('');
  const [contribError, setContribError] = useState('');

  const totals = useMemo(() => {
    const totalTarget = db.savingsGoals.reduce((s, g) => s + g.targetAmount, 0);
    const totalSaved = db.savingsGoals.reduce((s, g) => s + g.currentAmount, 0);
    const pct = totalTarget > 0 ? Math.round((totalSaved / totalTarget) * 100) : 0;
    return { totalTarget, totalSaved, remaining: Math.max(0, totalTarget - totalSaved), pct };
  }, [db.savingsGoals]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setTargetAmountText('');
    setTargetDate('');
    setDescription('');
    setColor(WALLET_COLORS[1]);
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (g: SavingsGoal) => {
    setEditing(g);
    setName(g.name);
    setTargetAmountText(formatInputRupiah(String(g.targetAmount)));
    setTargetDate(g.targetDate ?? '');
    setDescription(g.description ?? '');
    setColor(g.color);
    setFormError('');
    setFormOpen(true);
  };

  const openContribute = (goal: SavingsGoal, type: 'deposit' | 'withdraw') => {
    setContribModal({ goal, type });
    setContribAmountText('');
    setContribWalletId(db.wallets[0]?.id ?? '');
    setContribDate(getTodayISO());
    setContribNote('');
    setContribError('');
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const targetAmount = parseSafeRupiah(targetAmountText);
    if (!name.trim()) {
      setFormError('Nama target tabungan wajib diisi.');
      return;
    }
    if (targetAmount <= 0) {
      setFormError('Nominal target harus lebih besar dari 0.');
      return;
    }

    if (editing) {
      updateSavingsGoal(editing.id, {
        name: name.trim(),
        targetAmount,
        targetDate: targetDate || undefined,
        description: description.trim() || undefined,
        color,
      });
      notify({ type: 'success', title: 'Target tabungan diperbarui' });
    } else {
      addSavingsGoal({
        name: name.trim(),
        targetAmount,
        targetDate: targetDate || undefined,
        description: description.trim() || undefined,
        color,
        icon: 'PiggyBank',
      });
      notify({ type: 'success', title: 'Target tabungan dibuat' });
    }
    setFormOpen(false);
  };

  const handleContributeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contribModal) return;
    setContribError('');
    const amt = parseSafeRupiah(contribAmountText);
    if (amt <= 0) {
      setContribError('Nominal wajib lebih besar dari 0.');
      return;
    }
    if (!contribWalletId) {
      setContribError('Pilih dompet terlebih dahulu.');
      return;
    }

    recordSavingsContribution({
      goalId: contribModal.goal.id,
      walletId: contribWalletId,
      type: contribModal.type,
      amount: amt,
      date: contribDate,
      note: contribNote.trim() || undefined,
    });
    notify({
      type: 'success',
      title:
        contribModal.type === 'deposit'
          ? 'Dana dialokasikan ke tabungan'
          : 'Dana tabungan dikembalikan ke dompet',
      description: 'Saldo dompet telah disesuaikan (tidak dihitung sebagai pengeluaran konsumtif).',
    });
    setContribModal(null);
  };

  const goalHistory = useMemo(() => {
    if (!historyGoal) return [];
    return db.savingsContributions.filter((c) => c.goalId === historyGoal.id);
  }, [db.savingsContributions, historyGoal]);

  return (
    <div className="space-y-6 animate-fade-in">
      <AppHeader
        title="Target Tabungan"
        subtitle="Sisihkan dana dari dompet tanpa mengacaukan laporan pengeluaran"
        action={
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-xs font-semibold ios-press"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
            <span>Tambah Target</span>
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard
          label="Dana Terkumpul"
          value={formatCurrency(totals.totalSaved, {
            currency: db.profile.currency,
            numberFormat: db.profile.numberFormat,
            hide: db.profile.hideBalance,
          })}
          accentColor="var(--success)"
        />
        <SummaryCard
          label="Total Target"
          value={formatCurrency(totals.totalTarget, {
            currency: db.profile.currency,
            numberFormat: db.profile.numberFormat,
            hide: db.profile.hideBalance,
          })}
        />
        <SummaryCard
          label="Sisa Dibutuhkan"
          value={formatCurrency(totals.remaining, {
            currency: db.profile.currency,
            numberFormat: db.profile.numberFormat,
            hide: db.profile.hideBalance,
          })}
        />
        <SummaryCard label="Progres Keseluruhan" value={`${totals.pct}%`} />
      </div>

      {db.savingsGoals.length === 0 ? (
        <EmptyState
          icon={<PiggyBank className="w-6 h-6 text-[var(--accent-blue)]" />}
          title="Belum ada target tabungan"
          description="Buat target seperti Dana Darurat, Laptop Baru, atau Liburan dan pantau progresnya."
          action={
            <button
              type="button"
              onClick={openAdd}
              className="px-4 py-2.5 rounded-xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-xs font-semibold ios-press"
            >
              Buat Target Pertama
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {db.savingsGoals.map((goal) => (
            <SavingsCard
              key={goal.id}
              goal={goal}
              onContribute={(type) => openContribute(goal, type)}
              onEdit={() => openEdit(goal)}
              onDelete={() => setDeleteId(goal.id)}
              onHistory={() => setHistoryGoal(goal)}
            />
          ))}
        </div>
      )}

      {/* Goal Modal */}
      <ModalSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Target Tabungan' : 'Target Tabungan Baru'}
      >
        <form onSubmit={handleSaveGoal} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Nama Target
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Dana Darurat"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Target Nominal (Rp)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={targetAmountText}
                onChange={(e) => setTargetAmountText(formatInputRupiah(e.target.value))}
                placeholder="10.000.000"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm tabular-nums bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Tanggal Target (Opsional)
              </label>
              <input
                type="date"
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Deskripsi (Opsional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Catatan tujuan tabungan"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Warna
            </label>
            <div className="flex items-center gap-2">
              {WALLET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-7 h-7 rounded-full transition-transform ${
                    color === c ? 'scale-110 ring-2 ring-white/80' : 'opacity-75'
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>

          {formError && (
            <p className="text-xs text-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2 rounded-xl">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-sm font-semibold ios-press"
          >
            {editing ? 'Simpan Perubahan' : 'Buat Target'}
          </button>
        </form>
      </ModalSheet>

      {/* Contribution Modal */}
      <ModalSheet
        open={Boolean(contribModal)}
        onClose={() => setContribModal(null)}
        title={
          contribModal?.type === 'deposit'
            ? `Tambah Dana · ${contribModal.goal.name}`
            : `Koreksi / Tarik Dana · ${contribModal?.goal.name ?? ''}`
        }
        subtitle="Alokasi dana terhubung ke dompet tanpa dihitung sebagai pengeluaran konsumtif"
      >
        {db.wallets.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)] py-4">
            Buat dompet terlebih dahulu untuk mengalokasikan dana tabungan.
          </p>
        ) : (
          <form onSubmit={handleContributeSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Nominal (Rp)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={contribAmountText}
                onChange={(e) => setContribAmountText(formatInputRupiah(e.target.value))}
                placeholder="500.000"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm tabular-nums bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                {contribModal?.type === 'deposit' ? 'Ambil dari Dompet' : 'Kembalikan ke Dompet'}
              </label>
              <GlassSelect
                value={contribWalletId}
                onChange={setContribWalletId}
                ariaLabel="Dompet kontribusi"
                options={db.wallets.map((w) => ({ value: w.id, label: w.name }))}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Tanggal
                </label>
                <input
                  type="date"
                  value={contribDate}
                  onChange={(e) => setContribDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Catatan
                </label>
                <input
                  type="text"
                  value={contribNote}
                  onChange={(e) => setContribNote(e.target.value)}
                  placeholder="Sisihan gaji"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
                />
              </div>
            </div>

            {contribError && (
              <p className="text-xs text-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2 rounded-xl">
                {contribError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-sm font-semibold ios-press"
            >
              {contribModal?.type === 'deposit' ? 'Simpan Kontribusi' : 'Simpan Koreksi'}
            </button>
          </form>
        )}
      </ModalSheet>

      {/* History Modal */}
      <ModalSheet
        open={Boolean(historyGoal)}
        onClose={() => setHistoryGoal(null)}
        title={`Riwayat · ${historyGoal?.name ?? ''}`}
      >
        {goalHistory.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)] py-6 text-center">
            Belum ada riwayat kontribusi.
          </p>
        ) : (
          <div className="divide-y divide-[var(--glass-border-subtle)]">
            {goalHistory.map((c) => {
              const w = db.wallets.find((wal) => wal.id === c.walletId);
              return (
                <div key={c.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-medium text-[var(--text-primary)]">
                      {c.type === 'deposit' ? 'Setoran' : 'Koreksi / Tarik'}
                      {c.note ? ` · ${c.note}` : ''}
                    </p>
                    <p className="text-[var(--text-secondary)] mt-0.5">
                      {formatDate(c.date, db.profile.dateFormat)} · {w?.name ?? 'Dompet'}
                    </p>
                  </div>
                  <span
                    className="font-semibold tabular-nums"
                    style={{ color: c.type === 'deposit' ? 'var(--success)' : 'var(--danger)' }}
                  >
                    {c.type === 'deposit' ? '+' : '-'}
                    {formatCurrency(c.amount, {
                      currency: db.profile.currency,
                      numberFormat: db.profile.numberFormat,
                    })}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </ModalSheet>

      <ConfirmDialog
        open={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) {
            deleteSavingsGoal(deleteId);
            notify({ type: 'success', title: 'Target tabungan dihapus' });
          }
        }}
        title="Hapus Target Tabungan?"
        description="Target tabungan dan riwayat kontribusinya akan dihapus, dan saldo dompet akan disesuaikan."
        confirmLabel="Hapus"
      />
    </div>
  );
};
