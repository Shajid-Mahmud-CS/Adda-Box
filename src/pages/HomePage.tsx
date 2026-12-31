import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Globe,
  ShieldCheck,
  MapPin,
  Radar,
  MessageSquareHeart,
  Sparkles,
  Lock,
  EyeOff,
  Flag,
  UserCheck,
  Activity,
  Users,
  Compass,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { GlobeFallback } from '@/components/globe/GlobeFallback';
import { DEFAULT_RADIUS_STAGES } from '@/constants/matching';
import { dataService } from '@/services/dataService';
import { cn } from '@/lib/utils';

const steps = [
  { num: '01', title: 'Enter as a guest', desc: 'Get a random, non-sequential alias instantly. No email, phone number, or signup required.', icon: UserCheck },
  { num: '02', title: 'Choose your preferences', desc: 'Pick local, national, or worldwide matching and choose your preferred language.', icon: Compass },
  { num: '03', title: 'Find a stranger', desc: 'Our engine searches nearby first (starting at 10 km) and gradually expands outward.', icon: Radar },
  { num: '04', title: 'Start chatting', desc: 'Talk in real time over a clean, text-only interface with typing indicators and safety tools.', icon: MessageSquareHeart },
  { num: '05', title: 'Meet someone new', desc: 'Skip gracefully, report abuse in one click, or end anytime without leaving permanent traces.', icon: Sparkles },
];

export function HomePage() {
  const navigate = useNavigate();

  const { data: stats } = useQuery({
    queryKey: ['platform-stats'],
    queryFn: () => dataService.getPlatformStats(),
    refetchInterval: 30000,
  });

  const { data: clusters = [] } = useQuery({
    queryKey: ['globe-clusters'],
    queryFn: () => dataService.getGlobeClusters(),
  });

  return (
    <div className="relative overflow-hidden font-display">
      {/* Subtle hero grid background */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[760px]" />

      {/* HERO SECTION */}
      <section className="relative rounded-3xl border border-white/[0.12] bg-white/[0.02] backdrop-blur-xl shadow-[0_0_30px_rgba(255,255,255,0.025),inset_0_1px_0_rgba(255,255,255,0.08)] mx-auto max-w-7xl px-4 pt-14 pb-20 sm:px-6 lg:px-8 lg:pt-15 lg:pb-22">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-7 space-y-7"
          >
            <Badge variant="cyan" className="py-1 px-3">
              <span className="h-1.5 w-1.5 rounded-full bg-red-300 animate-pulse" />
              Privacy-First Location Matching · Bangladesh &amp; Global
            </Badge>

            <h1 className="font-display text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[2.9rem] lg:leading-[1.08]">
              Somewhere in the world,{' '}
              <span className="text-gradient">someone is waiting</span> to meet you.
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg lg:text-[17px]">
              Meet strangers, discover new perspectives, and start meaningful conversations. No complicated registration. Just two strangers and one conversation.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <Button size="lg" onClick={() => navigate('/matching')} className="shadow-signal-lg">
                Start Chatting
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Link to="/globe">
                <Button size="lg" variant="outline">
                  <Globe className="h-4 w-4" />
                  Explore the Globe
                </Button>
              </Link>
            </div>

            {/* Trust micro-strip */}
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-red-400" />
                Zero signup required
              </span>
              <span className="inline-flex items-center gap-1.5">
                <EyeOff className="h-3.5 w-3.5 text-red-300" />
                GPS never exposed publicly
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-red-500" />
                One-click report &amp; block
              </span>
            </div>
          </motion.div>

          {/* Hero Interactive Globe Preview */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.65, delay: 0.1 }}
            className="lg:col-span-5 relative flex flex-col items-center"
          >
            <div className="pointer-events-none absolute inset-0 rounded-full bg-radial-glow blur-2xl" />
            <div className="relative">
              <GlobeFallback clusters={clusters} compact />
              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full glass-panel border border-red-500/25 px-3.5 py-1.5 text-xs text-slate-400 flex items-center gap-2 shadow-lg">
                <MapPin className="h-3.5 w-3.5 text-red-500" />
                <span>Starts nearby · Expands to Worldwide</span>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* LIVE ACTIVITY STRIP (Honest — distinguishes sample data vs real data!) */}
      <section className="relative border-y border-white/[0.06] bg-midnight-900/50">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2.5">
              <Activity className="h-4 w-4 text-cyan-300" />
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-200">
                Platform Activity
              </h2>
            </div>
            {stats?.isSampleData ? (
              <Badge variant="amber">
                Sample Data · Local Development Mode
              </Badge>
            ) : (
              <Badge variant="emerald">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 animate-pulse" />
                Live Database Metrics
              </Badge>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            {[
              {
                label: 'People online',
                value: stats?.onlineUsers ?? '—',
                icon: Users,
                accent: 'text-cyan-300',
              },
              {
                label: 'Active conversations',
                value: stats?.activeConversations ?? '—',
                icon: MessageSquareHeart,
                accent: 'text-teal-300',
              },
              {
                label: 'Countries represented',
                value: stats?.countriesRepresented ?? '—',
                icon: Globe,
                accent: 'text-indigo-300',
              },
            ].map((item) => (
              <Card key={item.label} className="p-5 flex items-center justify-between">
                <div>
                  <p className="text-xs font-medium text-slate-400">{item.label}</p>
                  <p className="mt-1 font-display text-3xl font-bold text-white tabular-nums">
                    {item.value}
                  </p>
                  {stats?.isSampleData && (
                    <p className="mt-0.5 text-[11px] text-amber-200/75">Illustrative dev preview</p>
                  )}
                </div>
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.04] border border-white/[0.07]">
                  <item.icon className={cn('h-5 w-5', item.accent)} />
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* SIGNATURE FEATURE: GRADUAL RADIUS EXPANSION */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <Badge variant="indigo" className="mb-3">
            <Radar className="h-3.5 w-3.5" />
            Intelligent Matching Engine
          </Badge>
          <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Nearby first. Never abruptly worldwide.
          </h2>
          <p className="mt-3 text-slate-400 leading-relaxed">
            If you join from Khulna, Two Strangers BD looks around your neighborhood first using PostgreSQL + PostGIS spherical calculations — only widening the search stage by stage if nobody is available right away.
          </p>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3 lg:grid-cols-9">
          {DEFAULT_RADIUS_STAGES.map((stage, idx) => (
            <motion.div
              key={stage.stage}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ delay: idx * 0.04 }}
              className="rounded-xl glass-panel p-3.5 border border-white/[0.07] hover:border-cyan-400/30 transition-colors"
            >
              <span className="font-mono text-[10px] text-cyan-300/80">Stage {stage.stage}</span>
              <p className="mt-1 font-display text-sm font-semibold text-white leading-tight">
                {stage.label}
              </p>
              <p className="mt-1.5 text-[11px] leading-snug text-slate-400">
                {stage.description}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-t border-white/[0.06] bg-midnight-900/35">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
              How It Works
            </h2>
            <p className="mt-3 text-slate-400">
              From landing page to a meaningful anonymous conversation in seconds.
            </p>
          </div>

          <div className="grid gap-5 md:grid-cols-5">
            {steps.map((step) => (
              <Card key={step.num} interactive className="p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-cyan-300">{step.num}</span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-400/10 border border-cyan-400/20">
                    <step.icon className="h-4 w-4 text-cyan-300" />
                  </div>
                </div>
                <h3 className="font-display text-base font-semibold text-white">{step.title}</h3>
                <p className="text-xs leading-relaxed text-slate-400">{step.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* GLOBE PREVIEW CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <Card className="relative overflow-hidden p-8 sm:p-12 border-cyan-400/20">
          <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />
          <div className="grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-4">
              <Badge variant="cyan">Interactive 3D Earth</Badge>
              <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
                Explore approximate activity around Bangladesh &amp; the world.
              </h2>
              <p className="text-slate-300 leading-relaxed max-w-xl">
                Spin our lazy-loaded Three.js globe to see aggregated regional clusters. Small regions are automatically suppressed (k-anonymity) so no individual user can ever be pinpointed.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/globe">
                  <Button size="lg">
                    <Globe className="h-4 w-4" />
                    Open Full Globe
                  </Button>
                </Link>
                <Link to="/how-it-works">
                  <Button size="lg" variant="secondary">
                    Learn the Matching Math
                  </Button>
                </Link>
              </div>
            </div>
            <div className="lg:col-span-5 flex justify-center">
              <GlobeFallback clusters={clusters} compact />
            </div>
          </div>
        </Card>
      </section>

      {/* SAFETY SECTION */}
      <section className="border-t border-white/[0.06] bg-midnight-900/40">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12">
            <div className="max-w-2xl">
              <Badge variant="emerald" className="mb-3">
                <ShieldCheck className="h-3.5 w-3.5" />
                Built for Safety &amp; Privacy
              </Badge>
              <h2 className="font-display text-3xl font-bold text-white sm:text-4xl">
                Anonymous, never reckless.
              </h2>
            </div>
            <Link to="/safety">
              <Button variant="outline">
                Read Safety Center <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: EyeOff,
                title: 'Approximate Location Only',
                desc: 'Precise GPS coordinates are coarsened and kept out of public APIs. Strangers only see privacy-safe distance bands.',
              },
              {
                icon: Lock,
                title: 'Row Level Security',
                desc: 'Every database table uses PostgreSQL RLS policies so only conversation participants can read or send messages.',
              },
              {
                icon: Flag,
                title: 'Report & Block Instantly',
                desc: 'Flag harmful behavior in two taps and permanently prevent re-matching with blocked strangers.',
              },
              {
                icon: MessageSquareHeart,
                title: 'Text-Only by Design',
                desc: 'No unmoderated image, audio, or video uploads — keeping conversations focused, lightweight, and safer.',
              },
            ].map((item) => (
              <Card key={item.title} interactive className="space-y-3 p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-400/10 border border-teal-400/20">
                  <item.icon className="h-5 w-5 text-teal-300" />
                </div>
                <h3 className="font-display text-lg font-semibold text-white">{item.title}</h3>
                <p className="text-sm leading-relaxed text-slate-400">{item.desc}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
