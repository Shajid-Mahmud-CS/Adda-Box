import { Link } from 'react-router-dom';
import { ShieldCheck, Globe2, Lock } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-white/[0.06] bg-midnight-950/90">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2 space-y-4">
            <Logo size="md" />
            <p className="max-w-md text-sm leading-relaxed text-slate-400">
              A privacy-first, location-aware anonymous chat platform connecting people across Bangladesh and around the world — starting nearby and expanding outward.
            </p>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-cyan-300" />
                No forced registration
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-teal-300" />
                Approximate location only
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Globe2 className="h-3.5 w-3.5 text-indigo-300" />
                Free &amp; open-source stack
              </span>
            </div>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Platform</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/matching" className="hover:text-cyan-200 transition-colors">Start Chatting</Link></li>
              <li><Link to="/globe" className="hover:text-cyan-200 transition-colors">Explore Globe</Link></li>
              <li><Link to="/how-it-works" className="hover:text-cyan-200 transition-colors">How It Works</Link></li>
              <li><Link to="/about" className="hover:text-cyan-200 transition-colors">About</Link></li>
              <li><Link to="/contact" className="hover:text-cyan-200 transition-colors">Contact</Link></li>
            </ul>
          </div>

          <div className="space-y-3">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-300">Trust &amp; Legal</h4>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/safety" className="hover:text-cyan-200 transition-colors">Safety Center</Link></li>
              <li><Link to="/guidelines" className="hover:text-cyan-200 transition-colors">Community Guidelines</Link></li>
              <li><Link to="/privacy" className="hover:text-cyan-200 transition-colors">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-cyan-200 transition-colors">Terms of Service</Link></li>
              <li><Link to="/settings" className="hover:text-cyan-200 transition-colors">Privacy Preferences</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/[0.06] pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>&copy; {year} Two Strangers BD. Built for respectful, privacy-preserving conversations.</p>
          <p>Guest conversations are ephemeral by default and never exposed publicly.</p>
        </div>
      </div>
    </footer>
  );
}
