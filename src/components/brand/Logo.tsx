import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const iconSizes = {
  sm: 'h-7 w-7',
  md: 'h-8 w-8',
  lg: 'h-11 w-11',
};

const textSizes = {
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-2xl',
};

export function Logo({ className, showWordmark = true, size = 'md' }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(iconSizes[size], 'shrink-0')}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="tsbd-logo-bridge" x1="16" y1="32" x2="48" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
          <linearGradient id="tsbd-logo-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0c1630" />
            <stop offset="100%" stopColor="#050a18" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill="url(#tsbd-logo-bg)" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
        <circle cx="24" cy="32" r="13.5" stroke="#22d3ee" strokeWidth="2.8" strokeOpacity="0.95" />
        <circle cx="40" cy="32" r="13.5" stroke="#818cf8" strokeWidth="2.8" strokeOpacity="0.95" />
        <path
          d="M24 32h16"
          stroke="url(#tsbd-logo-bridge)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeDasharray="3 3"
        />
        <circle cx="24" cy="32" r="3.6" fill="#2dd4bf" />
        <circle cx="40" cy="32" r="3.6" fill="#a78bfa" />
      </svg>

      {showWordmark && (
        <span className="flex flex-col leading-none">
          <span className={cn('font-display font-bold tracking-tight text-white', textSizes[size])}>
            Two Strangers <span className="text-cyan-300">BD</span>
          </span>
        </span>
      )}
    </span>
  );
}
