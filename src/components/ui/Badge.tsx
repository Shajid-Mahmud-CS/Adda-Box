import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type BadgeVariant = 'default' | 'cyan' | 'indigo' | 'amber' | 'rose' | 'emerald';

const badgeStyles: Record<BadgeVariant, string> = {
  default: 'bg-white/[0.06] text-slate-200 border-white/10',
  cyan: 'bg-cyan-400/10 text-cyan-200 border-cyan-400/25',
  indigo: 'bg-indigo-400/10 text-indigo-200 border-indigo-400/25',
  amber: 'bg-amber-400/10 text-amber-200 border-amber-400/30',
  rose: 'bg-rose-400/10 text-rose-200 border-rose-400/30',
  emerald: 'bg-emerald-400/10 text-emerald-200 border-emerald-400/25',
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
