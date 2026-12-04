import React from 'react';
import { RefreshCw } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import { AppSidebar } from '../components/layout/AppSidebar';
import { MobileNavigation } from '../components/layout/MobileNavigation';
import { TransactionForm } from '../components/transactions/TransactionForm';
import { ToastNotification } from '../components/ui/ToastNotification';
import { useDompet } from '../context/DompetContext';

export const AppLayout: React.FC = () => {
  const { loadingSheets, sheetsError, syncingSheets, pullFromGoogleSheets } = useDompet();

  return (
    <div className="min-h-screen flex bg-[var(--bg-main)] text-[var(--text-primary)]">
      <AppSidebar />

      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 pt-5 pb-32 lg:pb-10 max-w-6xl mx-auto">
        {loadingSheets ? (
          <div className="surface-card rounded-2xl p-8 flex flex-col items-center justify-center text-center my-8">
            <RefreshCw
              className="w-6 h-6 text-[var(--text-secondary)] animate-spin mb-3"
              aria-hidden="true"
            />
            <p className="text-sm font-medium text-[var(--text-primary)]">
              Memuat data dari Google Sheets...
            </p>
            <p className="text-xs text-[var(--text-secondary)] mt-1">
              Mengambil transaksi, dompet, anggaran, dan catatan Anda
            </p>
          </div>
        ) : sheetsError ? (
          <div className="surface-card rounded-2xl p-6 text-center my-6 space-y-3">
            <p className="text-sm font-semibold text-[var(--text-primary)]">
              Gagal terhubung ke Google Sheets
            </p>
            <p className="text-xs text-[var(--text-secondary)]">{sheetsError}</p>
            <button
              type="button"
              onClick={() => pullFromGoogleSheets().catch(() => undefined)}
              disabled={syncingSheets}
              className="px-4 py-2 rounded-xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-xs font-semibold ios-press"
            >
              {syncingSheets ? 'Memuat...' : 'Coba Muat Ulang'}
            </button>
          </div>
        ) : (
          <Outlet />
        )}
      </main>

      <MobileNavigation />
      <TransactionForm />
      <ToastNotification />
    </div>
  );
};
