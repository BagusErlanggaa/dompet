import React, { useMemo, useState } from 'react';
import { CalendarClock, History, Plus } from 'lucide-react';
import { BillItem } from '../components/bills/BillItem';
import { AppHeader } from '../components/layout/AppHeader';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DateFilter } from '../components/ui/DateFilter';
import { EmptyState } from '../components/ui/EmptyState';
import { GlassSelect } from '../components/ui/GlassSelect';
import { ModalSheet } from '../components/ui/ModalSheet';
import { useDompet } from '../context/DompetContext';
import type { Bill, BillFrequency } from '../types/finance';
import {
  formatCurrency,
  formatDate,
  formatInputRupiah,
  getTodayISO,
  parseSafeRupiah,
} from '../utils/formatters';

export const BillsPage: React.FC = () => {
  const { db, addBill, updateBill, deleteBill, payBill, notify } = useDompet();
  const [statusFilter, setStatusFilter] = useState<'all' | 'unpaid' | 'paid'>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Bill | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);

  const expenseCategories = useMemo(
    () => db.categories.filter((c) => c.type === 'expense'),
    [db.categories]
  );

  const [name, setName] = useState('');
  const [amountText, setAmountText] = useState('');
  const [categoryId, setCategoryId] = useState('cat-exp-pribadi');
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [frequency, setFrequency] = useState<BillFrequency>('monthly');
  const [walletId, setWalletId] = useState(db.wallets[0]?.id ?? '');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');

  const filteredBills = useMemo(() => {
    return db.bills
      .filter((b) => {
        if (statusFilter === 'unpaid') return b.status !== 'paid';
        if (statusFilter === 'paid') return b.status === 'paid';
        return true;
      })
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [db.bills, statusFilter]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setAmountText('');
    setCategoryId('cat-exp-pribadi');
    setDueDate(getTodayISO());
    setFrequency('monthly');
    setWalletId(db.wallets[0]?.id ?? '');
    setNote('');
    setFormError('');
    setFormOpen(true);
  };

  const openEdit = (bill: Bill) => {
    setEditing(bill);
    setName(bill.name);
    setAmountText(formatInputRupiah(String(bill.amount)));
    setCategoryId(bill.categoryId);
    setDueDate(bill.dueDate);
    setFrequency(bill.frequency);
    setWalletId(bill.walletId);
    setNote(bill.note ?? '');
    setFormError('');
    setFormOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const amount = parseSafeRupiah(amountText);
    if (!name.trim()) {
      setFormError('Nama tagihan wajib diisi.');
      return;
    }
    if (amount <= 0) {
      setFormError('Nominal tagihan harus lebih besar dari 0.');
      return;
    }
    if (!walletId) {
      setFormError('Pilih dompet pembayaran.');
      return;
    }

    if (editing) {
      updateBill(editing.id, {
        name: name.trim(),
        amount,
        categoryId,
        dueDate,
        frequency,
        walletId,
        note: note.trim() || undefined,
      });
      notify({ type: 'success', title: 'Tagihan diperbarui' });
    } else {
      addBill({
        name: name.trim(),
        amount,
        categoryId,
        dueDate,
        frequency,
        walletId,
        note: note.trim() || undefined,
      });
      notify({ type: 'success', title: 'Tagihan ditambahkan' });
    }
    setFormOpen(false);
  };

  const handlePay = (bill: Bill) => {
    if (!bill.walletId && db.wallets.length === 0) {
      notify({
        type: 'error',
        title: 'Dompet belum tersedia',
        description: 'Buat dompet terlebih dahulu untuk membayar tagihan.',
      });
      return;
    }
    const targetWallet = bill.walletId || db.wallets[0]?.id;
    payBill(bill.id, targetWallet, getTodayISO());
    notify({
      type: 'success',
      title: `Tagihan ${bill.name} dibayar`,
      description:
        bill.frequency !== 'once'
          ? 'Transaksi dicatat & jatuh tempo dimajukan ke periode berikutnya.'
          : 'Transaksi pengeluaran otomatis tercatat.',
    });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <AppHeader
        title="Tagihan"
        subtitle="Kelola tagihan rutin dan pengingat jatuh tempo"
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHistoryOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] ios-press"
            >
              <History className="w-3.5 h-3.5" />
              <span>Riwayat</span>
            </button>
            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-xs font-semibold ios-press"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
              <span>Tambah Tagihan</span>
            </button>
          </div>
        }
      />

      <DateFilter
        value={statusFilter}
        onChange={(v) => setStatusFilter(v as 'all' | 'unpaid' | 'paid')}
        options={[
          { value: 'all', label: 'Semua' },
          { value: 'unpaid', label: 'Belum Dibayar' },
          { value: 'paid', label: 'Lunas' },
        ]}
      />

      {filteredBills.length === 0 ? (
        <EmptyState
          icon={<CalendarClock className="w-6 h-6 text-[var(--accent-blue)]" />}
          title="Belum ada tagihan"
          description="Catat tagihan internet, listrik, air, kos, atau langganan aplikasi agar tidak terlewat."
          action={
            <button
              type="button"
              onClick={openAdd}
              className="px-4 py-2.5 rounded-xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-xs font-semibold ios-press"
            >
              Tambah Tagihan
            </button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredBills.map((bill) => (
            <BillItem
              key={bill.id}
              bill={bill}
              onPay={() => handlePay(bill)}
              onEdit={() => openEdit(bill)}
              onDelete={() => setDeleteId(bill.id)}
            />
          ))}
        </div>
      )}

      {/* Add/Edit Bill Modal */}
      <ModalSheet
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit Tagihan' : 'Tagihan Baru'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Nama Tagihan
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Internet Fiber"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Nominal (Rp)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={amountText}
                onChange={(e) => setAmountText(formatInputRupiah(e.target.value))}
                placeholder="350.000"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm tabular-nums bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Frekuensi
              </label>
              <GlassSelect
                value={frequency}
                onChange={(val) => setFrequency(val as BillFrequency)}
                ariaLabel="Frekuensi tagihan"
                options={[
                  { value: 'once', label: 'Sekali' },
                  { value: 'weekly', label: 'Mingguan' },
                  { value: 'monthly', label: 'Bulanan' },
                  { value: 'yearly', label: 'Tahunan' },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Kategori
              </label>
              <GlassSelect
                value={categoryId}
                onChange={setCategoryId}
                ariaLabel="Kategori tagihan"
                options={expenseCategories.map((c) => ({ value: c.id, label: c.name }))}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Jatuh Tempo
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
              Dompet Pembayaran
            </label>
            <GlassSelect
              value={walletId}
              onChange={setWalletId}
              placeholder="Pilih dompet"
              ariaLabel="Dompet Pembayaran"
              options={db.wallets.map((w) => ({ value: w.id, label: w.name }))}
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
            {editing ? 'Simpan Perubahan' : 'Simpan Tagihan'}
          </button>
        </form>
      </ModalSheet>

      {/* Payment History Modal */}
      <ModalSheet
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        title="Riwayat Pembayaran Tagihan"
      >
        {db.billPayments.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)] py-6 text-center">
            Belum ada riwayat pembayaran tagihan.
          </p>
        ) : (
          <div className="divide-y divide-[var(--glass-border-subtle)]">
            {db.billPayments.map((p) => {
              const bill = db.bills.find((b) => b.id === p.billId);
              const wal = db.wallets.find((w) => w.id === p.walletId);
              return (
                <div key={p.id} className="py-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-medium text-[var(--text-primary)]">
                      {bill?.name ?? 'Tagihan'}
                    </p>
                    <p className="text-[var(--text-secondary)] mt-0.5">
                      {formatDate(p.paidAt, db.profile.dateFormat)} · {wal?.name ?? 'Dompet'}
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
            deleteBill(deleteId);
            notify({ type: 'success', title: 'Tagihan dihapus' });
          }
        }}
        title="Hapus Tagihan?"
        description="Tagihan ini akan dihapus dari daftar pengingat Anda."
        confirmLabel="Hapus"
      />
    </div>
  );
};
