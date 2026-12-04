import React from 'react';
import { cn } from '../../utils/cn';

interface GlassPanelProps extends React.HTMLAttributes<HTMLDivElement> {
  strong?: boolean;
  children: React.ReactNode;
}

export const GlassPanel: React.FC<GlassPanelProps> = ({
  strong = false,
  className,
  children,
  ...props
}) => {
  return (
    <div
      className={cn(
        strong ? 'glass-panel-strong' : 'glass-panel',
        'rounded-2xl',
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
};
