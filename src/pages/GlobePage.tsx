import { Suspense, lazy, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Play,
  Pause,
  RotateCcw,
  ZoomIn,
  ZoomOut,
  ShieldCheck,
  MapPin,
  Users,
  MessageSquare,
  Globe2,
} from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { GlobeFallback } from '@/components/globe/GlobeFallback';
import { dataService } from '@/services/dataService';
import { countryCodeToFlag } from '@/lib/utils';
import type { GlobeActivityCluster } from '@/types';

const InteractiveGlobe = lazy(() => import('@/components/globe/InteractiveGlobe'));

export function GlobePage() {
  const { data: clusters = [] } = useQuery({
    queryKey: ['globe-clusters'],
    queryFn: () => dataService.getGlobeClusters(),
  });

  const [autoRotate, setAutoRotate] = useState(true);
  const [selected, setSelected] = useState<GlobeActivityCluster | null>(null);
  const [altitude, setAltitude] = useState(2.1);
  const [resetSignal, setResetSignal] = useState(0);
  const [countryFilter, setCountryFilter] = useState('ALL');
  const [useLiteMode, setUseLiteMode] = useState(false);

  const countries = useMemo(() => {
    const map = new Map<string, string>();
    clusters.forEach((c) => map.set(c.countryCode, c.country));
    return Array.from(map.entries());
  }, [clusters]);

  const visibleClusters = useMemo(
    () => (countryFilter === 'ALL' ? clusters : clusters.filter((c) => c.countryCode === countryFilter)),
    [clusters, countryFilter]
  );

  const focusCoords = selected
    ? { lat: selected.lat, lng: selected.lng, altitude }
    : countryFilter !== 'ALL' && visibleClusters[0]
      ? { lat: visibleClusters[0].lat, lng: visibleClusters[0].lng, altitude: 1.6 }
      : null;

  const isSample = clusters.some((c) => c.isSampleData);

  const handleReset = () => {
    setSelected(null);
    setCountryFilter('ALL');
    setAltitude(2.1);
    setResetSignal((n) => n + 1);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="cyan">
              <Globe2 className="h-3.5 w-3.5" /> Interactive 3D Earth
            </Badge>
            {isSample && (
              <Badge variant="amber">Sample Regional Data · Dev Mode</Badge>
            )}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">
            Explore Global Activity
          </h1>
          <p className="text-sm text-slate-400 max-w-2xl">
            Regional markers show approximate aggregated clusters only. Small groups are suppressed automatically so no individual user&apos;s location can be identified.
          </p>
        </div>

        <Link to="/matching">
          <Button>Start Chatting Nearby</Button>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Globe viewport */}
        <Card className="lg:col-span-8 p-4 sm:p-6 flex flex-col items-center justify-between min-h-[460px] relative overflow-hidden">
          <div className="w-full flex flex-wrap items-center justify-between gap-2 mb-3 z-10">
            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setAutoRotate((r) => !r)}
              >
                {autoRotate ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {autoRotate ? 'Pause' : 'Rotate'}
              </Button>
              <Button
                variant="secondary"
                size="icon"
                aria-label="Zoom in"
                onClick={() => setAltitude((a) => Math.max(1.15, a - 0.3))}
              >
                <ZoomIn className="h-4 w-4" />
              </Button>
              <Button
                variant="secondary"
                size="icon"
                aria-label="Zoom out"
                onClick={() => setAltitude((a) => Math.min(3.2, a + 0.3))}
              >
                <ZoomOut className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleReset}
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset
              </Button>
            </div>

            <button
              type="button"
              onClick={() => setUseLiteMode((v) => !v)}
              className="rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-300 hover:bg-white/[0.05] transition-colors"
            >
              {useLiteMode ? 'Switch to 3D Globe' : 'Low-GPU Mode'}
            </button>
          </div>

          <div className="flex w-full flex-1 items-center justify-center">
            {useLiteMode ? (
              <GlobeFallback
                clusters={visibleClusters}
                selectedId={selected?.id}
                onSelectCluster={setSelected}
              />
            ) : (
              <Suspense fallback={<GlobeFallback clusters={visibleClusters} />}>
                <InteractiveGlobe
                  clusters={visibleClusters}
                  autoRotate={autoRotate}
                  onSelectCluster={setSelected}
                  focusCoords={focusCoords}
                  resetSignal={resetSignal}
                  width={Math.min(540, typeof window !== 'undefined' ? window.innerWidth - 64 : 520)}
                  height={440}
                />
              </Suspense>
            )}
          </div>

          {/* Activity Legend */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-5 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-cyan-400" />
              Bangladesh clusters
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-indigo-400" />
              International clusters
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-300" />
              Aggregated only (k ≥ 3)
            </span>
          </div>
        </Card>

        {/* Right sidebar: Country selection + Region stats */}
        <div className="lg:col-span-4 space-y-4">
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-white">Filter by Country</h2>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCountryFilter('ALL');
                  setSelected(null);
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors ${
                  countryFilter === 'ALL'
                    ? 'border-cyan-400/50 bg-cyan-400/15 text-cyan-200'
                    : 'border-white/10 text-slate-400 hover:text-white'
                }`}
              >
                All ({clusters.length})
              </button>
              {countries.map(([code, name]) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => {
                    setCountryFilter(code);
                    setSelected(null);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium border transition-colors ${
                    countryFilter === code
                      ? 'border-cyan-400/50 bg-cyan-400/15 text-cyan-200'
                      : 'border-white/10 text-slate-400 hover:text-white'
                  }`}
                >
                  {countryCodeToFlag(code)} {name}
                </button>
              ))}
            </div>
          </Card>

          {selected && (
            <Card className="p-5 border-cyan-400/30 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-cyan-300 font-medium">Selected Region</p>
                  <h3 className="font-display text-xl font-bold text-white">
                    {countryCodeToFlag(selected.countryCode)} {selected.regionName}
                  </h3>
                  <p className="text-xs text-slate-400">{selected.country}</p>
                </div>
                {selected.isSampleData && <Badge variant="amber">Sample</Badge>}
              </div>
              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="rounded-xl bg-midnight-950/60 p-3 border border-white/[0.06]">
                  <p className="text-[11px] text-slate-400 flex items-center gap-1">
                    <Users className="h-3 w-3 text-cyan-300" /> Approx. active
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-white">~{selected.activeUsers}</p>
                </div>
                <div className="rounded-xl bg-midnight-950/60 p-3 border border-white/[0.06]">
                  <p className="text-[11px] text-slate-400 flex items-center gap-1">
                    <MessageSquare className="h-3 w-3 text-indigo-300" /> Active chats
                  </p>
                  <p className="mt-1 font-display text-2xl font-bold text-white">~{selected.activeConversations}</p>
                </div>
              </div>
            </Card>
          )}

          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold text-white">Regional Clusters</h2>
            <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
              {visibleClusters.map((cluster) => (
                <button
                  key={cluster.id}
                  type="button"
                  onClick={() => setSelected(cluster)}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-xs border transition-colors ${
                    selected?.id === cluster.id
                      ? 'border-cyan-400/50 bg-cyan-400/10'
                      : 'border-white/[0.06] bg-midnight-950/40 hover:border-white/15'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <MapPin className={`h-3.5 w-3.5 shrink-0 ${cluster.countryCode === 'BD' ? 'text-cyan-300' : 'text-indigo-300'}`} />
                    <span className="truncate font-medium text-slate-200">
                      {cluster.regionName}, {cluster.country}
                    </span>
                  </span>
                  <span className="font-mono text-cyan-200 shrink-0 ml-2">~{cluster.activeUsers}</span>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
