import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type BadgeVariant = 'default' | 'cyan' | 'indigo' | 'amber' | 'rose' | 'emerald';

const badgeStyles: Record<BadgeVariant, string> = {
  default: 'bg-white/[0.06] text-slate-200 border-white/10',
  cyan: 'bg-red-500/10 text-red-300 border-red-500/25',
  indigo: 'bg-red-600/10 text-red-400 border-red-600/25',
  amber: 'bg-red-400/10 text-red-300 border-red-400/30',
  rose: 'bg-rose-500/10 text-rose-300 border-rose-500/30',
  emerald: 'bg-red-500/10 text-red-400 border-red-500/25',
};

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium tracking-wide',
        badgeStyles[variant],
        className
      )}
      {...props}
    />
  );
}
