import { Link } from 'react-router-dom';
import { Radar, Lock, MapPin, Globe, ArrowRight, Database, ShieldCheck } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { DEFAULT_RADIUS_STAGES } from '@/constants/matching';

export function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 space-y-12">
      <div className="space-y-3 text-center max-w-2xl mx-auto">
        <Badge variant="cyan">Architecture &amp; Flow</Badge>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-white">
          How Two Strangers BD Works
        </h1>
        <p className="text-slate-400">
          Designed around genuine proximity first, strict privacy defaults, and zero paid APIs.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {[
          {
            icon: MapPin,
            title: '1. Approximate Location',
            body: 'Grant browser GPS permission explicitly or pick your city manually (e.g., Khulna or Dhaka). Coordinates are rounded to ~10 km granularity so raw location never leaks.',
          },
          {
            icon: Radar,
            title: '2. Atomic PostGIS Matching',
            body: 'A PostgreSQL RPC uses FOR UPDATE SKIP LOCKED and ST_DWithin to lock the closest eligible stranger without duplicate matches or race conditions.',
          },
          {
            icon: Lock,
            title: '3. Private Real-Time Chat',
            body: 'Once paired, messages flow inside a participant-only conversation protected by Row Level Security. Guest chats expire automatically.',
          },
        ].map((item) => (
          <Card key={item.title} className="space-y-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10 border border-cyan-400/20">
              <item.icon className="h-5 w-5 text-cyan-300" />
            </div>
            <h2 className="font-display text-lg font-semibold text-white">{item.title}</h2>
            <p className="text-sm leading-relaxed text-slate-400">{item.body}</p>
          </Card>
        ))}
      </div>

      <Card className="p-6 sm:p-8 space-y-5">
        <div className="flex items-center gap-2">
          <Database className="h-5 w-5 text-indigo-300" />
          <h2 className="font-display text-2xl font-bold text-white">9-Stage Radius Expansion</h2>
        </div>
        <p className="text-sm text-slate-400">
          Stages are stored in the backend <code className="font-mono text-xs text-cyan-200">platform_settings</code> table so admins can tune waiting periods and radii without redeploying the frontend.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/[0.08] text-xs uppercase text-slate-400">
              <tr>
                <th className="py-2.5 pr-4">Stage</th>
                <th className="py-2.5 pr-4">Search Area</th>
                <th className="py-2.5 pr-4">Scope</th>
                <th className="py-2.5">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {DEFAULT_RADIUS_STAGES.map((stage) => (
                <tr key={stage.stage}>
                  <td className="py-3 pr-4 font-mono text-cyan-300">#{stage.stage}</td>
                  <td className="py-3 pr-4 font-semibold text-white">{stage.label}</td>
                  <td className="py-3 pr-4"><Badge>{stage.scope.replace('_', ' ')}</Badge></td>
                  <td className="py-3 text-slate-400">{stage.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link to="/matching">
          <Button size="lg">Try Matching Now <ArrowRight className="h-4 w-4" /></Button>
        </Link>
        <Link to="/globe">
          <Button size="lg" variant="secondary"><Globe className="h-4 w-4" /> Explore Globe</Button>
        </Link>
        <Link to="/safety">
          <Button size="lg" variant="ghost"><ShieldCheck className="h-4 w-4" /> Safety Details</Button>
        </Link>
      </div>
    </div>
  );
}
