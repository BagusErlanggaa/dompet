import React from 'react';
import { CalendarClock, CheckCircle2, Pencil, Trash2 } from 'lucide-react';
import { useDompet } from '../../context/DompetContext';
import type { Bill } from '../../types/finance';
import { daysBetween, formatCurrency, formatDate, getTodayISO } from '../../utils/formatters';

interface BillItemProps {
  bill: Bill;
  onPay: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

const FREQ_LABELS: Record<Bill['frequency'], string> = {
  once: 'Sekali',
  weekly: 'Mingguan',
  monthly: 'Bulanan',
  yearly: 'Tahunan',
};

export const BillItem: React.FC<BillItemProps> = ({ bill, onPay, onEdit, onDelete }) => {
  const { db } = useDompet();
  const wallet = db.wallets.find((w) => w.id === bill.walletId);
  const category = db.categories.find((c) => c.id === bill.categoryId);
  const today = getTodayISO();
  const diffDays = daysBetween(today, bill.dueDate);
  const isOverdue = bill.status !== 'paid' && diffDays < 0;
  const isDueSoon = bill.status !== 'paid' && diffDays >= 0 && diffDays <= 5;

  return (
    <div className="surface-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <div className="flex items-start gap-3 min-w-0">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
          style={{
            backgroundColor:
              bill.status === 'paid'
                ? 'var(--success-soft)'
                : isOverdue
                  ? 'var(--danger-soft)'
                  : isDueSoon
                    ? 'var(--warning-soft)'
                    : 'var(--accent-blue-soft)',
            color:
              bill.status === 'paid'
                ? 'var(--success)'
                : isOverdue
                  ? 'var(--danger)'
                  : isDueSoon
                    ? 'var(--warning)'
                    : 'var(--accent-blue)',
          }}
        >
          <CalendarClock className="w-4 h-4" strokeWidth={1.75} />
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] truncate">
              {bill.name}
            </h3>
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--bg-tertiary)] text-[var(--text-secondary)]">
              {FREQ_LABELS[bill.frequency]}
            </span>
            {isOverdue && (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--danger-soft)] text-[var(--danger)]">
                Terlambat {Math.abs(diffDays)} hari
              </span>
            )}
            {isDueSoon && (
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-[var(--warning-soft)] text-[var(--warning)]">
                {diffDays === 0 ? 'Jatuh tempo hari ini' : `${diffDays} hari lagi`}
              </span>
            )}
          </div>

          <p className="text-xs text-[var(--text-secondary)] mt-1">
            {category?.name ?? 'Tagihan'} · {wallet?.name ?? 'Belum pilih dompet'} · Jatuh tempo{' '}
            {formatDate(bill.dueDate, db.profile.dateFormat)}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
        <span className="text-sm font-semibold tabular-nums text-[var(--text-primary)]">
          {formatCurrency(bill.amount, {
            currency: db.profile.currency,
            numberFormat: db.profile.numberFormat,
            hide: db.profile.hideBalance,
          })}
        </span>

        <div className="flex items-center gap-1.5">
          {bill.status === 'paid' && bill.frequency === 'once' ? (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-[var(--success)] bg-[var(--success-soft)] px-3 py-1.5 rounded-xl">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Lunas
            </span>
          ) : (
            <button
              type="button"
              onClick={onPay}
              className="px-3 py-1.5 rounded-xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-xs font-semibold hover:opacity-90 ios-press"
            >
              Bayar
            </button>
          )}
          <button
            type="button"
            onClick={onEdit}
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)]"
            aria-label="Edit tagihan"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-[var(--danger-soft)]"
            aria-label="Hapus tagihan"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
