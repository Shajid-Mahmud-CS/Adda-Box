import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MapPin,
  Radar,
  Globe,
  Navigation,
  X,
  CheckCircle2,
  Shield,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Select } from '@/components/ui/Input';
import { TurnstileWidget } from '@/components/auth/TurnstileWidget';
import { MANUAL_REGIONS } from '@/constants/matching';
import { SUPPORTED_LANGUAGES } from '@/constants/safety';
import { APP_MODE } from '@/lib/supabase';
import { regionToApproxLocation, requestBrowserLocation } from '@/services/geolocation';
import { useSessionStore } from '@/store/useSessionStore';
import { useChatStore } from '@/store/useChatStore';
import { toast } from '@/components/ui/Toast';
import type { MatchingMode } from '@/types';

const modes: { id: MatchingMode; title: string; subtitle: string; icon: typeof MapPin }[] = [
  { id: 'local', title: 'Local First', subtitle: '10 km → expands gradually', icon: MapPin },
  { id: 'national', title: 'Bangladesh', subtitle: 'Across all 8 divisions', icon: Radar },
  { id: 'worldwide', title: 'Worldwide', subtitle: 'Global conversation pool', icon: Globe },
];

export function MatchingPage() {
  const navigate = useNavigate();
  const {
    currentLocation,
    setLocation,
    preferences,
    updatePreferences,
    user,
    guestSession,
  } = useSessionStore();
  const {
    matchState,
    stages,
    currentStageIndex,
    statusMessage,
    loadStages,
    startMatching,
    cancelMatching,
    resetToIdle,
  } = useChatStore();

  useEffect(() => {
    void loadStages();
  }, [loadStages]);

  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState('');
  const [turnstileToken, setTurnstileToken] = useState('');

  const isSearching =
    matchState === 'INITIALIZING' ||
    matchState === 'SEARCHING' ||
    matchState === 'EXPANDING_RADIUS' ||
    matchState === 'MATCH_FOUND' ||
    matchState === 'CONNECTING';

  // Auto-navigate to /chat when state reaches CHATTING
  useEffect(() => {
    if (matchState === 'CHATTING') {
      navigate('/chat');
    }
  }, [matchState, navigate]);

  const handleRequestGps = async () => {
    setLocating(true);
    setLocError('');
    const result = await requestBrowserLocation();
    setLocating(false);
    if (result.ok && result.location) {
      setLocation(result.location);
      updatePreferences({ allowLocationPermission: true });
      toast.success('Approximate region detected', `Coarsened to ~${result.location.city}, ${result.location.country}`);
    } else {
      setLocError(result.error || 'Unable to read location.');
    }
  };

  const handleManualRegionChange = (regionId: string) => {
    setLocError('');
    updatePreferences({ preferredRegionId: regionId, allowLocationPermission: false });
    setLocation(regionToApproxLocation(regionId));
  };

  const handleStart = () => {
    if (preferences.matchingMode === 'worldwide') {
      setLocation(regionToApproxLocation('worldwide'));
    }
    startMatching(turnstileToken || undefined);
  };

  const currentStage = stages[currentStageIndex] || stages[0];

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center mb-10 space-y-3">
        <Badge variant={APP_MODE === 'live' ? 'emerald' : 'amber'}>
          {APP_MODE === 'live' ? 'Live PostGIS Queue' : 'Development Mode · Simulated Match'}
        </Badge>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
          {isSearching ? 'Finding your next conversation' : 'Ready to meet a stranger?'}
        </h1>
        <p className="text-sm sm:text-base text-slate-400 max-w-xl mx-auto">
          {user
            ? `Signed in as ${user.displayName}. Your chat history can be saved to your account.`
            : guestSession
              ? `Chatting anonymously as ${guestSession.displayName}. No registration needed.`
              : 'An anonymous, expiring guest alias will be created automatically when you start.'}
        </p>
      </div>

      <AnimatePresence mode="wait">
        {!isSearching ? (
          <motion.div
            key="setup"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="grid gap-6 lg:grid-cols-12"
          >
            {/* Left: Matching Mode & Location */}
            <Card className="lg:col-span-7 space-y-6">
              <div>
                <h2 className="text-base font-semibold text-white mb-3">1. Matching Range</h2>
                <div className="grid gap-2.5 sm:grid-cols-3">
                  {modes.map((m) => {
                    const active = preferences.matchingMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => updatePreferences({ matchingMode: m.id })}
                        className={`rounded-xl border p-3.5 text-left transition-all focus-ring ${
                          active
                            ? 'border-cyan-400/60 bg-cyan-400/10 shadow-signal-sm'
                            : 'border-white/[0.08] bg-midnight-950/50 hover:border-white/20'
                        }`}
                      >
                        <m.icon className={`h-4 w-4 mb-2 ${active ? 'text-cyan-300' : 'text-slate-400'}`} />
                        <p className="text-sm font-semibold text-white">{m.title}</p>
                        <p className="mt-0.5 text-[11px] text-slate-400">{m.subtitle}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-white">2. Approximate Region</h2>
                  <Badge variant="cyan" className="text-[11px]">
                    <MapPin className="h-3 w-3" />
                    {currentLocation.city}{currentLocation.country !== 'Global' ? `, ${currentLocation.country}` : ''}
                  </Badge>
                </div>

                <p className="text-xs text-slate-400 leading-relaxed">
                  Exact GPS coordinates are never shown to strangers. Select your city manually or opt into browser geolocation (coarsened to ~10 km).
                </p>

                <div className="grid gap-3 sm:grid-cols-2">
                  <Select
                    label="Manual region fallback"
                    value={preferences.preferredRegionId}
                    onChange={(e) => handleManualRegionChange(e.target.value)}
                  >
                    {MANUAL_REGIONS.map((r) => (
                      <option key={r.id} value={r.id} className="bg-midnight-900">
                        {r.name} {r.country !== 'Global' ? `(${r.country})` : ''}
                      </option>
                    ))}
                  </Select>

                  <Select
                    label="Preferred language"
                    value={preferences.language}
                    onChange={(e) => updatePreferences({ language: e.target.value })}
                  >
                    {SUPPORTED_LANGUAGES.map((l) => (
                      <option key={l.code} value={l.code} className="bg-midnight-900">
                        {l.label} — {l.nativeLabel}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleRequestGps}
                    loading={locating}
                  >
                    <Navigation className="h-3.5 w-3.5 text-cyan-300" />
                    Use My Approximate Location
                  </Button>
                  <span className="text-[11px] text-slate-500">
                    Explicit browser permission requested only on click.
                  </span>
                </div>

                {locError && (
                  <p className="rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                    {locError}
                  </p>
                )}
              </div>

              <TurnstileWidget onVerify={setTurnstileToken} onExpire={() => setTurnstileToken('')} />

              <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-white/[0.06]">
                <p className="text-xs text-slate-400 flex items-center gap-1.5">
                  <Shield className="h-3.5 w-3.5 text-teal-300 shrink-0" />
                  {turnstileToken ? 'Human check passed.' : 'Blocked strangers are automatically excluded.'}
                </p>
                <Button size="lg" onClick={handleStart} className="w-full sm:w-auto">
                  <Sparkles className="h-4 w-4" />
                  Find a Stranger
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </Card>

            {/* Right: Visual Stage Explanation */}
            <Card className="lg:col-span-5 space-y-4">
              <h2 className="text-base font-semibold text-white">Expansion Roadmap</h2>
              <p className="text-xs text-slate-400">
                Your search starts tightly around you and expands stage by stage until an eligible match is found.
              </p>

              <div className="space-y-1.5">
                {stages.map((s) => {
                  const isStart =
                    (preferences.matchingMode === 'local' && s.stage === 1) ||
                    (preferences.matchingMode === 'national' && s.stage === 7) ||
                    (preferences.matchingMode === 'worldwide' && s.stage === 9);
                  return (
                    <div
                      key={s.stage}
                      className={`flex items-center justify-between rounded-lg px-3 py-2 text-xs border ${
                        isStart
                          ? 'border-cyan-400/40 bg-cyan-400/10 text-cyan-100'
                          : 'border-white/[0.05] bg-midnight-950/40 text-slate-400'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="font-mono text-[10px] opacity-75">#{s.stage}</span>
                        <span className="font-medium text-slate-200">{s.label}</span>
                      </span>
                      <span className="text-[11px]">{isStart ? 'Starts here' : s.scope.replace('_', ' ')}</span>
                    </div>
                  );
                })}
              </div>

              {matchState === 'CANCELLED' && (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs text-slate-300 flex items-center justify-between">
                  <span>Previous search cancelled.</span>
                  <button
                    type="button"
                    onClick={resetToIdle}
                    className="text-cyan-300 hover:underline"
                  >
                    Clear
                  </button>
                </div>
              )}
            </Card>
          </motion.div>
        ) : (
          <motion.div
            key="searching"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            className="mx-auto max-w-2xl"
          >
            <Card className="p-8 sm:p-10 text-center space-y-7 border-cyan-400/20">
              {/* Animated Radar */}
              <div className="relative mx-auto flex h-44 w-44 items-center justify-center">
                <span className="absolute inset-0 rounded-full border border-cyan-400/25 animate-radar-ping" />
                <span
                  className="absolute inset-4 rounded-full border border-indigo-400/25 animate-radar-ping"
                  style={{ animationDelay: '0.8s' }}
                />
                <span className="absolute inset-8 rounded-full border border-white/10" />
                <div className="relative z-10 flex h-20 w-20 flex-col items-center justify-center rounded-full bg-gradient-to-br from-cyan-400/20 to-indigo-500/20 border border-cyan-300/40 shadow-signal-lg">
                  {matchState === 'MATCH_FOUND' || matchState === 'CONNECTING' ? (
                    <CheckCircle2 className="h-8 w-8 text-emerald-300" />
                  ) : (
                    <>
                      <Radar className="h-6 w-6 text-cyan-300 animate-spin" style={{ animationDuration: '4s' }} />
                      <span className="mt-0.5 font-mono text-[10px] text-cyan-100">
                        {currentStage.label}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <p className="font-mono text-xs uppercase tracking-widest text-cyan-300">
                  State: {matchState}
                </p>
                <h2 className="font-display text-2xl font-semibold text-white">
                  {statusMessage}
                </h2>
                <p className="text-xs text-slate-400">
                  Origin region: {currentLocation.city} · Stage {currentStage.stage} of {stages.length}
                </p>
              </div>

              {/* Stage Progress Bar */}
              <div className="space-y-2">
                <div className="grid grid-cols-9 gap-1.5">
                  {stages.map((s, idx) => (
                    <div
                      key={s.stage}
                      title={`${s.label}: ${s.description}`}
                      className={`h-2 rounded-full transition-all duration-500 ${
                        idx < currentStageIndex
                          ? 'bg-teal-400'
                          : idx === currentStageIndex
                            ? 'bg-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.8)]'
                            : 'bg-white/10'
                      }`}
                    />
                  ))}
                </div>
                <div className="flex justify-between text-[11px] font-mono text-slate-500">
                  <span>10 km</span>
                  <span>Bangladesh</span>
                  <span>Worldwide</span>
                </div>
              </div>

              <div className="pt-2">
                <Button variant="danger" onClick={cancelMatching}>
                  <X className="h-4 w-4" />
                  Cancel Search
                </Button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
