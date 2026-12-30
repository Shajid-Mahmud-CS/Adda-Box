import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

export function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 space-y-6">
      <Badge variant="indigo">Legal</Badge>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">Terms of Service</h1>
      <p className="text-xs font-mono text-slate-500">Last updated: December 2026</p>

      <Card className="space-y-6 text-sm leading-relaxed text-slate-300">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-white">1. Eligibility &amp; Conduct</h2>
          <p>By using Two Strangers BD, you agree to treat other participants respectfully and obey applicable laws in Bangladesh and your local jurisdiction. Users must be at least 18 years old or meet applicable legal age requirements for anonymous online chat.</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-white">2. Prohibited Behavior</h2>
          <p>Harassment, hate speech, threats, scams, phishing, spam flooding, impersonation, automated scraping/bots, or any harmful content involving minors are strictly prohibited and may lead to suspension.</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-white">3. Service Availability</h2>
          <p>Two Strangers BD is provided &ldquo;as is&rdquo; on free-tier infrastructure during early development. Features, rate limits, and availability may change without prior notice.</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-white">4. Disclaimer</h2>
          <p>You are responsible for the information you choose to share in chat. Never rely on unverified stranger claims or location indicators as proof of identity.</p>
        </section>
      </Card>
    </div>
  );
}
