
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

const InteractiveGlobe = lazy(
  () => import('@/components/globe/InteractiveGlobe')
);

export function GlobePage() {
  const { data: clusters = [] } = useQuery({
    queryKey: ['globe-clusters'],
    queryFn: () => dataService.getGlobeClusters(),
  });

  const [autoRotate, setAutoRotate] = useState(true);
  const [selected, setSelected] =
    useState<GlobeActivityCluster | null>(null);

  const [altitude, setAltitude] = useState(2.1);
  const [resetSignal, setResetSignal] = useState(0);

  const [countryFilter, setCountryFilter] = useState('ALL');
  const [useLiteMode, setUseLiteMode] = useState(true);

  const countries = useMemo(() => {
    const map = new Map<string, string>();

    clusters.forEach((cluster) => {
      map.set(cluster.countryCode, cluster.country);
    });

    return Array.from(map.entries());
  }, [clusters]);

  const visibleClusters = useMemo(
    () =>
      countryFilter === 'ALL'
        ? clusters
        : clusters.filter(
          (cluster) => cluster.countryCode === countryFilter
        ),
    [clusters, countryFilter]
  );

  // Always provide coordinates and current altitude.
  // This makes zoom work even when no region is selected.
  const focusCoords = useMemo(() => {
    if (selected) {
      return {
        lat: selected.lat,
        lng: selected.lng,
        altitude,
      };
    }

    if (countryFilter !== 'ALL' && visibleClusters[0]) {
      return {
        lat: visibleClusters[0].lat,
        lng: visibleClusters[0].lng,
        altitude,
      };
    }

    return {
      lat: 23.6,
      lng: 89.8,
      altitude,
    };
  }, [selected, countryFilter, visibleClusters, altitude]);

  const isSample = clusters.some(
    (cluster) => cluster.isSampleData
  );

  const handleZoomIn = () => {
    setAltitude((current) =>
      Math.max(1.15, Number((current - 0.25).toFixed(2)))
    );
  };

  const handleZoomOut = () => {
    setAltitude((current) =>
      Math.min(3.2, Number((current + 0.25).toFixed(2)))
    );
  };

  const handleReset = () => {
    setSelected(null);
    setCountryFilter('ALL');
    setAltitude(2.1);
    setAutoRotate(true);
    setResetSignal((current) => current + 1);
  };

  return (
    <div className="globe-page-enter mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Page header */}
      <div className="globe-header-enter mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="cyan">
              <Globe2 className="h-3.5 w-3.5" />
              Interactive 3D Earth
            </Badge>

            {isSample && (
              <Badge variant="amber">
                Sample Regional Data · Dev Mode
              </Badge>
            )}
          </div>

          <h1 className="font-display text-3xl font-bold text-slate-100 sm:text-4xl">
            Explore Global Activity
          </h1>

          <p className="max-w-2xl text-sm text-slate-400">
            Regional markers show approximate aggregated clusters only.
            Small groups are suppressed automatically so no individual
            user's location can be identified.
          </p>
        </div>

        <Link to="/matching">
          <Button>Start Chatting Nearby</Button>
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Globe viewport */}
        <Card className="globe-viewport-enter shadow-lg shadow-red-600/10 relative flex min-h-[460px] flex-col items-center justify-between overflow-hidden p-4 sm:p-6 lg:col-span-8 bg-black/80">
          {/* Globe controls */}
          <div className="z-10 mb-3 flex w-full flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setAutoRotate((current) => !current)}
              >
                {autoRotate ? (
                  <Pause className="h-3.5 w-3.5" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}

                {autoRotate ? 'Pause' : 'Rotate'}
              </Button>

              <Button
                variant="secondary"
                size="icon"
                aria-label="Zoom in"
                disabled={altitude <= 1.15}
                onClick={handleZoomIn}
              >
                <ZoomIn className="h-4 w-4" />
              </Button>

              <Button
                variant="secondary"
                size="icon"
                aria-label="Zoom out"
                disabled={altitude >= 3.2}
                onClick={handleZoomOut}
              >
                <ZoomOut className="h-4 w-4" />
              </Button>

              <Button
                variant="ghost"
                size="sm"
                onClick={handleReset}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            </div>

            <button
              type="button"
              onClick={() => setUseLiteMode((current) => !current)}
              className="rounded-lg border border-white/10 px-2.5 py-1.5 text-[11px] text-slate-300 transition-colors hover:bg-white/[0.05]"
            >
              {useLiteMode
                ? 'Switch to 3D Globe'
                : 'Low-GPU Mode'}
            </button>
          </div>

          {/* Globe */}
          <div className="flex w-full flex-1 items-center justify-center">
            {useLiteMode ? (
              <GlobeFallback
                key={resetSignal}
                clusters={visibleClusters}
                selectedId={selected?.id}
                onSelectCluster={setSelected}
                autoRotate={autoRotate}
                zoom={altitude}
              />
            ) : (
              <Suspense
                fallback={
                  <GlobeFallback
                    key={resetSignal}
                    clusters={visibleClusters}
                    selectedId={selected?.id}
                    onSelectCluster={setSelected}
                    autoRotate={autoRotate}
                    zoom={altitude}
                  />
                }
              >
                <InteractiveGlobe
                  clusters={visibleClusters}
                  autoRotate={autoRotate}
                  onSelectCluster={setSelected}
                  focusCoords={focusCoords}
                  resetSignal={resetSignal}
                  width={Math.min(
                    540,
                    typeof window !== 'undefined'
                      ? window.innerWidth - 64
                      : 520
                  )}
                  height={440}
                />
              </Suspense>
            )}
          </div>

          {/* Activity legend */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-5 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500" />
              Bangladesh clusters
            </span>

            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-blue-400" />
              International clusters
            </span>

            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-300" />
              Aggregated only
            </span>
          </div>
        </Card>

        {/* Right sidebar */}
        <div className="globe-sidebar-enter space-y-4 lg:col-span-4">
          {/* Country selection */}
          <Card className="space-y-3 p-5">
            <h2 className="text-sm font-semibold text-white">
              Filter by Country
            </h2>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setCountryFilter('ALL');
                  setSelected(null);
                }}
                className={`globe-interactive rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${countryFilter === 'ALL'
                  ? 'border-red-400/50 bg-transparent text-slate-300'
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
                  className={`globe-interactive rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${countryFilter === code
                    ? 'border-cyan-400/50 bg-cyan-400/15 text-cyan-200'
                    : 'border-white/10 text-slate-400 hover:text-white'
                    }`}
                >
                  {countryCodeToFlag(code)} {name}
                </button>
              ))}
            </div>
          </Card>

          {/* Selected region */}
          {selected && (
            <Card className="globe-selected-enter space-y-3 shadow-md shadow-red-600/10 p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-red-300">
                    Selected Region
                  </p>

                  <h3 className="font-display text-xl font-bold text-white">
                    {countryCodeToFlag(selected.countryCode)}{' '}
                    {selected.regionName}
                  </h3>

                  <p className="text-xs text-slate-400">
                    {selected.country}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <div className="rounded-xl border border-white/[0.06] bg-midnight-950/60 p-3">
                  <p className="flex items-center gap-1 text-[11px] text-slate-400">
                    <Users className="h-3 w-3 text-red-500" />
                    Approx. active
                  </p>

                  <p className="mt-1 font-display text-2xl font-bold text-white">
                    ~{selected.activeUsers}
                  </p>
                </div>

                <div className="rounded-xl border border-white/[0.06] bg-midnight-950/60 p-3">
                  <p className="flex items-center gap-1 text-[11px] text-slate-400">
                    <MessageSquare className="h-3 w-3 text-red-500" />
                    Active chats
                  </p>

                  <p className="mt-1 font-display text-2xl font-bold text-white">
                    ~{selected.activeConversations}
                  </p>
                </div>
              </div>
            </Card>
          )}

          {/* Regional clusters */}
          <Card className="space-y-3 p-5 shadow-md shadow-red-600/10">
            <h2 className="text-sm font-semibold text-white">
              Regional Clusters
            </h2>

            <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
              {visibleClusters.map((cluster) => (
                <button
                  key={cluster.id}
                  type="button"
                  onClick={() => setSelected(cluster)}
                  className={`globe-interactive flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left text-xs transition-colors ${selected?.id === cluster.id
                    ? 'border-red-400/50 bg-red-400/10'
                    : 'border-white/[0.06] bg-midnight-950/40 hover:border-white/15'
                    }`}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    <MapPin
                      className={`h-3.5 w-3.5 shrink-0 ${cluster.countryCode === 'BD'
                        ? 'text-red-300'
                        : 'text-blue-300'
                        }`}
                    />

                    <span className="truncate font-medium text-slate-200">
                      {cluster.regionName}, {cluster.country}
                    </span>
                  </span>

                  <span className="ml-2 shrink-0 font-mono text-white">
                    ~{cluster.activeUsers}
                  </span>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
