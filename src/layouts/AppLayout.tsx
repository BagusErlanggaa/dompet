import React from 'react';
import { Outlet } from 'react-router-dom';
import { AppSidebar } from '../components/layout/AppSidebar';
import { MobileNavigation } from '../components/layout/MobileNavigation';
import { TransactionForm } from '../components/transactions/TransactionForm';
import { ToastNotification } from '../components/ui/ToastNotification';

export const AppLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex bg-[var(--bg-main)] text-[var(--text-primary)]">
      <AppSidebar />

      <main className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 pt-5 pb-32 lg:pb-10 max-w-6xl mx-auto">
        <Outlet />
      </main>

      <MobileNavigation />
      <TransactionForm />
      <ToastNotification />
    </div>
  );
};
