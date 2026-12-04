import React from 'react';
import { cn } from '../../utils/cn';

interface SummaryCardProps {
  label: string;
  value: string;
  sublabel?: string;
  icon?: React.ReactNode;
  accentColor?: string;
  className?: string;
}

export const SummaryCard: React.FC<SummaryCardProps> = ({
  label,
  value,
  sublabel,
  icon,
  accentColor,
  className,
}) => {
  return (
    <div className={cn('surface-card rounded-2xl p-4', className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-[var(--text-secondary)] font-medium">{label}</span>
        {icon && (
          <span
            className="text-[var(--text-secondary)]"
            style={accentColor ? { color: accentColor } : undefined}
          >
            {icon}
          </span>
        )}
      </div>
      <p className="text-lg font-semibold tracking-tight tabular-nums text-[var(--text-primary)] mt-1.5">
        {value}
      </p>
      {sublabel && (
        <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 truncate">{sublabel}</p>
      )}
    </div>
  );
};
