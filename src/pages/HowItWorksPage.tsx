import { Link } from 'react-router-dom';
import {
  Radar,
  Lock,
  MapPin,
  Globe,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';

export function HowItWorksPage() {
  const fullText =
    'A simple way to meet new people, discover conversations, and connect beyond your usual circle.';

  const [displayedText, setDisplayedText] = useState('');

  useEffect(() => {
    let index = 0;

    const typingInterval = window.setInterval(() => {
      index++;
      setDisplayedText(fullText.slice(0, index));

      if (index >= fullText.length) {
        window.clearInterval(typingInterval);
      }
    }, 32);

    return () => window.clearInterval(typingInterval);
  }, []);

  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % 3);
    }, 1800);

    return () => window.clearInterval(interval);
  }, []);

  const steps = [
    {
      icon: MapPin,
      title: '1. Choose Your Location',
      body: "Allow approximate location access or manually select your city. Your precise coordinates aren't publicly displayed.",
    },
    {
      icon: Radar,
      title: '2. Find Your Stranger',
      body: 'Our matching system searches for another available person, starting nearby and gradually expanding the search area.',
    },
    {
      icon: Lock,
      title: '3. Private Real-Time Chat',
      body: 'Start chatting with your matched stranger in a secure, private chat room. No personal info is shared.',
    },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-7 space-y-12">

      {/* HERO SECTION */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2, ease: 'easeInOut' }}
        className="space-y-4 text-center max-w-3xl mx-auto"
      >

        <div>
          <Badge variant="cyan" className="mb-4">
            How It Works &amp; Flow
          </Badge>
        </div>

        <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-100">
          Start you adda Today !
        </h1>

        <p className="text-slate-400 text-md w-full min-h-[48px] leading-relaxed">
          {displayedText}
        </p>
      </motion.div>

      {/* PROCESS CARDS */}
      <div className="grid gap-5 md:grid-cols-3 mx-0 md:mx-8">

        {steps.map((item, index) => (
          <motion.div
            key={item.title}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{
              duration: 0.9,
              delay: 0.2 + index * 0.15,
              ease: 'easeInOut',
            }}
          >
            <Card
              className={`
                group relative overflow-hidden
                space-y-4
                border border-white/[0.07]
                shadow-gray-800 shadow-sm
                transition-all duration-500 ease-out
                hover:-translate-y-2
                hover:border-red-500/30
                hover:shadow-red-600/20
                hover:shadow-xl
                ${activeStep === index
                  ? 'scale-105 -translate-y-2 border-red-500/30 shadow-red-600/20 shadow-xl'
                  : 'scale-100'
                }
              `}
              style={{
                animationDelay: `${0.25 + index * 0.18}s`,
              }}
            >

              {/* Subtle hover glow */}
              <div className="absolute -right-12 -top-12 h-30 w-32 rounded-full bg-red-500/[0.04] blur-3xl transition-all duration-500 group-hover:bg-red-500/[0.12]" />

              {/* ICON */}
              <div className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-white/[0.02] border border-white/[0.07] transition-all duration-500 group-hover:border-red-500/30 group-hover:bg-red-500/[0.06] group-hover:scale-110">

                <item.icon className="h-5 w-5 text-red-500 transition-transform duration-500 group-hover:scale-110" />

              </div>

              {/* TEXT */}
              <h2 className="relative font-display text-lg font-semibold text-white transition-colors duration-300 group-hover:text-red-400">
                {item.title}
              </h2>

              <p className="relative text-sm leading-relaxed text-slate-400">
                {item.body}
              </p>

            </Card>
          </motion.div>
        ))}

      </div>

      {/* ACTION BUTTONS */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{
          duration: 1,
          delay: 0.7,
          ease: 'easeInOut',
        }}
        className="flex flex-wrap items-center justify-center gap-3"
      >

        <Link to="/matching">
          <Button size="lg">
            Try Matching Now
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Button>
        </Link>

        <Link to="/globe">
          <Button size="lg" variant="secondary">
            <Globe className="h-4 w-4" />
            Explore Globe
          </Button>
        </Link>

        <Link to="/safety">
          <Button size="lg" variant="ghost">
            <ShieldCheck className="h-4 w-4" />
            Safety Details
          </Button>
        </Link>

      </motion.div>

    </div>
  );
}
