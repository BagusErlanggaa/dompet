import React from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useDompet } from '../../context/DompetContext';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}

export const AppHeader: React.FC<AppHeaderProps> = ({ title, subtitle, action }) => {
  const { db, openTransactionSheet } = useDompet();

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 mb-6">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-xl sm:text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
            {title}
          </h1>
          {db.profile.isDemoData && (
            <Link
              to="/pengaturan"
              className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--warning-soft)] text-[var(--warning)]"
            >
              Mode Demo
            </Link>
          )}
        </div>
        {subtitle && (
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-0.5">{subtitle}</p>
        )}
      </div>

      <div className="flex items-center gap-2.5">
        {action}
        <button
          type="button"
          onClick={() => openTransactionSheet({ defaultType: 'expense' })}
          className="hidden sm:inline-flex lg:hidden items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-xs font-medium ios-press"
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={2.2} aria-hidden="true" />
          <span>Transaksi</span>
        </button>
      </div>
    </header>
  );
};
