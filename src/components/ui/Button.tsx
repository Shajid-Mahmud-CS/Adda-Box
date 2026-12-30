import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-gradient-to-r from-cyan-400 to-teal-300 text-midnight-950 font-semibold shadow-signal-sm hover:from-cyan-300 hover:to-teal-200 active:scale-[0.98]',
  secondary:
    'bg-midnight-700/90 text-slate-100 border border-white/10 hover:bg-midnight-600/90 hover:border-cyan-400/30 active:scale-[0.98]',
  outline:
    'bg-transparent text-slate-100 border border-white/15 hover:border-cyan-400/45 hover:bg-cyan-400/10 hover:text-cyan-200 active:scale-[0.98]',
  ghost:
    'bg-transparent text-slate-300 hover:text-white hover:bg-white/[0.06] active:scale-[0.98]',
  danger:
    'bg-rose-500/15 text-rose-200 border border-rose-500/30 hover:bg-rose-500/25 hover:border-rose-400/50 active:scale-[0.98]',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4.5 text-sm rounded-xl gap-2',
  lg: 'h-12 px-6 text-base rounded-xl gap-2.5',
  icon: 'h-10 w-10 rounded-xl p-0',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', loading, disabled, children, type = 'button', ...props }, ref) => {
    return (
      <button
        ref={ref}
        type={type}
        disabled={disabled || loading}
        className={cn(
          'inline-flex items-center justify-center whitespace-nowrap font-medium transition-all duration-200 focus-ring disabled:opacity-50 disabled:cursor-not-allowed disabled:pointer-events-none px-4',
          variantClasses[variant],
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
