import React from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarClock,
  ChevronRight,
  HandCoins,
  PieChart,
  PiggyBank,
  Settings,
  Smartphone,
} from 'lucide-react';
import { AppHeader } from '../components/layout/AppHeader';

const MORE_LINKS = [
  {
    to: '/anggaran',
    label: 'Anggaran',
    description: 'Batas pengeluaran bulanan per kategori',
    icon: PieChart,
    color: '#FF9F0A',
  },
  {
    to: '/utang-piutang',
    label: 'Utang & Piutang',
    description: 'Catat pinjaman dan pembayaran cicilan',
    icon: HandCoins,
    color: '#FF453A',
  },
  {
    to: '/tagihan',
    label: 'Tagihan',
    description: 'Pengingat tagihan rutin & satu kali',
    icon: CalendarClock,
    color: '#2997FF',
  },
  {
    to: '/tabungan',
    label: 'Target Tabungan',
    description: 'Alokasi dana tujuan keuangan Anda',
    icon: PiggyBank,
    color: '#30D158',
  },
  {
    to: '/pengaturan',
    label: 'Pengaturan',
    description: 'Profil, tema, export/import Excel & JSON',
    icon: Settings,
    color: '#8E8E93',
  },
  {
    to: '/download',
    label: 'Download APK & Aplikasi',
    description: 'Halaman unduhan Android APK & PWA',
    icon: Smartphone,
    color: '#FAFAFA',
  },
];

export const MorePage: React.FC = () => {
  return (
    <div className="space-y-5 animate-fade-in">
      <AppHeader title="Menu Lainnya" subtitle="Fitur manajemen keuangan DOMPET" />

      <div className="surface-card rounded-2xl divide-y divide-[var(--glass-border-subtle)] overflow-hidden">
        {MORE_LINKS.map((item) => {
          const Icon = item.icon;
          return (
            <Link
              key={item.to}
              to={item.to}
              className="flex items-center justify-between gap-3 px-4 py-3.5 hover:bg-[var(--bg-tertiary)] transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-[var(--bg-tertiary)] text-[var(--text-primary)] border border-[var(--glass-border-subtle)]"
                >
                  <Icon className="w-4 h-4" strokeWidth={1.75} />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-[var(--text-primary)]">{item.label}</p>
                  <p className="text-xs text-[var(--text-secondary)] truncate">
                    {item.description}
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
            </Link>
          );
        })}
      </div>
    </div>
  );
};
