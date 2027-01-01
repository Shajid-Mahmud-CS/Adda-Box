import { Link } from 'react-router-dom';
import { ShieldCheck, EyeOff, Lock, Flag, Ban, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export function SafetyPage() {
  const [activeCard, setActiveCard] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveCard((prev) => (prev + 1) % 4);
    }, 1800);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">

      {/* HEADER */}
      <motion.div
        initial={{ opacity: 0, y: 25 }}
        animate={{ opacity: 1, y: 0 }}
         transition={{ duration: 1.2, ease: 'easeInOut' }}
        className="space-y-3 text-center max-w-2xl mx-auto"
      >
        <Badge variant="emerald">
          <ShieldCheck className="h-3.5 w-3.5" /> Safety Center
        </Badge>

        <h1 className="font-display text-3xl sm:text-5xl lg:text-4xl font-bold text-slate-100">
          Your Safety Comes First
        </h1>

        <p className="text-slate-400 text-md w-full min-h-[48px] leading-relaxed">
          How Adda Box BD protects anonymity, location privacy, and respectful conversations and honest limits you should always know.
        </p>
      </motion.div>

      {/* SAFETY CARDS */}
      <div className="grid gap-5 md:grid-cols-2">
        {[
          {
            icon: EyeOff,
            title: 'Location Privacy',
            desc: 'Your exact GPS coordinates are not shared with strangers. Location is used for nearby matching, subject to your location permissions and the platforms actual implementation.',
          },
          {
            icon: Lock,
            title: 'Anonymous by Default',
            desc: 'Users can start conversations without creating an account. Avoid exposing personal details, and explain what information the platform actually collects.'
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
        ].map((item, index) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0, y: 35 }}
            animate={{
              opacity: 1,
              y: activeCard === index ? -8 : 0,
              scale: activeCard === index ? 1.045 : 1,
              boxShadow:
                activeCard === index
                  ? '0 15px 40px rgba(220, 38, 38, 0.18)'
                  : '0 0px 0px rgba(0, 0, 0, 0)',
            }}
            transition={{
              opacity: {
                duration: 0.7,
                delay: index * 0.12,
              },
              y: {
                duration: 0.8,
                ease: [0.22, 1, 0.36, 1],
              },
              scale: {
                duration: 0.8,
                ease: [0.22, 1, 0.36, 1],
              },
              boxShadow: {
                duration: 0.8,
                ease: 'easeInOut',
              },
            }}
            className="relative z-0 hover:z-10"
          >
            <Card
              className={`
                group relative overflow-hidden space-y-3
                border transition-colors duration-700
                ${activeCard === index
                  ? 'border-red-500/40'
                  : 'border-white/[0.07]'
                }
                hover:border-red-500/40
              `}
            >

              {/* SUBTLE RED GLOW */}
              <div
                className={`
                  absolute -right-12 -top-12 h-32 w-32 rounded-full
                  bg-red-500/[0.03] blur-3xl
                  transition-all duration-700
                  ${activeCard === index
                    ? 'bg-red-500/[0.15]'
                    : 'group-hover:bg-red-500/[0.12]'
                  }
                `}
              />

              {/* ICON */}
              <div
                className={`
                  relative flex h-11 w-11 items-center justify-center
                  rounded-xl bg-white/[0.02]
                  border transition-all duration-500
                  ${activeCard === index
                    ? 'border-red-500/40 bg-red-500/[0.08] scale-110'
                    : 'border-white/[0.07] group-hover:border-red-500/30 group-hover:bg-red-500/[0.06] group-hover:scale-110'
                  }
                `}
              >
                <item.icon
                  className={`
                    h-5 w-5 text-red-500
                    transition-transform duration-500
                    ${activeCard === index
                      ? 'scale-110'
                      : 'group-hover:scale-110 group-hover:rotate-6'
                    }
                  `}
                />
              </div>

              {/* TEXT */}
              <h2 className="relative font-display text-lg font-semibold text-white transition-colors duration-500 group-hover:text-red-400">
                {item.title}
              </h2>

              <p className="relative text-sm leading-relaxed text-slate-400 text-justify">
                {item.desc}
              </p>

            </Card>
          </motion.div>
        ))}
      </div>

      {/* SECURITY REMINDERS */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{
          duration: 0.9,
          delay: 0.6,
          ease: 'easeOut',
        }}
      >
        <Card className="p-6 sm:p-8 border-amber-400/20 space-y-4">
          <div className="flex items-center gap-2 text-amber-300">
            <AlertTriangle className="h-5 w-5 shrink-0" />
            <h2 className="font-display text-xl font-semibold">
              Honest Security Reminders
            </h2>
          </div>

          <ul className="space-y-2.5 text-sm text-slate-300">
            {[
              'Never share your password, NID/passport, home address, bank/bKash PIN, or private photos with strangers.',
              'Browser GPS can be spoofed by VPNs or developer tools — treat approximate distance bands as helpful context, not verified identity.',
              'No anonymous chat platform can guarantee 100% prevention of rude messages. Leave, block, and report immediately if you feel uncomfortable.',
              'If someone threatens physical harm or illegal activity, contact local emergency services immediately.',
            ].map((tip) => (
              <li key={tip} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-red-300 shrink-0 mt-0.5" />
                <span>{tip}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link to="/guidelines">
              <Button variant="secondary">Community Guidelines</Button>
            </Link>

            <Link to="/privacy">
              <Button variant="ghost">Privacy Policy</Button>
            </Link>
          </div>
        </Card>
      </motion.div>

    </div>
  );
}
