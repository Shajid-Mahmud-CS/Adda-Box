import { cn } from '@/lib/utils';

interface LogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const iconSizes = {
  sm: 'h-12 w-12',
  md: 'h-14 w-14',
  lg: 'h-20 w-20',
};

/*const textSizes = {
  sm: 'text-base',
  md: 'text-lg',
  lg: 'text-2xl',
};*/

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
        {/* Back chat circle - Red */}
        <path
          d="M25 12C15.6 12 8 19.2 8 28.2C8 32 9.4 35.4 11.8 38L10 46L18.5 43.5C20.5 44.4 22.7 44.8 25 44.8C34.4 44.8 42 37.6 42 28.2C42 19.2 34.4 12 25 12Z"
          fill="#1FA67A"
          stroke="black"
          strokeWidth="0"
          strokeLinejoin="round"
        />

        {/* Front chat circle - Green */}
        <path
          d="M39 19C29.6 19 22 26.2 22 35.2C22 38.8 23.3 42.1 25.5 44.7L23.5 52L32 49.7C34.2 50.6 36.5 51 39 51C48.4 51 56 43.8 56 35.2C56 26.2 48.4 19 39 19Z"
          fill="#FF5C6C"
          stroke="black"
          strokeWidth="3"
          strokeLinejoin="round"
        />
      </svg>

      {showWordmark && (
        <span className="flex items-center leading-none">
          <span className="animated-logo-text font-display font-bold tracking-tight text-2xl text-gray-400">
            {'Adda Box'.split('').map((letter, index) => (
              <span
                key={index}
                className="logo-letter"
                style={{ animationDelay: `${index * 0.15}s` }}
              >
                {letter === ' ' ? '\u00A0' : letter}
              </span>
            ))}
          </span>
          <span>  </span>
          <span className="ml-2 font-bold text-2xl">
            <span className="text-red-600">B</span>
            <span className="text-green-600">D</span>
          </span>
        </span>
      )}
    </span>
  );
}
