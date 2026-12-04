import React from 'react';
import { ArrowDownLeft, ArrowUpRight, Eye, EyeOff, Plus, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useDompet } from '../../context/DompetContext';
import { formatCurrency } from '../../utils/formatters';

interface BalanceCardProps {
  monthlyIncome: number;
  monthlyExpense: number;
}

export const BalanceCard: React.FC<BalanceCardProps> = ({
  monthlyIncome,
  monthlyExpense,
}) => {
  const { db, totalBalance, toggleHideBalance, openTransactionSheet } = useDompet();
  const hide = db.profile.hideBalance;
  const currency = db.profile.currency;
  const numFormat = db.profile.numberFormat;
  const netCashFlow = monthlyIncome - monthlyExpense;

  return (
    <section
      aria-label="Ringkasan saldo utama"
      className="elevated-panel rounded-2xl p-5 sm:p-6"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-8 items-center">
        {/* Primary Focal Point: Net Worth */}
        <div className="lg:col-span-7">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[var(--text-secondary)]">
              Total Saldo Bersih
            </span>
            <button
              type="button"
              onClick={toggleHideBalance}
              className="p-2 -my-1 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] transition-colors"
              aria-label={hide ? 'Tampilkan saldo' : 'Sembunyikan saldo'}
            >
              {hide ? (
                <EyeOff className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Eye className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
              )}
            </button>
          </div>

          <p className="text-3xl sm:text-4xl font-semibold tracking-tight tabular-nums text-[var(--text-primary)] mt-1.5">
            {formatCurrency(totalBalance, { currency, numberFormat: numFormat, hide })}
          </p>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2.5 text-xs text-[var(--text-secondary)]">
            <Link
              to="/dompet"
              className="inline-flex items-center gap-1.5 hover:text-[var(--text-primary)] transition-colors"
            >
              <Wallet className="w-3.5 h-3.5 text-[var(--accent-blue)]" strokeWidth={1.75} aria-hidden="true" />
              <span>{db.wallets.length} Dompet aktif</span>
            </Link>
            <span aria-hidden="true">·</span>
            <span>
              Arus kas bulan ini:{' '}
              <span
                className="font-medium tabular-nums"
                style={{
                  color:
                    netCashFlow > 0
                      ? 'var(--success)'
                      : netCashFlow < 0
                        ? 'var(--danger)'
                        : 'var(--text-primary)',
                }}
              >
                {formatCurrency(netCashFlow, {
                  currency,
                  numberFormat: numFormat,
                  hide,
                  showSign: true,
                })}
              </span>
            </span>
          </div>
        </div>

        {/* Secondary: Monthly Income & Expense Hairline List */}
        <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-[var(--glass-border-subtle)] pt-4 lg:pt-0 lg:pl-6 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--success-soft)', color: 'var(--success)' }}
                aria-hidden="true"
              >
                <ArrowDownLeft className="w-3.5 h-3.5" strokeWidth={2} />
              </span>
              <span className="text-xs text-[var(--text-secondary)]">Pemasukan Bulan Ini</span>
            </div>
            <span className="text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatCurrency(monthlyIncome, { currency, numberFormat: numFormat, hide })}
            </span>
          </div>

          <div className="h-px bg-[var(--glass-border-subtle)]" />

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--danger-soft)', color: 'var(--danger)' }}
                aria-hidden="true"
              >
                <ArrowUpRight className="w-3.5 h-3.5" strokeWidth={2} />
              </span>
              <span className="text-xs text-[var(--text-secondary)]">Pengeluaran Bulan Ini</span>
            </div>
            <span className="text-sm font-semibold tabular-nums text-[var(--text-primary)]">
              {formatCurrency(monthlyExpense, { currency, numberFormat: numFormat, hide })}
            </span>
          </div>

          <div className="pt-1 hidden sm:block">
            <button
              type="button"
              onClick={() => openTransactionSheet({ defaultType: 'expense' })}
              className="w-full py-2.5 px-4 rounded-xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-90 ios-press"
            >
              <Plus className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />
              <span>Catat Transaksi</span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
