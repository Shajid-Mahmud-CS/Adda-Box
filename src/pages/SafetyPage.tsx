import { Link } from 'react-router-dom';
import { ShieldCheck, EyeOff, Lock, Flag, Ban, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export function SafetyPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
      <div className="space-y-3 text-center max-w-2xl mx-auto">
        <Badge variant="emerald"><ShieldCheck className="h-3.5 w-3.5" /> Safety Center</Badge>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-white">
          Your Safety Comes First
        </h1>
        <p className="text-slate-400">
          How Two Strangers BD protects anonymity, location privacy, and respectful conversations — and honest limits you should always know.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {[
          {
            icon: EyeOff,
            title: 'Location Privacy & K-Anonymity',
            desc: 'Browser GPS is optional and only requested after you click. Raw coordinates are never returned to other users or public APIs. Globe activity markers hide small regions (fewer than 3 users) so individuals cannot be singled out.',
          },
          {
            icon: Lock,
            title: 'Database-Level Isolation',
            desc: 'Every Supabase table enforces Row Level Security (RLS). Guest session tokens are cryptographically random and stored as SHA-256 hashes server-side.',
          },
          {
            icon: Flag,
            title: 'Instant Reporting',
            desc: 'Every active chat includes a Report button. High-severity reports (harassment, scams, minor safety) are prioritized in the protected moderation queue.',
          },
          {
            icon: Ban,
            title: 'Two-Way Blocking',
            desc: 'When you block a stranger, the matchmaking engine checks blocks in both directions so neither of you will be paired together again.',
          },
        ].map((item) => (
          <Card key={item.title} className="space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-400/10 border border-teal-400/20">
              <item.icon className="h-5 w-5 text-teal-300" />
            </div>
            <h2 className="font-display text-lg font-semibold text-white">{item.title}</h2>
            <p className="text-sm leading-relaxed text-slate-400">{item.desc}</p>
          </Card>
        ))}
      </div>

      <Card className="p-6 sm:p-8 border-amber-400/20 space-y-4">
        <div className="flex items-center gap-2 text-amber-200">
          <AlertTriangle className="h-5 w-5 shrink-0" />
          <h2 className="font-display text-xl font-semibold">Honest Security Reminders</h2>
        </div>
        <ul className="space-y-2.5 text-sm text-slate-300">
          {[
            'Never share your password, NID/passport, home address, bank/bKash PIN, or private photos with strangers.',
            'Browser GPS can be spoofed by VPNs or developer tools — treat approximate distance bands as helpful context, not verified identity.',
            'No anonymous chat platform can guarantee 100% prevention of rude messages. Leave, block, and report immediately if you feel uncomfortable.',
            'If someone threatens physical harm or illegal activity, contact local emergency services immediately.',
          ].map((tip) => (
            <li key={tip} className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-cyan-300 shrink-0 mt-0.5" />
              <span>{tip}</span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link to="/guidelines"><Button variant="secondary">Community Guidelines</Button></Link>
          <Link to="/privacy"><Button variant="ghost">Privacy Policy</Button></Link>
        </div>
      </Card>
    </div>
  );
}
