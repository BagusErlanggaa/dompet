import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { SplashScreen } from './components/ui/SplashScreen';
import { DompetProvider } from './context/DompetContext';
import { AppLayout } from './layouts/AppLayout';
import { BillsPage } from './pages/BillsPage';
import { BudgetsPage } from './pages/BudgetsPage';
import { DashboardPage } from './pages/DashboardPage';
import { DebtsPage } from './pages/DebtsPage';
import { LandingDownloadPage } from './pages/LandingDownloadPage';
import { MorePage } from './pages/MorePage';
import { ReportsPage } from './pages/ReportsPage';
import { SavingsPage } from './pages/SavingsPage';
import { SettingsPage } from './pages/SettingsPage';
import { TransactionsPage } from './pages/TransactionsPage';
import { WalletsPage } from './pages/WalletsPage';

export const App: React.FC = () => {
  return (
    <DompetProvider>
      <SplashScreen />
      <BrowserRouter>
        <Routes>
          <Route path="/download" element={<LandingDownloadPage />} />
          <Route element={<AppLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/transaksi" element={<TransactionsPage />} />
            <Route path="/dompet" element={<WalletsPage />} />
            <Route path="/anggaran" element={<BudgetsPage />} />
            <Route path="/utang-piutang" element={<DebtsPage />} />
            <Route path="/tagihan" element={<BillsPage />} />
            <Route path="/tabungan" element={<SavingsPage />} />
            <Route path="/laporan" element={<ReportsPage />} />
            <Route path="/pengaturan" element={<SettingsPage />} />
            <Route path="/more" element={<MorePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </DompetProvider>
  );
};

export default App;
