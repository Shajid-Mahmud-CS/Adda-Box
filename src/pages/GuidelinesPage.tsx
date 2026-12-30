import { CheckCircle2, XCircle } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

export function GuidelinesPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 space-y-6">
      <Badge variant="emerald">Community Standards</Badge>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">Community Guidelines</h1>
      <p className="text-slate-400">Simple rules to keep every conversation welcoming, safe, and human.</p>

      <div className="grid gap-5 md:grid-cols-2">
        <Card className="space-y-3 border-emerald-400/20">
          <h2 className="font-display text-lg font-semibold text-emerald-200 flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5" /> Please Do
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-300">
            <li>Greet strangers politely and respect boundaries.</li>
            <li>Keep personal details private until genuine trust exists.</li>
            <li>Use &ldquo;New Stranger&rdquo; kindly if a conversation isn&apos;t clicking.</li>
            <li>Report abuse, scams, or minor safety concerns promptly.</li>
          </ul>
        </Card>
        <Card className="space-y-3 border-rose-400/20">
          <h2 className="font-display text-lg font-semibold text-rose-200 flex items-center gap-2">
            <XCircle className="h-5 w-5" /> Never Do
          </h2>
          <ul className="space-y-2.5 text-sm text-slate-300">
            <li>Harass, threaten, bully, or discriminate against others.</li>
            <li>Spam links, advertisements, bots, or phishing requests.</li>
            <li>Ask strangers for passwords, OTPs, money, or private IDs.</li>
            <li>Attempt to bypass rate limits, RLS, or location privacy.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
