import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Database,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Smartphone,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { AppHeader } from '../components/layout/AppHeader';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { GlassSelect } from '../components/ui/GlassSelect';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import { useDompet } from '../context/DompetContext';
import { exportDatabaseToExcel, parseExcelToDatabase } from '../services/excelService';
import type { DateFormatPreference, DompetDatabase, NumberFormatPreference } from '../types/finance';

export const SettingsPage: React.FC = () => {
  const {
    db,
    updateProfile,
    exportJson,
    importJson,
    importDatabase,
    resetAllData,
    loadDemoData,
    clearDemoData,
    storageUsageBytes,
    notify,
  } = useDompet();

  const [name, setName] = useState(db.profile.name);
  const [email, setEmail] = useState(db.profile.email);
  const [currency, setCurrency] = useState(db.profile.currency);

  useEffect(() => {
    setName(db.profile.name);
    setEmail(db.profile.email);
    setCurrency(db.profile.currency);
  }, [db.profile.name, db.profile.email, db.profile.currency]);

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [pendingImportJson, setPendingImportJson] = useState<string | null>(null);
  const [pendingExcelDb, setPendingExcelDb] = useState<DompetDatabase | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const excelInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfile({
      name: name.trim() || 'Pengguna DOMPET',
      email: email.trim(),
      currency,
    });
    notify({ type: 'success', title: 'Profil diperbarui' });
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      notify({
        type: 'error',
        title: 'Ukuran foto terlalu besar',
        description: 'Maksimal 1 MB untuk penyimpanan lokal.',
      });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateProfile({ avatarUrl: reader.result });
        notify({ type: 'success', title: 'Foto profil diperbarui' });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExportJson = () => {
    const json = exportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `dompet-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify({ type: 'success', title: 'Backup JSON berhasil diunduh' });
  };

  const handleImportFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPendingImportJson(reader.result);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const confirmImport = () => {
    if (!pendingImportJson) return;
    try {
      importJson(pendingImportJson);
      notify({
        type: 'success',
        title: 'Data berhasil diimpor',
        description: 'Seluruh data DOMPET telah diperbarui.',
      });
    } catch (err) {
      notify({
        type: 'error',
        title: 'Gagal mengimpor JSON',
        description: err instanceof Error ? err.message : 'Format file tidak valid.',
      });
    }
    setPendingImportJson(null);
  };

  const handleExportExcel = () => {
    exportDatabaseToExcel(db);
    notify({
      type: 'success',
      title: 'Excel (.xlsx) berhasil diunduh',
      description: 'Workbook multi-sheet berisi seluruh data DOMPET.',
    });
  };

  const handleExcelFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        if (reader.result instanceof ArrayBuffer) {
          const parsed = parseExcelToDatabase(reader.result, db);
          setPendingExcelDb(parsed);
        }
      } catch (err) {
        notify({
          type: 'error',
          title: 'Gagal membaca file Excel',
          description: err instanceof Error ? err.message : 'Format sheet tidak valid.',
        });
      }
    };
    reader.readAsArrayBuffer(file);
    e.target.value = '';
  };

  const confirmExcelImport = () => {
    if (!pendingExcelDb) return;
    importDatabase(pendingExcelDb);
    notify({
      type: 'success',
      title: 'Data Excel berhasil diimpor',
      description: 'Seluruh sheet dan relasi DOMPET telah diperbarui.',
    });
    setPendingExcelDb(null);
  };

  const kbUsed = (storageUsageBytes / 1024).toFixed(1);

  return (
    <div className="space-y-6 max-w-3xl animate-fade-in">
      <AppHeader
        title="Pengaturan"
        subtitle="Profil pengguna, preferensi tampilan, dan manajemen data lokal"
      />

      {/* Local Storage Warning Banner */}
      <div className="surface-card rounded-2xl p-4 flex items-start gap-3 border-[var(--warning)]/30">
        <AlertCircle className="w-5 h-5 text-[var(--warning)] shrink-0 mt-0.5" strokeWidth={1.75} />
        <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
          Data DOMPET saat ini disimpan hanya di browser dan perangkat ini. Menghapus data browser
          atau berpindah perangkat dapat menyebabkan data hilang. Lakukan backup secara berkala.
        </p>
      </div>

      {/* Profile */}
      <section className="surface-card rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Profil Pengguna</h2>

        <div className="flex items-center gap-4">
          {db.profile.avatarUrl ? (
            <img
              src={db.profile.avatarUrl}
              alt={db.profile.name}
              className="w-14 h-14 rounded-full object-cover"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-[var(--accent-blue-soft)] text-[var(--accent-blue)] flex items-center justify-center text-lg font-semibold">
              {db.profile.name.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <label className="px-3 py-1.5 rounded-xl bg-[var(--bg-tertiary)] text-xs font-medium text-[var(--text-primary)] cursor-pointer hover:opacity-85">
              Ganti Foto
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </label>
            {db.profile.avatarUrl && (
              <button
                type="button"
                onClick={() => updateProfile({ avatarUrl: undefined })}
                className="px-3 py-1.5 rounded-xl text-xs text-[var(--danger)] hover:bg-[var(--danger-soft)]"
              >
                Hapus
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Nama</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-secondary)] mb-1">
                Email (Opsional)
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                className="w-full px-3.5 py-2 rounded-xl text-sm bg-[var(--bg-main)] border border-[var(--glass-border-subtle)] text-[var(--text-primary)]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="w-40">
              <label className="block text-xs text-[var(--text-secondary)] mb-1">Mata Uang</label>
              <GlassSelect
                size="sm"
                value={currency}
                onChange={setCurrency}
                ariaLabel="Mata Uang"
                options={[
                  { value: 'IDR', label: 'IDR (Rp)' },
                  { value: 'USD', label: 'USD ($)' },
                ]}
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-xs font-semibold ios-press mt-4"
            >
              Simpan Profil
            </button>
          </div>
        </form>
      </section>

      {/* Preferences */}
      <section className="surface-card rounded-2xl p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[var(--text-primary)]">Preferensi Tampilan</h2>

        <div className="flex flex-wrap items-center justify-between gap-3 py-1">
          <div>
            <p className="text-sm font-medium text-[var(--text-primary)]">Tema Aplikasi</p>
            <p className="text-xs text-[var(--text-secondary)]">
              Pilih mode gelap, terang, atau ikuti sistem
            </p>
          </div>
          <ThemeToggle />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--glass-border-subtle)]">
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Format Tanggal
            </label>
            <GlassSelect
              size="sm"
              value={db.profile.dateFormat}
              onChange={(val) =>
                updateProfile({ dateFormat: val as DateFormatPreference })
              }
              ariaLabel="Format Tanggal"
              options={[
                { value: 'DD MMM YYYY', label: '4 Des 2026' },
                { value: 'DD/MM/YYYY', label: '04/12/2026' },
                { value: 'YYYY-MM-DD', label: '2026-12-04' },
              ]}
            />
          </div>
          <div>
            <label className="block text-xs text-[var(--text-secondary)] mb-1">
              Format Angka
            </label>
            <GlassSelect
              size="sm"
              value={db.profile.numberFormat}
              onChange={(val) =>
                updateProfile({ numberFormat: val as NumberFormatPreference })
              }
              ariaLabel="Format Angka"
              options={[
                { value: 'id-ID', label: 'Indonesia (1.000.000)' },
                { value: 'en-US', label: 'Internasional (1,000,000)' },
              ]}
            />
          </div>
        </div>
      </section>

      {/* Data & Backup */}
      <section className="surface-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Data & Penyimpanan Lokal
            </h2>
            <p className="text-xs text-[var(--text-secondary)] mt-0.5">
              Penggunaan localStorage saat ini: <strong className="tabular-nums">{kbUsed} KB</strong>
            </p>
          </div>
          <Database className="w-4 h-4 text-[var(--text-secondary)]" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={handleExportExcel}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--accent-blue)] text-xs font-semibold text-[var(--accent-fg)] hover:opacity-90 ios-press"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            onClick={() => excelInputRef.current?.click()}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--bg-tertiary)] text-xs font-medium text-[var(--text-primary)] hover:opacity-85 ios-press border border-[var(--glass-border-subtle)]"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Import Excel (.xlsx)</span>
          </button>
          <input
            ref={excelInputRef}
            type="file"
            accept=".xlsx,.xls"
            onChange={handleExcelFileSelect}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleExportJson}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--bg-tertiary)] text-xs font-medium text-[var(--text-primary)] hover:opacity-85 ios-press"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export Data JSON</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--bg-tertiary)] text-xs font-medium text-[var(--text-primary)] hover:opacity-85 ios-press"
          >
            <Upload className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Import Data JSON</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFileSelect}
            className="hidden"
          />

          {db.profile.isDemoData ? (
            <button
              type="button"
              onClick={() => {
                clearDemoData();
                notify({ type: 'success', title: 'Data demo dihapus' });
              }}
              className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--warning-soft)] text-xs font-medium text-[var(--warning)] hover:opacity-90 ios-press"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Hapus Data Demo</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                loadDemoData();
                notify({
                  type: 'info',
                  title: 'Data demo dimuat',
                  description: 'Anda dapat menghapus data demo kapan saja di halaman ini.',
                });
              }}
              className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--accent-blue-soft)] text-xs font-medium text-[var(--accent-blue)] hover:opacity-90 ios-press"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Isi Data Demo</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[var(--danger-soft)] text-xs font-medium text-[var(--danger)] hover:opacity-90 ios-press"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Reset Seluruh Data</span>
          </button>
        </div>
      </section>

      {/* Aplikasi Android / APK Landing */}
      <section className="surface-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Aplikasi Mobile &amp; Unduh APK
          </h2>
          <p className="text-xs text-[var(--text-secondary)] mt-0.5">
            Buka halaman unduhan APK Android dan instalasi aplikasi ke layar utama
          </p>
        </div>
        <Link
          to="/download"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--glass-border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:opacity-85 ios-press"
        >
          <Smartphone className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Halaman Download APK</span>
        </Link>
      </section>

      <ConfirmDialog
        open={Boolean(pendingExcelDb)}
        onClose={() => setPendingExcelDb(null)}
        onConfirm={confirmExcelImport}
        title="Timpa Data dengan File Excel?"
        description="Seluruh data DOMPET saat ini akan digantikan oleh data dari workbook Excel yang dipilih. Backup otomatis dibuat sebelum proses ini."
        confirmLabel="Import Excel"
        variant="primary"
      />

      <ConfirmDialog
        open={Boolean(pendingImportJson)}
        onClose={() => setPendingImportJson(null)}
        onConfirm={confirmImport}
        title="Timpa Data dengan File Import?"
        description="Seluruh data DOMPET saat ini akan digantikan oleh isi file JSON yang dipilih. Backup otomatis akan dibuat sebelum proses ini."
        confirmLabel="Import Data"
        variant="primary"
      />

      <ConfirmDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetAllData();
          notify({ type: 'success', title: 'Seluruh data berhasil direset' });
        }}
        title="Reset Seluruh Data?"
        description="Semua dompet, transaksi, anggaran, utang, tagihan, dan target tabungan akan dihapus permanen."
        confirmLabel="Reset Semua"
      />
    </div>
  );
};
