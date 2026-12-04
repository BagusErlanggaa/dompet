import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { AppHeader } from '../components/layout/AppHeader';
import { TransactionList } from '../components/transactions/TransactionList';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { GlassSelect } from '../components/ui/GlassSelect';
import { ModalSheet } from '../components/ui/ModalSheet';
import { SearchInput } from '../components/ui/SearchInput';
import { useDompet } from '../context/DompetContext';
import type { Transaction, TransactionType } from '../types/finance';
import { formatCurrency, formatDate } from '../utils/formatters';

const PAGE_SIZE = 15;

export const TransactionsPage: React.FC = () => {
  const { db, openTransactionSheet, deleteTransaction, notify } = useDompet();

  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [walletFilter, setWalletFilter] = useState('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.transactions
      .filter((tx) => {
        if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
        if (categoryFilter !== 'all' && tx.categoryId !== categoryFilter) return false;
        if (
          walletFilter !== 'all' &&
          tx.walletId !== walletFilter &&
          tx.destinationWalletId !== walletFilter
        ) {
          return false;
        }
        if (startDate && tx.date < startDate) return false;
        if (endDate && tx.date > endDate) return false;
        if (q) {
          const catName =
            db.categories.find((c) => c.id === tx.categoryId)?.name.toLowerCase() ?? '';
          const walName =
            db.wallets.find((w) => w.id === tx.walletId)?.name.toLowerCase() ?? '';
          const note = (tx.note ?? '').toLowerCase();
          if (!catName.includes(q) && !walName.includes(q) && !note.includes(q)) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        const cmp =
          a.date !== b.date
            ? a.date.localeCompare(b.date)
            : a.createdAt.localeCompare(b.createdAt);
        return sortOrder === 'newest' ? -cmp : cmp;
      });
  }, [
    db.transactions,
    db.categories,
    db.wallets,
    search,
    typeFilter,
    categoryFilter,
    walletFilter,
    startDate,
    endDate,
    sortOrder,
  ]);

  const visibleTransactions = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  const selectedCategory = selectedTx
    ? db.categories.find((c) => c.id === selectedTx.categoryId)
    : undefined;
  const selectedWallet = selectedTx
    ? db.wallets.find((w) => w.id === selectedTx.walletId)
    : undefined;
  const selectedDestWallet = selectedTx
    ? db.wallets.find((w) => w.id === selectedTx.destinationWalletId)
    : undefined;

  return (
    <div className="space-y-5 animate-fade-in">
      <AppHeader
        title="Transaksi"
        subtitle={`${filtered.length} transaksi tercatat`}
        action={
          <button
            type="button"
            onClick={() => openTransactionSheet({ defaultType: 'expense' })}
            className="hidden lg:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-xs font-semibold ios-press"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.2} />
            <span>Tambah</span>
          </button>
        }
      />

      {/* Search & Filters */}
      <div className="surface-card rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Cari catatan, kategori, dompet..."
            className="sm:col-span-2 lg:col-span-1"
          />

          <GlassSelect
            size="sm"
            value={typeFilter}
            onChange={(val) => setTypeFilter(val as 'all' | TransactionType)}
            ariaLabel="Filter jenis transaksi"
            options={[
              { value: 'all', label: 'Semua Jenis' },
              { value: 'income', label: 'Pemasukan' },
              { value: 'expense', label: 'Pengeluaran' },
              { value: 'transfer', label: 'Transfer' },
            ]}
          />

          <GlassSelect
            size="sm"
            value={walletFilter}
            onChange={setWalletFilter}
            ariaLabel="Filter dompet"
            options={[
              { value: 'all', label: 'Semua Dompet' },
              ...db.wallets.map((w) => ({ value: w.id, label: w.name })),
            ]}
          />

          <GlassSelect
            size="sm"
            value={categoryFilter}
            onChange={setCategoryFilter}
            ariaLabel="Filter kategori"
            options={[
              { value: 'all', label: 'Semua Kategori' },
              ...db.categories.map((c) => ({ value: c.id, label: c.name })),
            ]}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl text-xs bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
              aria-label="Dari tanggal"
            />
            <span className="text-xs text-[var(--text-secondary)]">s/d</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-1.5 rounded-xl text-xs bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
              aria-label="Sampai tanggal"
            />
            {(startDate || endDate || typeFilter !== 'all' || categoryFilter !== 'all' || walletFilter !== 'all' || search) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setTypeFilter('all');
                  setCategoryFilter('all');
                  setWalletFilter('all');
                  setStartDate('');
                  setEndDate('');
                }}
                className="text-xs text-[var(--accent-blue)] hover:underline px-2"
              >
                Reset filter
              </button>
            )}
          </div>

          <div className="w-32">
            <GlassSelect
              size="sm"
              value={sortOrder}
              onChange={(val) => setSortOrder(val as 'newest' | 'oldest')}
              ariaLabel="Urutkan transaksi"
              options={[
                { value: 'newest', label: 'Terbaru' },
                { value: 'oldest', label: 'Terlama' },
              ]}
            />
          </div>
        </div>
      </div>

      {/* Transaction List */}
      {visibleTransactions.length === 0 ? (
        <EmptyState
          icon={<ArrowLeftRight className="w-5 h-5" />}
          title="Tidak ada transaksi ditemukan"
          description="Coba ubah filter pencarian Anda atau tambahkan transaksi baru."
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
        <div className="space-y-4">
          <TransactionList
            transactions={visibleTransactions}
            onSelect={(tx) => setSelectedTx(tx)}
          />
          {hasMore && (
            <div className="flex justify-center">
              <button
                type="button"
                onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                className="px-5 py-2.5 rounded-xl bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] ios-press"
              >
                Muat Lebih Banyak ({filtered.length - visibleCount} tersisa)
              </button>
            </div>
          )}
        </div>
      )}

      {/* Transaction Detail Modal */}
      <ModalSheet
        open={Boolean(selectedTx)}
        onClose={() => setSelectedTx(null)}
        title="Detail Transaksi"
      >
        {selectedTx && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[var(--bg-tertiary)] text-center">
              <span className="text-xs font-medium text-[var(--text-secondary)] uppercase tracking-wider">
                {selectedTx.type === 'income'
                  ? 'Pemasukan'
                  : selectedTx.type === 'expense'
                    ? 'Pengeluaran'
                    : 'Transfer'}
              </span>
              <p className="text-2xl font-semibold tabular-nums text-[var(--text-primary)] mt-1">
                {formatCurrency(selectedTx.amount, {
                  currency: db.profile.currency,
                  numberFormat: db.profile.numberFormat,
                  hide: db.profile.hideBalance,
                })}
              </p>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex justify-between py-1.5 border-b border-[var(--glass-border-subtle)]">
                <span className="text-[var(--text-secondary)]">Tanggal</span>
                <span className="font-medium text-[var(--text-primary)]">
                  {formatDate(selectedTx.date, db.profile.dateFormat)}
                </span>
              </div>
              {selectedTx.type !== 'transfer' && (
                <div className="flex justify-between py-1.5 border-b border-[var(--glass-border-subtle)]">
                  <span className="text-[var(--text-secondary)]">Kategori</span>
                  <span className="font-medium text-[var(--text-primary)]">
                    {selectedCategory?.name ?? 'Lainnya'}
                  </span>
                </div>
              )}
              <div className="flex justify-between py-1.5 border-b border-[var(--glass-border-subtle)]">
                <span className="text-[var(--text-secondary)]">
                  {selectedTx.type === 'transfer' ? 'Dompet Asal' : 'Dompet'}
                </span>
                <span className="font-medium text-[var(--text-primary)]">
                  {selectedWallet?.name ?? '-'}
                </span>
              </div>
              {selectedTx.type === 'transfer' && (
                <div className="flex justify-between py-1.5 border-b border-[var(--glass-border-subtle)]">
                  <span className="text-[var(--text-secondary)]">Dompet Tujuan</span>
                  <span className="font-medium text-[var(--text-primary)]">
                    {selectedDestWallet?.name ?? '-'}
                  </span>
                </div>
              )}
              {selectedTx.note && (
                <div className="flex justify-between gap-4 py-1.5 border-b border-[var(--glass-border-subtle)]">
                  <span className="text-[var(--text-secondary)]">Catatan</span>
                  <span className="font-medium text-[var(--text-primary)] text-right">
                    {selectedTx.note}
                  </span>
                </div>
              )}
            </div>

            {selectedTx.attachment && (
              <div className="space-y-1.5">
                <span className="text-xs text-[var(--text-secondary)]">Lampiran</span>
                {selectedTx.attachment.mimeType.startsWith('image/') ? (
                  <img
                    src={selectedTx.attachment.dataUrl}
                    alt={selectedTx.attachment.name}
                    className="w-full max-h-56 object-contain rounded-xl bg-[var(--bg-tertiary)]"
                  />
                ) : (
                  <a
                    href={selectedTx.attachment.dataUrl}
                    download={selectedTx.attachment.name}
                    className="block text-xs text-[var(--accent-blue)] underline"
                  >
                    Unduh {selectedTx.attachment.name}
                  </a>
                )}
              </div>
            )}

            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  const tx = selectedTx;
                  setSelectedTx(null);
                  openTransactionSheet({ editingTransaction: tx });
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[var(--bg-tertiary)] text-[var(--text-primary)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 ios-press"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteId(selectedTx.id);
                  setSelectedTx(null);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[var(--danger-soft)] text-[var(--danger)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 ios-press"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus</span>
              </button>
            </div>
          </div>
        )}
      </ModalSheet>

      <ConfirmDialog
        open={Boolean(confirmDeleteId)}
        onClose={() => setConfirmDeleteId(null)}
        onConfirm={() => {
          if (confirmDeleteId) {
            deleteTransaction(confirmDeleteId);
            notify({ type: 'success', title: 'Transaksi dihapus' });
          }
        }}
        title="Hapus Transaksi?"
        description="Transaksi yang dihapus akan langsung memperbarui saldo dompet dan laporan terkait."
        confirmLabel="Hapus"
      />
    </div>
  );
};
