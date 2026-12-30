import { Loader2 } from 'lucide-react';

export function LoadingScreen({ label = 'Loading...' }: { label?: string }) {
  return (
    <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3 px-4 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-400/10 border border-cyan-400/20">
        <Loader2 className="h-5 w-5 animate-spin text-cyan-300" />
      </div>
      <p className="text-sm text-slate-400">{label}</p>
    </div>
  );
}
