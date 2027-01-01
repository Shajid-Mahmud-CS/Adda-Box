
import { Link } from 'react-router-dom';
import { Globe2, Code2, HeartHandshake, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';

export function AboutPage() {
  const [activeCard, setActiveCard] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveCard((prev) => (prev + 1) % 3);
    }, 1800);

    return () => window.clearInterval(interval);
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 space-y-10">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2, ease: 'easeInOut' }}
        className="space-y-3"
      >
        <Badge variant="indigo">About Adda Box BD</Badge>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-100">
          Built for spontaneous, respectful connection
        </h1>
        <p className="text-slate-400 text-md w-full min-h-[48px] leading-relaxed">
          Adda Box BD began with a simple question: what if meeting a stranger online started closer to home, around your own city or campus in Bangladesh and gently widened to the whole planet only when needed?
        </p>
      </motion.div>

      <div className="grid gap-5 sm:grid-cols-3">
        {[
          {
            icon: Globe2,
            title: 'Local Roots, Global Reach',
            desc: 'Tuned for Khulna, Dhaka, Chattogram, Rajshahi, Sylhet, Barishal, Rangpur, Mymensingh and open worldwide.',
          },
          {
            icon: Code2,
            title: 'Zero-Budget Open Stack',
            desc: 'React, Vite, TypeScript, Tailwind CSS, Three.js, Supabase free tier, PostgreSQL + PostGIS, and Cloudflare Turnstile.',
          },
          {
            icon: HeartHandshake,
            title: 'Privacy Respecting',
            desc: 'No forced signups, no ad-tracking pixels, no selling location histories, and ephemeral guest sessions.',
          },
        ].map((item, index) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0 }}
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
                duration: 0.9,
                delay: index * 0.2,
                ease: 'easeInOut',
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
                group relative overflow-hidden space-y-2.5 p-5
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
              <h2 className="relative font-display text-base font-semibold text-white transition-colors duration-500 group-hover:text-red-400">
                {item.title}
              </h2>

              <p className="relative text-xs leading-relaxed text-slate-400">
                {item.desc}
              </p>
            </Card>
          </motion.div>
        ))}
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{
          duration: 1.2,
          delay: 0.7,
          ease: 'easeInOut',
        }}
      >
        <Card className="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-cyan-400/20">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Start a conversation today
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              One click, no registration, two people.
            </p>
          </div>
          <Link to="/matching">
            <Button size="lg">
              <Sparkles className="h-4 w-4" /> Start Chatting Now
            </Button>
          </Link>
        </Card>
      </motion.div>
    </div>
  );
}
