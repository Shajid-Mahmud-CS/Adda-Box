import { Link } from 'react-router-dom';
import { Globe2, Code2, HeartHandshake, Sparkles } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
      <div className="space-y-3">
        <Badge variant="indigo">About Two Strangers BD</Badge>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-white">
          Built for spontaneous, respectful connection.
        </h1>
        <p className="text-base leading-relaxed text-slate-300">
          Two Strangers BD began with a simple question: what if meeting a stranger online started closer to home — around your own city or campus in Bangladesh — and gently widened to the whole planet only when needed?
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        {[
          { icon: Globe2, title: 'Local Roots, Global Reach', desc: 'Tuned for Khulna, Dhaka, Chattogram, Rajshahi, Sylhet, Barishal, Rangpur, Mymensingh — and open worldwide.' },
          { icon: Code2, title: 'Zero-Budget Open Stack', desc: 'React, Vite, TypeScript, Tailwind CSS, Three.js, Supabase free tier, PostgreSQL + PostGIS, and Cloudflare Turnstile.' },
          { icon: HeartHandshake, title: 'Privacy Respecting', desc: 'No forced signups, no ad-tracking pixels, no selling location histories, and ephemeral guest sessions.' },
        ].map((item) => (
          <Card key={item.title} className="space-y-2.5 p-5">
            <item.icon className="h-5 w-5 text-cyan-300" />
            <h2 className="font-display text-base font-semibold text-white">{item.title}</h2>
            <p className="text-xs leading-relaxed text-slate-400">{item.desc}</p>
          </Card>
        ))}
      </div>

      <Card className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-cyan-400/20">
        <div>
          <h2 className="font-display text-xl font-bold text-white">Start a conversation today</h2>
          <p className="mt-1 text-sm text-slate-400">One click, no registration, two strangers.</p>
        </div>
        <Link to="/matching">
          <Button size="lg"><Sparkles className="h-4 w-4" /> Start Chatting</Button>
        </Link>
      </Card>
    </div>
  );
}
