import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  Download,
  FileSpreadsheet,
  HandCoins,
  PieChart,
  PiggyBank,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { ModalSheet } from '../components/ui/ModalSheet';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const FEATURES = [
  {
    icon: Wallet,
    title: 'Multi-Dompet & Transfer',
    desc: 'Pantau saldo Cash, Rekening Bank, dan E-Wallet dengan perhitungan otomatis tanpa pencatatan ganda.',
  },
  {
    icon: PieChart,
    title: 'Anggaran & Arus Kas',
    desc: 'Tetapkan batas pengeluaran per kategori dan lihat grafik arus kas harian hingga tahunan.',
  },
  {
    icon: HandCoins,
    title: 'Utang, Piutang & Tagihan',
    desc: 'Catat cicilan dan tagihan rutin yang langsung terhubung ke saldo dompet saat dibayar.',
  },
  {
    icon: PiggyBank,
    title: 'Target Tabungan',
    desc: 'Alokasikan dana tabungan dari dompet tanpa mengacaukan laporan pengeluaran konsumtif.',
  },
  {
    icon: FileSpreadsheet,
    title: 'Backup Excel (.xlsx) & JSON',
    desc: 'Ekspor dan impor seluruh data multi-sheet ke Excel kapan saja secara offline.',
  },
];

export const LandingDownloadPage: React.FC = () => {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [apkInfoOpen, setApkInfoOpen] = useState(false);
  const [checkingApk, setCheckingApk] = useState(false);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const handleDownloadApk = async () => {
    setCheckingApk(true);
    try {
      const res = await fetch('/dompet.apk', { method: 'HEAD' });
      const contentType = res.headers.get('content-type') ?? '';
      const isValidApk =
        res.ok && !contentType.includes('text/html');
      if (isValidApk) {
        const a = document.createElement('a');
        a.href = '/dompet.apk';
        a.download = 'DOMPET-Android.apk';
        a.click();
        setCheckingApk(false);
        return;
      }
    } catch {
      // Fallback to build instructions modal
    }
    setCheckingApk(false);
    setApkInfoOpen(true);
  };

  const handlePwaInstall = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-main)] text-[var(--text-primary)] animate-fade-in">
      {/* Minimal Top Bar */}
      <header className="max-w-5xl mx-auto px-5 py-5 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <svg
            width="30"
            height="30"
            viewBox="0 0 32 32"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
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
          <span className="text-base font-semibold tracking-tight">DOMPET</span>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--glass-border)] ios-press"
        >
          <span>Buka Aplikasi</span>
          <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      </header>

      {/* Hero Section */}
      <main className="max-w-5xl mx-auto px-5 pt-8 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-medium uppercase tracking-widest text-[var(--text-secondary)]">
              Personal Finance Manager
            </p>
            <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.12] text-[var(--text-primary)]">
              Kendalikan uang Anda dalam satu aplikasi yang tenang dan presisi.
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-xl">
              DOMPET membantu mencatat pemasukan, pengeluaran, transfer antar-dompet, anggaran,
              utang, tagihan, hingga target tabungan secara offline dengan ekspor Excel (.xlsx).
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleDownloadApk}
                disabled={checkingApk}
                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[var(--accent-blue)] text-[var(--accent-fg)] text-sm font-semibold hover:opacity-90 ios-press"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>{checkingApk ? 'Memeriksa APK...' : 'Download APK (Android)'}</span>
              </button>

              {installPrompt ? (
                <button
                  type="button"
                  onClick={handlePwaInstall}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--glass-border)] ios-press"
                >
                  <Smartphone className="w-4 h-4" aria-hidden="true" />
                  <span>Pasang di Perangkat</span>
                </button>
              ) : (
                <Link
                  to="/"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[var(--bg-secondary)] border border-[var(--glass-border-subtle)] text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--glass-border)] ios-press"
                >
                  <Smartphone className="w-4 h-4" aria-hidden="true" />
                  <span>Jalankan di Browser</span>
                </Link>
              )}
            </div>
          </div>

          {/* Mobile App Frame Preview */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-full max-w-[300px] surface-card rounded-[36px] p-4 shadow-2xl border border-[var(--glass-border)]">
              <div className="w-16 h-1.5 rounded-full bg-[var(--bg-tertiary)] mx-auto mb-4" />
              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-[var(--bg-tertiary)] border border-[var(--glass-border-subtle)]">
                  <p className="text-[11px] text-[var(--text-secondary)]">Total Saldo Bersih</p>
                  <p className="text-xl font-semibold tabular-nums mt-1">Rp0</p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-1">
                    Data tersimpan lokal di perangkat
                  </p>
                </div>

                <div className="divide-y divide-[var(--glass-border-subtle)] rounded-2xl bg-[var(--bg-tertiary)] overflow-hidden">
                  <div className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2">
                      <Wallet className="w-3.5 h-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
                      Multi-Dompet
                    </span>
                    <span className="text-[var(--text-muted)]">Otomatis</span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2">
                      <CalendarClock className="w-3.5 h-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
                      Tagihan Rutin
                    </span>
                    <span className="text-[var(--text-muted)]">Terjadwal</span>
                  </div>
                  <div className="px-3.5 py-2.5 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-2">
                      <FileSpreadsheet className="w-3.5 h-3.5 text-[var(--text-secondary)]" aria-hidden="true" />
                      Export / Import
                    </span>
                    <span className="text-[var(--text-muted)]">.xlsx</span>
                  </div>
                </div>
              </div>
              <div className="mt-4 pt-2 flex justify-center">
                <div className="w-24 h-1 rounded-full bg-[var(--text-muted)]/30" />
              </div>
            </div>
          </div>
        </div>

        {/* Feature List */}
        <section className="mt-16 pt-12 border-t border-[var(--glass-border-subtle)]">
          <h2 className="text-lg font-semibold tracking-tight mb-6">
            Dirancang untuk penggunaan harian di ponsel
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="surface-card rounded-2xl p-5">
                  <div className="w-9 h-9 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--glass-border-subtle)] flex items-center justify-center mb-3">
                    <Icon className="w-4 h-4 text-[var(--text-primary)]" strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">{f.title}</h3>
                  <p className="text-xs text-[var(--text-secondary)] mt-1.5 leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* APK Build / Placement Modal */}
      <ModalSheet
        open={apkInfoOpen}
        onClose={() => setApkInfoOpen(false)}
        title="Build APK Android DOMPET"
        subtitle="File public/dompet.apk belum tersedia di server ini"
      >
        <div className="space-y-3 text-xs text-[var(--text-secondary)] leading-relaxed">
          <p>
            Proyek ini sudah siap dikemas menjadi file <strong className="text-[var(--text-primary)]">.apk</strong> Android
            menggunakan Capacitor dari hasil build Vite:
          </p>
          <pre className="p-3.5 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--glass-border-subtle)] text-[11px] text-[var(--text-primary)] overflow-x-auto">
{`npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap init DOMPET app.dompet.finance --web-dir=dist
npm run build
npx cap add android
npx cap sync
cd android && ./gradlew assembleDebug`}
          </pre>
          <p>
            Setelah proses build selesai, salin file APK hasil kompilasi ke{' '}
            <code className="text-[var(--text-primary)]">public/dompet.apk</code> agar tombol
            Download APK di halaman ini langsung mengunduh file tersebut.
          </p>
        </div>
      </ModalSheet>
    </div>
  );
};
