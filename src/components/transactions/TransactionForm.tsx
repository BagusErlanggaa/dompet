import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Paperclip, Trash2, Wallet as WalletIcon } from 'lucide-react';
import { useDompet } from '../../context/DompetContext';
import type { Attachment, TransactionType } from '../../types/finance';
import { cn } from '../../utils/cn';
import { formatCurrency, formatInputRupiah, getTodayISO, parseSafeRupiah } from '../../utils/formatters';
import { generateId } from '../../utils/id';
import { GlassSelect } from '../ui/GlassSelect';
import { ModalSheet } from '../ui/ModalSheet';

export const TransactionForm: React.FC = () => {
  const {
    db,
    transactionSheet,
    closeTransactionSheet,
    addTransaction,
    updateTransaction,
    getWalletBalance,
    notify,
  } = useDompet();

  const editing = transactionSheet.editingTransaction;

  const [type, setType] = useState<TransactionType>('expense');
  const [amountText, setAmountText] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [walletId, setWalletId] = useState('');
  const [destinationWalletId, setDestinationWalletId] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [note, setNote] = useState('');
  const [attachment, setAttachment] = useState<Attachment | undefined>(undefined);
  const [error, setError] = useState('');

  const filteredCategories = useMemo(
    () => db.categories.filter((c) => c.type === (type === 'income' ? 'income' : 'expense')),
    [db.categories, type]
  );

  useEffect(() => {
    if (!transactionSheet.open) return;
    setError('');
    if (editing) {
      setType(editing.type);
      setAmountText(formatInputRupiah(String(editing.amount)));
      setCategoryId(editing.categoryId ?? '');
      setWalletId(editing.walletId);
      setDestinationWalletId(editing.destinationWalletId ?? '');
      setDate(editing.date);
      setNote(editing.note ?? '');
      setAttachment(editing.attachment);
    } else {
      const initialType = transactionSheet.defaultType ?? 'expense';
      setType(initialType);
      setAmountText('');
      const firstCat = db.categories.find(
        (c) => c.type === (initialType === 'income' ? 'income' : 'expense')
      );
      setCategoryId(firstCat?.id ?? '');
      const defaultW = transactionSheet.defaultWalletId || db.wallets[0]?.id || '';
      setWalletId(defaultW);
      const secondW = db.wallets.find((w) => w.id !== defaultW)?.id || '';
      setDestinationWalletId(secondW);
      setDate(getTodayISO());
      setNote('');
      setAttachment(undefined);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transactionSheet.open, transactionSheet.defaultType, transactionSheet.defaultWalletId, editing]);

  // Keep category aligned when switching between income and expense
  useEffect(() => {
    if (type === 'transfer') return;
    const valid = filteredCategories.some((c) => c.id === categoryId);
    if (!valid && filteredCategories.length > 0) {
      setCategoryId(filteredCategories[0].id);
    }
  }, [type, filteredCategories, categoryId]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024 * 1.5) {
      setError('Ukuran lampiran maksimal 1.5 MB untuk penyimpanan lokal.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setAttachment({
          id: generateId('att'),
          name: file.name,
          mimeType: file.type,
          size: file.size,
          dataUrl: reader.result,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const amount = parseSafeRupiah(amountText);
    if (amount <= 0) {
      setError('Nominal wajib lebih besar dari 0.');
      return;
    }
    if (!walletId) {
      setError('Pilih dompet terlebih dahulu.');
      return;
    }
    if (type !== 'transfer' && !categoryId) {
      setError('Pilih kategori transaksi.');
      return;
    }
    if (type === 'transfer') {
      if (!destinationWalletId) {
        setError('Pilih dompet tujuan transfer.');
        return;
      }
      if (walletId === destinationWalletId) {
        setError('Dompet asal dan dompet tujuan tidak boleh sama.');
        return;
      }
    }
    if (!date || Number.isNaN(Date.parse(`${date}T00:00:00`))) {
      setError('Tanggal transaksi tidak valid.');
      return;
    }

    const payload = {
      type,
      amount,
      categoryId: type === 'transfer' ? undefined : categoryId,
      walletId,
      destinationWalletId: type === 'transfer' ? destinationWalletId : undefined,
      date,
      note: note.trim() || undefined,
      attachment: type === 'transfer' ? undefined : attachment,
    };

    if (editing) {
      updateTransaction(editing.id, payload);
      notify({
        type: 'success',
        title: 'Transaksi diperbarui',
        description: `${formatCurrency(amount)} berhasil disimpan.`,
      });
    } else {
      addTransaction(payload);
      notify({
        type: 'success',
        title: 'Transaksi dicatat',
        description: `${formatCurrency(amount)} berhasil ditambahkan.`,
      });
    }
    closeTransactionSheet();
  };

  const hasWallets = db.wallets.length > 0;

  return (
    <ModalSheet
      open={transactionSheet.open}
      onClose={closeTransactionSheet}
      title={editing ? 'Edit Transaksi' : 'Transaksi Baru'}
      subtitle="Catat pemasukan, pengeluaran, atau transfer antar-dompet"
    >
      {!hasWallets ? (
        <div className="py-6 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[var(--accent-blue-soft)] text-[var(--accent-blue)] flex items-center justify-center mx-auto mb-3">
            <WalletIcon className="w-6 h-6" strokeWidth={1.75} />
          </div>
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Belum ada dompet
          </h3>
          <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-xs mx-auto">
            Buat dompet pertama Anda (misalnya Cash, Bank BCA, atau GoPay) sebelum mencatat transaksi.
          </p>
          <Link
            to="/dompet"
            onClick={closeTransactionSheet}
            className="inline-flex items-center justify-center mt-4 px-4 py-2.5 rounded-xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-xs font-semibold ios-press"
          >
            Buat Dompet Pertama
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* iOS Segmented Control */}
          <div className="grid grid-cols-3 p-1 rounded-2xl bg-[var(--bg-tertiary)] border border-[var(--glass-border-subtle)]">
            {(
              [
                { value: 'expense', label: 'Pengeluaran' },
                { value: 'income', label: 'Pemasukan' },
                { value: 'transfer', label: 'Transfer' },
              ] as const
            ).map((item) => {
              const active = type === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setType(item.value)}
                  className={cn(
                    'py-2 rounded-xl text-xs font-semibold transition-all ios-press',
                    active
                      ? 'bg-[var(--bg-secondary)] text-[var(--text-primary)] shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  )}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* Prominent Nominal Input */}
          <div className="p-4 rounded-2xl bg-[var(--bg-tertiary)] border border-[var(--glass-border-subtle)]">
            <label className="block text-[11px] font-medium text-[var(--text-secondary)] uppercase tracking-wider mb-1">
              Nominal
            </label>
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-medium text-[var(--text-secondary)]">Rp</span>
              <input
                type="text"
                inputMode="numeric"
                value={amountText}
                onChange={(e) => setAmountText(formatInputRupiah(e.target.value))}
                placeholder="0"
                autoFocus
                className="w-full bg-transparent text-3xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
              />
            </div>
          </div>

          {/* Category Selector */}
          {type !== 'transfer' && (
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Kategori
              </label>
              <GlassSelect
                value={categoryId}
                onChange={setCategoryId}
                ariaLabel="Kategori"
                options={filteredCategories.map((cat) => ({
                  value: cat.id,
                  label: cat.name,
                }))}
              />
            </div>
          )}

          {/* Wallet Selector(s) */}
          <div className={cn('grid gap-3', type === 'transfer' ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1')}>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                {type === 'income' ? 'Dompet Tujuan' : 'Dompet Sumber'}
              </label>
              <GlassSelect
                value={walletId}
                onChange={setWalletId}
                ariaLabel={type === 'income' ? 'Dompet Tujuan' : 'Dompet Sumber'}
                options={db.wallets.map((w) => ({
                  value: w.id,
                  label: `${w.name} (${formatCurrency(getWalletBalance(w.id), {
                    currency: db.profile.currency,
                    numberFormat: db.profile.numberFormat,
                    hide: db.profile.hideBalance,
                  })})`,
                }))}
              />
            </div>

            {type === 'transfer' && (
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Dompet Tujuan
                </label>
                <GlassSelect
                  value={destinationWalletId}
                  onChange={setDestinationWalletId}
                  placeholder="Pilih dompet tujuan"
                  ariaLabel="Dompet Tujuan"
                  options={db.wallets.map((w) => ({
                    value: w.id,
                    disabled: w.id === walletId,
                    label: `${w.name} (${formatCurrency(getWalletBalance(w.id), {
                      currency: db.profile.currency,
                      numberFormat: db.profile.numberFormat,
                      hide: db.profile.hideBalance,
                    })})`,
                  }))}
                />
              </div>
            )}
          </div>

          {/* Date & Note */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Tanggal
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-blue)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Catatan (Opsional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Contoh: Makan siang"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-blue)]"
              />
            </div>
          </div>

          {/* Optional Attachment */}
          {type !== 'transfer' && (
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Lampiran (Opsional)
              </label>
              {attachment ? (
                <div className="flex items-center justify-between px-3.5 py-2 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--glass-border-subtle)]">
                  <span className="text-xs text-[var(--text-primary)] truncate pr-2">
                    {attachment.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setAttachment(undefined)}
                    className="text-[var(--danger)] p-1 hover:opacity-80"
                    aria-label="Hapus lampiran"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <label className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--bg-tertiary)] border border-dashed border-[var(--glass-border)] text-xs text-[var(--text-secondary)] cursor-pointer hover:text-[var(--text-primary)] transition-colors">
                  <Paperclip className="w-3.5 h-3.5" />
                  <span>Pilih struk atau gambar (maks. 1.5 MB)</span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          )}

          {error && (
            <p className="text-xs font-medium text-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2 rounded-xl">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-sm font-semibold hover:opacity-90 ios-press shadow-sm"
          >
            {editing ? 'Simpan Perubahan' : 'Simpan Transaksi'}
          </button>
        </form>
      )}
    </ModalSheet>
  );
};
