import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Plus, Wallet as WalletIcon } from 'lucide-react';
import { AppHeader } from '../components/layout/AppHeader';
import { TransactionList } from '../components/transactions/TransactionList';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { GlassSelect } from '../components/ui/GlassSelect';
import { ModalSheet } from '../components/ui/ModalSheet';
import { WalletCard } from '../components/wallets/WalletCard';
import { WALLET_COLORS, WALLET_PRESETS, WALLET_TYPES } from '../constants/wallets';
import { useDompet } from '../context/DompetContext';
import type { Wallet, WalletType } from '../types/finance';
import { formatCurrency, formatInputRupiah, parseSafeRupiah } from '../utils/formatters';

export const WalletsPage: React.FC = () => {
  const {
    db,
    totalBalance,
    getWalletBalance,
    addWallet,
    updateWallet,
    deleteWallet,
    openTransactionSheet,
    notify,
  } = useDompet();

  const [selectedWalletId, setSelectedWalletId] = useState<string | null>(
    db.wallets[0]?.id ?? null
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Wallet | null>(null);

  // Form state
  const [name, setName] = useState('');
  const [type, setType] = useState<WalletType>('bank');
  const [initialBalanceText, setInitialBalanceText] = useState('');
  const [color, setColor] = useState(WALLET_COLORS[0]);
  const [icon, setIcon] = useState('Landmark');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');

  const openAddModal = () => {
    setEditingWallet(null);
    setName('');
    setType('bank');
    setInitialBalanceText('');
    setColor(WALLET_COLORS[0]);
    setIcon('Landmark');
    setNote('');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (wallet: Wallet) => {
    setEditingWallet(wallet);
    setName(wallet.name);
    setType(wallet.type);
    setInitialBalanceText(formatInputRupiah(String(wallet.initialBalance)));
    setColor(wallet.color);
    setIcon(wallet.icon);
    setNote(wallet.note ?? '');
    setFormError('');
    setModalOpen(true);
  };

  const applyPreset = (preset: (typeof WALLET_PRESETS)[number]) => {
    setName(preset.name);
    setType(preset.type);
    setColor(preset.color);
    setIcon(preset.icon);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!name.trim()) {
      setFormError('Nama dompet wajib diisi.');
      return;
    }
    const initialBalance = parseSafeRupiah(initialBalanceText);

    if (editingWallet) {
      updateWallet(editingWallet.id, {
        name: name.trim(),
        type,
        initialBalance,
        color,
        icon,
        note: note.trim() || undefined,
      });
      notify({ type: 'success', title: 'Dompet diperbarui' });
    } else {
      const created = addWallet({
        name: name.trim(),
        type,
        initialBalance,
        color,
        icon,
        note: note.trim() || undefined,
      });
      setSelectedWalletId(created.id);
      notify({ type: 'success', title: 'Dompet ditambahkan' });
    }
    setModalOpen(false);
  };

  const activeWallet = useMemo(
    () => db.wallets.find((w) => w.id === selectedWalletId) ?? db.wallets[0] ?? null,
    [db.wallets, selectedWalletId]
  );

  const walletTransactions = useMemo(() => {
    if (!activeWallet) return [];
    return db.transactions
      .filter(
        (tx) =>
          tx.walletId === activeWallet.id || tx.destinationWalletId === activeWallet.id
      )
      .sort((a, b) => (b.date !== a.date ? b.date.localeCompare(a.date) : b.createdAt.localeCompare(a.createdAt)));
  }, [db.transactions, activeWallet]);

  const deleteImpactCount = useMemo(() => {
    if (!deleteTarget) return 0;
    return db.transactions.filter(
      (tx) => tx.walletId === deleteTarget.id || tx.destinationWalletId === deleteTarget.id
    ).length;
  }, [db.transactions, deleteTarget]);

  return (
    <div className="space-y-6 animate-fade-in">
      <AppHeader
        title="Dompet"
        subtitle="Kelola sumber dana dan saldo rekening Anda"
        action={
          <div className="flex items-center gap-2">
            {db.wallets.length >= 2 && (
              <button
                type="button"
                onClick={() => openTransactionSheet({ defaultType: 'transfer' })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] ios-press"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>Transfer</span>
              </button>
            )}
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-xs font-semibold ios-press"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
              <span>Tambah Dompet</span>
            </button>
          </div>
        }
      />

      {db.wallets.length === 0 ? (
        <EmptyState
          icon={<WalletIcon className="w-6 h-6 text-[var(--accent-blue)]" />}
          title="Belum ada dompet"
          description="Tambahkan dompet seperti Cash, Bank BCA, DANA, atau GoPay untuk mulai melacak saldo secara akurat."
          action={
            <button
              type="button"
              onClick={openAddModal}
              className="px-4 py-2.5 rounded-xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-xs font-semibold ios-press"
            >
              Tambah Dompet Pertama
            </button>
          }
        />
      ) : (
        <>
          <div className="elevated-panel rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs text-[var(--text-secondary)]">Total Saldo Semua Dompet</p>
              <p className="text-2xl sm:text-3xl font-semibold tabular-nums text-[var(--text-primary)] mt-1">
                {formatCurrency(totalBalance, {
                  currency: db.profile.currency,
                  numberFormat: db.profile.numberFormat,
                  hide: db.profile.hideBalance,
                })}
              </p>
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              {db.wallets.length} dompet aktif
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {db.wallets.map((wallet) => (
              <WalletCard
                key={wallet.id}
                wallet={wallet}
                balance={getWalletBalance(wallet.id)}
                selected={activeWallet?.id === wallet.id}
                onSelect={() => setSelectedWalletId(wallet.id)}
                onEdit={() => openEditModal(wallet)}
                onDelete={() => setDeleteTarget(wallet)}
              />
            ))}
          </div>

          {activeWallet && (
            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                    Riwayat {activeWallet.name}
                  </h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Saldo awal:{' '}
                    <span className="tabular-nums">
                      {formatCurrency(activeWallet.initialBalance, {
                        currency: db.profile.currency,
                        numberFormat: db.profile.numberFormat,
                        hide: db.profile.hideBalance,
                      })}
                    </span>
                    {activeWallet.note ? ` · ${activeWallet.note}` : ''}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    openTransactionSheet({
                      defaultType: 'expense',
                      defaultWalletId: activeWallet.id,
                    })
                  }
                  className="text-xs font-medium text-[var(--accent-blue)] hover:underline"
                >
                  + Catat di {activeWallet.name}
                </button>
              </div>

              {walletTransactions.length === 0 ? (
                <EmptyState
                  icon={<ArrowLeftRight className="w-5 h-5" />}
                  title={`Belum ada transaksi di ${activeWallet.name}`}
                  description="Transaksi pemasukan, pengeluaran, dan transfer untuk dompet ini akan muncul di sini."
                />
              ) : (
                <TransactionList
                  transactions={walletTransactions}
                  onSelect={(tx) => openTransactionSheet({ editingTransaction: tx })}
                />
              )}
            </div>
          )}
        </>
      )}

      {/* Add/Edit Wallet Modal */}
      <ModalSheet
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingWallet ? 'Edit Dompet' : 'Tambah Dompet Baru'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {!editingWallet && (
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Pilih Cepat
              </label>
              <div className="flex flex-wrap gap-1.5">
                {WALLET_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => applyPreset(preset)}
                    className="px-2.5 py-1 rounded-lg text-xs bg-[var(--bg-tertiary)] text-[var(--text-primary)] hover:bg-[var(--accent-blue-soft)] hover:text-[var(--accent-blue)] transition-colors"
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Nama Dompet
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Bank BCA"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-blue)]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Jenis Dompet
              </label>
              <GlassSelect
                value={type}
                onChange={(val) => {
                  const v = val as WalletType;
                  setType(v);
                  const found = WALLET_TYPES.find((t) => t.value === v);
                  if (found) setIcon(found.defaultIcon);
                }}
                ariaLabel="Jenis Dompet"
                options={WALLET_TYPES.map((t) => ({ value: t.value, label: t.label }))}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Saldo Awal (Rp)
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={initialBalanceText}
                onChange={(e) => setInitialBalanceText(formatInputRupiah(e.target.value))}
                placeholder="0"
                className="w-full px-3.5 py-2.5 rounded-xl text-sm tabular-nums bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-blue)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Warna Aksen
            </label>
            <div className="flex items-center gap-2">
              {WALLET_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-7 h-7 rounded-full transition-transform ${
                    color === c ? 'scale-110 ring-2 ring-white/80' : 'opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Pilih warna ${c}`}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
              Catatan (Opsional)
            </label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Rekening operasional harian"
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
            />
          </div>

          {formError && (
            <p className="text-xs font-medium text-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2 rounded-xl">
              {formError}
            </p>
          )}

          <button
            type="submit"
            className="w-full py-3 rounded-2xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-sm font-semibold hover:opacity-95 ios-press"
          >
            {editingWallet ? 'Simpan Perubahan' : 'Buat Dompet'}
          </button>
        </form>
      </ModalSheet>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            deleteWallet(deleteTarget.id);
            notify({ type: 'success', title: `Dompet ${deleteTarget.name} dihapus` });
          }
        }}
        title={`Hapus Dompet ${deleteTarget?.name ?? ''}?`}
        description={
          deleteImpactCount > 0
            ? `Dompet ini memiliki ${deleteImpactCount} transaksi terkait. Menghapus dompet ini juga akan menghapus transaksi yang terhubung dan memengaruhi total saldo Anda.`
            : 'Dompet ini akan dihapus secara permanen dari penyimpanan lokal.'
        }
        confirmLabel="Hapus Dompet"
      />
    </div>
  );
};
