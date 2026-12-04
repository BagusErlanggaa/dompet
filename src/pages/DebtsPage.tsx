import React, { useMemo, useState } from 'react';
import { HandCoins, Plus } from 'lucide-react';
import { SummaryCard } from '../components/dashboard/SummaryCard';
import { DebtCard } from '../components/debts/DebtCard';
import { AppHeader } from '../components/layout/AppHeader';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DateFilter } from '../components/ui/DateFilter';
import { EmptyState } from '../components/ui/EmptyState';
import { GlassSelect } from '../components/ui/GlassSelect';
import { ModalSheet } from '../components/ui/ModalSheet';
import { useDompet } from '../context/DompetContext';
import type { Debt, DebtType } from '../types/finance';
import {
  formatCurrency,
  formatDate,
  formatInputRupiah,
  getTodayISO,
  parseSafeRupiah,
} from '../utils/formatters';

export const DebtsPage: React.FC = () => {
  const { db, addDebt, updateDebt, deleteDebt, recordDebtPayment, notify } = useDompet();

  const [filterType, setFilterType] = useState<'all' | DebtType>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Debt | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [payTarget, setPayTarget] = useState<Debt | null>(null);
  const [historyTarget, setHistoryTarget] = useState<Debt | null>(null);

  // Add/Edit form
  const [personName, setPersonName] = useState('');
  const [type, setType] = useState<DebtType>('debt');
  const [amountText, setAmountText] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [dueDate, setDueDate] = useState('');
  const [description, setDescription] = useState('');
  const [formError, setFormError] = useState('');

  // Payment form
  const [payAmountText, setPayAmountText] = useState('');
  const [payWalletId, setPayWalletId] = useState(db.wallets[0]?.id ?? '');
  const [payDate, setPayDate] = useState(getTodayISO());
  const [payNote, setPayNote] = useState('');
  const [payError, setPayError] = useState('');

  const summary = useMemo(() => {
    const activeDebts = db.debts.filter((d) => d.type === 'debt' && d.status !== 'paid');
    const activeReceivables = db.debts.filter(
      (d) => d.type === 'receivable' && d.status !== 'paid'
    );
    const totalDebt = activeDebts.reduce((s, d) => s + d.remainingAmount, 0);
    const totalReceivable = activeReceivables.reduce((s, d) => s + d.remainingAmount, 0);
    const totalPaid = db.debtPayments.reduce((s, p) => s + p.amount, 0);
    const nearestDue = db.debts
      .filter((d) => d.status !== 'paid' && d.dueDate)
      .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))[0];

    return { totalDebt, totalReceivable, totalPaid, nearestDue };
  }, [db.debts, db.debtPayments]);

  const filteredDebts = useMemo(() => {
    return db.debts
      .filter((d) => (filterType === 'all' ? true : d.type === filterType))
      .sort((a, b) => {
        if (a.status === 'paid' && b.status !== 'paid') return 1;
        if (a.status !== 'paid' && b.status === 'paid') return -1;
        return b.createdAt.localeCompare(a.createdAt);
      });
  }, [db.debts, filterType]);

  const openAdd = () => {
    setEditing(null);
    setPersonName('');
    setType('debt');
    setAmountText('');
    setDate(getTodayISO());
    setDueDate('');
    setDescription('');
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (d: Debt) => {
    setEditing(d);
    setPersonName(d.personName);
    setType(d.type);
    setAmountText(formatInputRupiah(String(d.initialAmount)));
    setDate(d.date);
    setDueDate(d.dueDate ?? '');
    setDescription(d.description ?? '');
    setFormError('');
    setFormOpen(true);
  };

  const openPay = (d: Debt) => {
    setPayTarget(d);
    setPayAmountText(formatInputRupiah(String(d.remainingAmount)));
    setPayWalletId(db.wallets[0]?.id ?? '');
    setPayDate(getTodayISO());
    setPayNote('');
    setPayError('');
  };

  const handleSaveDebt = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const amount = parseSafeRupiah(amountText);
    if (!personName.trim()) {
      setFormError('Nama orang atau pihak wajib diisi.');
      return;
    }
    if (amount <= 0) {
      setFormError('Nominal wajib lebih besar dari 0.');
      return;
    }

    if (editing) {
      const paidSoFar = editing.initialAmount - editing.remainingAmount;
      const newRemaining = Math.max(0, amount - paidSoFar);
      updateDebt(editing.id, {
        personName: personName.trim(),
        type,
        initialAmount: amount,
        remainingAmount: newRemaining,
        status: newRemaining === 0 ? 'paid' : paidSoFar > 0 ? 'partial' : 'unpaid',
        date,
        dueDate: dueDate || undefined,
        description: description.trim() || undefined,
      });
      notify({ type: 'success', title: 'Catatan diperbarui' });
    } else {
      addDebt({
        personName: personName.trim(),
        type,
        initialAmount: amount,
        date,
        dueDate: dueDate || undefined,
        description: description.trim() || undefined,
      });
      notify({ type: 'success', title: 'Catatan ditambahkan' });
    }
    setFormOpen(false);
  };

  const handlePaySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    setPayError('');
    const amt = parseSafeRupiah(payAmountText);
    if (amt <= 0) {
      setPayError('Nominal pembayaran harus lebih besar dari 0.');
      return;
    }
    if (!payWalletId) {
      setPayError('Pilih dompet terlebih dahulu.');
      return;
    }

    recordDebtPayment({
      debtId: payTarget.id,
      walletId: payWalletId,
      amount: amt,
      date: payDate,
      note: payNote.trim() || undefined,
    });
    notify({
      type: 'success',
      title: payTarget.type === 'debt' ? 'Pembayaran utang dicatat' : 'Penerimaan piutang dicatat',
      description: 'Saldo dompet telah diperbarui.',
    });
    setPayTarget(null);
  };

  const historyPayments = useMemo(() => {
    if (!historyTarget) return [];
    return db.debtPayments.filter((p) => p.debtId === historyTarget.id);
  }, [db.debtPayments, historyTarget]);

  return (
    <div className="space-y-6 animate-fade-in">
      <AppHeader
        title="Utang & Piutang"
        subtitle="Pantau kewajiban dan pinjaman yang terhubung ke dompet"
        action={
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-xs font-semibold ios-press"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
            <span>Tambah Catatan</span>
          </button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <SummaryCard
          label="Utang Belum Dibayar"
          value={formatCurrency(summary.totalDebt, {
            currency: db.profile.currency,
            numberFormat: db.profile.numberFormat,
            hide: db.profile.hideBalance,
          })}
          accentColor="var(--danger)"
        />
        <SummaryCard
          label="Piutang Aktif"
          value={formatCurrency(summary.totalReceivable, {
            currency: db.profile.currency,
            numberFormat: db.profile.numberFormat,
            hide: db.profile.hideBalance,
          })}
          accentColor="var(--success)"
        />
        <SummaryCard
          label="Total Terbayar"
          value={formatCurrency(summary.totalPaid, {
            currency: db.profile.currency,
            numberFormat: db.profile.numberFormat,
            hide: db.profile.hideBalance,
          })}
        />
        <SummaryCard
          label="Jatuh Tempo Terdekat"
          value={
            summary.nearestDue?.dueDate
              ? formatDate(summary.nearestDue.dueDate, db.profile.dateFormat)
              : '-'
          }
          sublabel={summary.nearestDue?.personName ?? 'Tidak ada tenggat'}
        />
      </div>

      <DateFilter
        value={filterType}
        onChange={(v) => setFilterType(v as 'all' | DebtType)}
        options={[
          { value: 'all', label: 'Semua' },
          { value: 'debt', label: 'Utang' },
          { value: 'receivable', label: 'Piutang' },
        ]}
      />

      {filteredDebts.length === 0 ? (
        <EmptyState
          icon={<HandCoins className="w-6 h-6 text-[var(--accent-blue)]" />}
          title="Belum ada catatan utang atau piutang"
          description="Catat utang atau piutang Anda agar pembayaran dan pelunasannya tercatat rapi ke saldo dompet."
          action={
            <button
              type="button"
              onClick={openAdd}
              className="px-4 py-2.5 rounded-xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-xs font-semibold ios-press"
            >
              Tambah Catatan
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDebts.map((debt) => (
            <DebtCard
              key={debt.id}
              debt={debt}
              onPay={() => openPay(debt)}
              onEdit={() => openEdit(debt)}
              onDelete={() => setDeleteId(debt.id)}
              onViewHistory={() => setHistoryTarget(debt)}
            />
          ))}
        </div>
      )}

      {/* Add/Edit Modal */}
      <ModalSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Catatan' : 'Catatan Utang / Piutang'}
      >
        <form onSubmit={handleSaveDebt} className="space-y-4">
          <div className="grid grid-cols-2 p-1 rounded-2xl bg-[var(--bg-tertiary)] border border-[var(--glass-border-subtle)]">
            {(['debt', 'receivable'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setType(t)}
                className={`py-2 rounded-xl text-xs font-semibold transition-all ${
                  type === t
                    ? 'bg-[var(--bg-secondary)] text-[var(--text-primary)] shadow-sm'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {t === 'debt' ? 'Utang (Harus Dibayar)' : 'Piutang (Akan Diterima)'}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Nama Orang / Pihak
            </label>
            <input
              type="text"
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              placeholder="Contoh: Budi Santoso"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Nominal (Rp)
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={amountText}
              onChange={(e) => setAmountText(formatInputRupiah(e.target.value))}
              placeholder="500.000"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm tabular-nums bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Tanggal
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Jatuh Tempo (Opsional)
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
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
              placeholder="Catatan tambahan"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
            />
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
            {editing ? 'Simpan Perubahan' : 'Simpan Catatan'}
          </button>
        </form>
      </ModalSheet>

      {/* Payment Modal */}
      <ModalSheet
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title={payTarget?.type === 'debt' ? 'Bayar Utang' : 'Terima Piutang'}
        subtitle={
          payTarget
            ? `${payTarget.personName} · Sisa ${formatCurrency(payTarget.remainingAmount)}`
            : undefined
        }
      >
        {db.wallets.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)] py-4">
            Buat dompet terlebih dahulu untuk mencatat pembayaran ke saldo dompet.
          </p>
        ) : (
          <form onSubmit={handlePaySubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Nominal Pembayaran (Sebagian / Lunas)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={payAmountText}
                onChange={(e) => setPayAmountText(formatInputRupiah(e.target.value))}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm tabular-nums bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Dompet
              </label>
              <GlassSelect
                value={payWalletId}
                onChange={setPayWalletId}
                ariaLabel="Dompet pembayaran"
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
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Catatan
                </label>
                <input
                  type="text"
                  value={payNote}
                  onChange={(e) => setPayNote(e.target.value)}
                  placeholder="Cicilan 1"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
                />
              </div>
            </div>

            {payError && (
              <p className="text-xs text-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2 rounded-xl">
                {payError}
              </p>
            )}

            <button
              type="submit"
              className="w-full py-3 rounded-2xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-sm font-semibold ios-press"
            >
              Catat Pembayaran
            </button>
          </form>
        )}
      </ModalSheet>

      {/* History Modal */}
      <ModalSheet
        open={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        title={`Riwayat · ${historyTarget?.personName ?? ''}`}
      >
        {historyPayments.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)] py-6 text-center">
            Belum ada riwayat pembayaran untuk catatan ini.
          </p>
        ) : (
          <div className="divide-y divide-[var(--glass-border-subtle)]">
            {historyPayments.map((p) => {
              const w = db.wallets.find((wal) => wal.id === p.walletId);
              return (
                <div key={p.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-medium text-[var(--text-primary)]">
                      {p.note || 'Pembayaran'}
                    </p>
                    <p className="text-[var(--text-secondary)] mt-0.5">
                      {formatDate(p.date, db.profile.dateFormat)} · {w?.name ?? 'Dompet'}
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums text-[var(--text-primary)]">
                    {formatCurrency(p.amount, {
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
            deleteDebt(deleteId);
            notify({ type: 'success', title: 'Catatan dihapus' });
          }
        }}
        title="Hapus Catatan Ini?"
        description="Catatan utang/piutang dan riwayat pembayarannya akan dihapus."
        confirmLabel="Hapus"
      />
    </div>
  );
};
