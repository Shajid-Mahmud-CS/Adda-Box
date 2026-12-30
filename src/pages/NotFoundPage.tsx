import { Link } from 'react-router-dom';
import { Compass, Home, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';

export function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-16">
      <Card className="w-full text-center space-y-5 p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-400/10 border border-indigo-400/20">
          <Compass className="h-7 w-7 text-indigo-300" />
        </div>
        <div className="space-y-1.5">
          <p className="font-mono text-xs uppercase tracking-widest text-cyan-300">Error 404</p>
          <h1 className="font-display text-3xl font-bold text-white">Lost in Orbit</h1>
          <p className="text-sm text-slate-400">
            This coordinate doesn&apos;t exist on Two Strangers BD. Let&apos;s bring you back home.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row justify-center gap-2.5 pt-1">
          <Link to="/"><Button variant="secondary" className="w-full sm:w-auto"><Home className="h-4 w-4" /> Go Home</Button></Link>
          <Link to="/matching"><Button className="w-full sm:w-auto"><Sparkles className="h-4 w-4" /> Start Chatting</Button></Link>
        </div>
      </Card>
    </div>
  );
}
