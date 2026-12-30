import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 space-y-6">
      <Badge variant="cyan">Legal &amp; Privacy</Badge>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">Privacy Policy</h1>
      <p className="text-xs font-mono text-slate-500">Last updated: December 2026</p>

      <Card className="space-y-6 text-sm leading-relaxed text-slate-300">
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-white">1. Minimal Data Collection</h2>
          <p>Guest users need zero personal information. We create a random, non-sequential identifier and an expiring session token hashed with SHA-256 on the backend. Optional registered accounts store only your email, display name, bio, and preferences.</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-white">2. Location Data &amp; PostGIS</h2>
          <p>Browser geolocation is requested strictly after explicit consent. Coordinates are coarsened (~10 km precision) and kept inside the private <code className="font-mono text-xs text-cyan-200">user_locations</code> table, which is blocked from public queries by PostgreSQL RLS. Other users only receive privacy-safe distance bands (such as &ldquo;Within 25 km&rdquo; or &ldquo;In Bangladesh&rdquo;).</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-white">3. Ephemeral Guest Chats</h2>
          <p>Guest conversations are marked ephemeral and scheduled for automatic deletion after expiration. Registered accounts may retain conversation metadata/history until removed or the account is deleted.</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-white">4. Account &amp; Data Deletion</h2>
          <p>Registered users can permanently delete their account directly from the Profile page. Deletion cascades through preferences, locations, blocks, and profile records.</p>
        </section>
        <section className="space-y-2">
          <h2 className="font-display text-lg font-semibold text-white">5. Aggregated Globe Metrics</h2>
          <p>Regions with fewer than 3 active participants (configurable k-anonymity threshold) are hidden from the public globe so individual locations remain private.</p>
        </section>
      </Card>
    </div>
  );
}
