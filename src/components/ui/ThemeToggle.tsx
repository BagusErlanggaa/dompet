import React from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import { useDompet } from '../../context/DompetContext';
import type { ThemeMode } from '../../types/finance';
import { cn } from '../../utils/cn';

interface ThemeToggleProps {
  compact?: boolean;
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ compact = false }) => {
  const { db, setTheme } = useDompet();
  const current = db.profile.theme;

  const options: { value: ThemeMode; label: string; icon: React.ReactNode }[] = [
    { value: 'light', label: 'Terang', icon: <Sun className="w-3.5 h-3.5" strokeWidth={1.8} /> },
    { value: 'dark', label: 'Gelap', icon: <Moon className="w-3.5 h-3.5" strokeWidth={1.8} /> },
    { value: 'system', label: 'Sistem', icon: <Monitor className="w-3.5 h-3.5" strokeWidth={1.8} /> },
  ];

  return (
    <div
      className="inline-flex items-center p-1 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--glass-border-subtle)]"
      role="radiogroup"
      aria-label="Tema tampilan"
    >
      {options.map((opt) => {
        const active = current === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setTheme(opt.value)}
            className={cn(
              'flex items-center justify-center gap-1.5 rounded-lg text-xs font-medium transition-all ios-press',
              compact ? 'px-2.5 py-1.5' : 'px-3 py-1.5',
              active
                ? 'bg-[var(--bg-secondary)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            )}
            title={opt.label}
          >
            {opt.icon}
            {!compact && <span>{opt.label}</span>}
          </button>
        );
      })}
    </div>
  );
};
