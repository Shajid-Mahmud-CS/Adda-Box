import { useState } from 'react';
import { FlaskConical, X } from 'lucide-react';
import { APP_MODE } from '@/lib/supabase';

/**
 * Explicitly distinguishes Development / Demo Mode from a live Supabase production deployment.
 * Never claims sample data or simulated matches are real live users.
 */
export function DevModeBanner() {
  const [dismissed, setDismissed] = useState(false);

  if (APP_MODE === 'live' || dismissed) return null;

  return (
    <div className="relative z-40 border-b border-amber-400/20 bg-amber-500/[0.08] backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-1.5 text-xs text-amber-100/90 sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 min-w-0">
          <FlaskConical className="h-3.5 w-3.5 text-amber-300 shrink-0" />
          <p className="truncate sm:whitespace-normal">
            <span className="font-semibold text-amber-200">Development Mode:</span> Running locally without Supabase credentials. Activity metrics and simulated chat partners are <span className="underline decoration-amber-300/50">clearly labeled sample data</span>, not live strangers.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Hide development mode banner"
          className="rounded p-0.5 text-amber-200/70 hover:bg-amber-400/15 hover:text-amber-100 transition-colors shrink-0"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
