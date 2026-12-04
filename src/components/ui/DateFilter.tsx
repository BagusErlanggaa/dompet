import React from 'react';
import { cn } from '../../utils/cn';

interface DateFilterOption {
  value: string;
  label: string;
}

interface DateFilterProps {
  options: DateFilterOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}

export const DateFilter: React.FC<DateFilterProps> = ({
  options,
  value,
  onChange,
  className,
}) => {
  return (
    <div
      className={cn(
        'inline-flex flex-wrap items-center p-1 rounded-xl bg-[var(--bg-tertiary)] border border-[var(--glass-border-subtle)] gap-0.5',
        className
      )}
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onChange(opt.value)}
            className={cn(
              'px-3 py-1.5 rounded-lg text-xs font-medium transition-all ios-press',
              active
                ? 'bg-[var(--bg-secondary)] text-[var(--text-primary)] shadow-sm'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
};
