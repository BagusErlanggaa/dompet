import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  ArrowLeftRight,
  BarChart3,
  CalendarClock,
  HandCoins,
  LayoutDashboard,
  PieChart,
  PiggyBank,
  Plus,
  Settings,
  Wallet,
} from 'lucide-react';
import { useDompet } from '../../context/DompetContext';
import { cn } from '../../utils/cn';
import { ThemeToggle } from '../ui/ThemeToggle';

export const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transaksi', label: 'Transaksi', icon: ArrowLeftRight },
  { to: '/dompet', label: 'Dompet', icon: Wallet },
  { to: '/anggaran', label: 'Anggaran', icon: PieChart },
  { to: '/utang-piutang', label: 'Utang & Piutang', icon: HandCoins },
  { to: '/tagihan', label: 'Tagihan', icon: CalendarClock },
  { to: '/tabungan', label: 'Target Tabungan', icon: PiggyBank },
  { to: '/laporan', label: 'Laporan', icon: BarChart3 },
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
];

export const AppSidebar: React.FC = () => {
  const { db, openTransactionSheet } = useDompet();

  const initials = db.profile.name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join('') || 'D';

  return (
    <aside className="hidden lg:flex flex-col w-64 shrink-0 sticky top-4 h-[calc(100vh-2rem)] ml-4 my-4">
      <div className="glass-panel rounded-3xl flex flex-col h-full p-4">
        {/* Brand */}
        <div className="px-2 pt-1 pb-4">
          <div className="flex items-center gap-2.5">
            <svg
              width="32"
              height="32"
              viewBox="0 0 32 32"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0"
            >
              <rect width="32" height="32" rx="9" fill="var(--accent-blue)" />
              <path
                d="M8.5 11.5C8.5 10.1193 9.61929 9 11 9H21C22.3807 9 23.5 10.1193 23.5 11.5V20.5C23.5 21.8807 22.3807 23 21 23H11C9.61929 23 8.5 21.8807 8.5 20.5V11.5Z"
                stroke="var(--accent-fg)"
                strokeWidth="1.75"
              />
              <path
                d="M17.5 16C17.5 15.1716 18.1716 14.5 19 14.5H23.5V17.5H19C18.1716 17.5 17.5 16.8284 17.5 16Z"
                fill="var(--accent-fg)"
              />
            </svg>
            <div>
              <span className="text-base font-semibold tracking-tight text-[var(--text-primary)] block leading-none">
                DOMPET
              </span>
              <span className="text-[11px] text-[var(--text-secondary)] block mt-1 leading-none">
                Know Your Money.
              </span>
            </div>
          </div>
        </div>

        {/* Primary CTA */}
        <button
          type="button"
          onClick={() => openTransactionSheet({ defaultType: 'expense' })}
          className="w-full mb-4 py-2.5 px-3.5 rounded-2xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-sm font-medium flex items-center justify-center gap-2 hover:opacity-90 ios-press shadow-sm"
        >
          <Plus className="w-4 h-4" strokeWidth={2.2} />
          <span>Tambah Transaksi</span>
        </button>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto space-y-0.5 pr-0.5" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'group flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13.5px] font-medium transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ios-press',
                    isActive
                      ? 'bg-[var(--accent-blue-soft)] text-[var(--text-primary)] border border-[var(--glass-border)] shadow-[inset_0_1px_0_var(--glass-highlight)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-tertiary)] hover:translate-x-0.5 border border-transparent'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={cn(
                        'w-[18px] h-[18px] shrink-0 transition-transform duration-200 group-hover:scale-105',
                        isActive ? 'text-[var(--text-primary)] scale-105' : 'text-[var(--text-secondary)]'
                      )}
                      strokeWidth={isActive ? 2 : 1.75}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer: Theme & User Profile */}
        <div className="pt-3 mt-3 border-t border-[var(--glass-border-subtle)] space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs text-[var(--text-secondary)]">Tampilan</span>
            <ThemeToggle compact />
          </div>

          <NavLink
            to="/pengaturan"
            className="flex items-center gap-2.5 p-2 rounded-2xl hover:bg-[var(--bg-tertiary)] transition-colors"
          >
            {db.profile.avatarUrl ? (
              <img
                src={db.profile.avatarUrl}
                alt={db.profile.name}
                className="w-8 h-8 rounded-full object-cover"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-[var(--accent-blue-soft)] text-[var(--accent-blue)] flex items-center justify-center text-xs font-semibold">
                {initials}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-xs font-medium text-[var(--text-primary)] truncate">
                {db.profile.name}
              </p>
              <p className="text-[11px] text-[var(--text-secondary)] truncate">
                {db.profile.email || 'Penyimpanan Lokal'}
              </p>
            </div>
          </NavLink>
        </div>
      </div>
    </aside>
  );
};
