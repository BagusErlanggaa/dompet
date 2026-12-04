import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  ArrowLeftRight,
  BarChart3,
  Home,
  MoreHorizontal,
  Plus,
  Wallet,
} from 'lucide-react';
import { useDompet } from '../../context/DompetContext';
import { cn } from '../../utils/cn';

const MOBILE_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/transaksi', label: 'Transaksi', icon: ArrowLeftRight },
  { to: '/dompet', label: 'Dompet', icon: Wallet },
  { to: '/laporan', label: 'Laporan', icon: BarChart3 },
  { to: '/more', label: 'More', icon: MoreHorizontal },
];

const MORE_SUBROUTES = ['/anggaran', '/utang-piutang', '/tagihan', '/tabungan', '/pengaturan'];

export const MobileNavigation: React.FC = () => {
  const { openTransactionSheet } = useDompet();
  const location = useLocation();

  const activeIndex = React.useMemo(() => {
    if (location.pathname === '/') return 0;
    const direct = MOBILE_ITEMS.findIndex((item) => item.to !== '/' && location.pathname.startsWith(item.to));
    if (direct !== -1) return direct;
    if (MORE_SUBROUTES.some((r) => location.pathname.startsWith(r))) return 4;
    return 0;
  }, [location.pathname]);

  return (
    <div className="lg:hidden">
      {/* Floating Action Button */}
      <button
        type="button"
        onClick={() => openTransactionSheet({ defaultType: 'expense' })}
        className="fixed right-4 bottom-24 z-40 w-12 h-12 rounded-full bg-[var(--accent-blue)] text-[var(--accent-fg)] flex items-center justify-center ios-press hover:scale-105"
        style={{
          boxShadow: '0 10px 28px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.25)',
        }}
        aria-label="Tambah transaksi"
      >
        <Plus className="w-5 h-5" strokeWidth={2.25} aria-hidden="true" />
      </button>

      {/* Modern Liquid Glass Floating Dock with Sliding Active Pill */}
      <nav
        className="fixed bottom-3 left-3 right-3 z-40 glass-panel-strong rounded-[28px] p-1.5 pb-safe"
        aria-label="Navigasi mobile"
      >
        <div className="relative grid grid-cols-5 items-center">
          {/* Fluid Sliding Glass Pill */}
          <div
            aria-hidden="true"
            className="absolute top-0 bottom-0 left-0 w-1/5 p-0.5 pointer-events-none transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
            style={{
              transform: `translateX(${activeIndex * 100}%)`,
            }}
          >
            <div className="w-full h-full rounded-[22px] bg-[var(--accent-blue-soft)] border border-[var(--glass-border)] shadow-[inset_0_1px_0_var(--glass-highlight)]" />
          </div>

          {MOBILE_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            const isActive = idx === activeIndex;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={cn(
                  'relative z-10 flex flex-col items-center justify-center py-2 min-h-[48px] rounded-[22px] transition-colors duration-200 ios-press',
                  isActive
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                )}
              >
                <Icon
                  className={cn(
                    'w-[19px] h-[19px] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]',
                    isActive ? '-translate-y-0.5 scale-110' : 'translate-y-0 scale-100'
                  )}
                  strokeWidth={isActive ? 2.15 : 1.65}
                  aria-hidden="true"
                />
                <span
                  className={cn(
                    'text-[10px] mt-0.5 transition-all duration-200',
                    isActive ? 'font-semibold tracking-tight' : 'font-medium'
                  )}
                >
                  {item.label}
                </span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
