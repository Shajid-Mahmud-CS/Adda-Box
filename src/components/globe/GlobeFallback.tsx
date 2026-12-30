import { motion } from 'framer-motion';
import type { GlobeActivityCluster } from '@/types';
import { countryCodeToFlag } from '@/lib/utils';

interface GlobeFallbackProps {
  clusters: GlobeActivityCluster[];
  onSelectCluster?: (cluster: GlobeActivityCluster) => void;
  selectedId?: string | null;
  compact?: boolean;
}

/**
 * Lightweight, low-GPU atmospheric globe visualization.
 * Used as:
 *   1. Instant fallback while the lazy-loaded Three.js globe initializes.
 *   2. Accessibility / mobile low-GPU fallback if WebGL is unavailable.
 */
export function GlobeFallback({ clusters, onSelectCluster, selectedId, compact = false }: GlobeFallbackProps) {
  // Project lat/lng onto a clean circular globe preview
  const project = (lat: number, lng: number) => {
    const cx = 200;
    const cy = 200;
    const r = 152;
    const centerLng = 80; // Centered near South Asia / Bangladesh
    const dLng = ((lng - centerLng) * Math.PI) / 180;
    const latRad = (lat * Math.PI) / 180;
    const cosC = Math.cos(latRad) * Math.cos(dLng);
    const x = cx + r * Math.cos(latRad) * Math.sin(dLng);
    const y = cy - r * Math.sin(latRad);
    return { x, y, visible: cosC > -0.15 };
  };

  return (
    <div className="relative flex w-full items-center justify-center">
      <svg
        viewBox="0 0 400 400"
        className={compact ? 'h-[320px] w-[320px] sm:h-[390px] sm:w-[390px]' : 'h-[380px] w-[380px] sm:h-[460px] sm:w-[460px]'}
        role="img"
        aria-label="Approximate regional activity globe preview"
      >
        <defs>
          <radialGradient id="globe-sphere" cx="38%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#143261" />
            <stop offset="52%" stopColor="#08142e" />
            <stop offset="100%" stopColor="#030712" />
          </radialGradient>
          <radialGradient id="globe-atmo" cx="50%" cy="50%" r="50%">
            <stop offset="72%" stopColor="rgba(34,211,238,0)" />
            <stop offset="92%" stopColor="rgba(34,211,238,0.16)" />
            <stop offset="100%" stopColor="rgba(129,140,248,0)" />
          </radialGradient>
        </defs>

        {/* Outer atmosphere halo */}
        <circle cx="200" cy="200" r="186" fill="url(#globe-atmo)" />

        {/* Orbital rings */}
        <ellipse
          cx="200"
          cy="200"
          rx="184"
          ry="62"
          fill="none"
          stroke="rgba(34,211,238,0.15)"
          strokeWidth="1"
          strokeDasharray="4 6"
          transform="rotate(-16 200 200)"
        />

        {/* Sphere base */}
        <circle cx="200" cy="200" r="154" fill="url(#globe-sphere)" stroke="rgba(125,211,252,0.22)" strokeWidth="1.2" />

        {/* Latitude & Longitude grid lines */}
        {[-60, -30, 0, 30, 60].map((lat) => {
          const y = 200 - Math.sin((lat * Math.PI) / 180) * 154;
          const rx = Math.cos((lat * Math.PI) / 180) * 154;
          return (
            <ellipse
              key={lat}
              cx="200"
              cy={y}
              rx={rx}
              ry={rx * 0.14}
              fill="none"
              stroke="rgba(148,163,184,0.10)"
              strokeWidth="0.9"
            />
          );
        })}
        {[-50, 0, 50].map((offset) => (
          <ellipse
            key={offset}
            cx="200"
            cy="200"
            rx={Math.abs(offset) * 1.9 + 24}
            ry="154"
            fill="none"
            stroke="rgba(148,163,184,0.09)"
            strokeWidth="0.9"
          />
        ))}

        {/* Connection arcs from Bangladesh */}
        {(() => {
          const bd = project(23.81, 90.41);
          return clusters
            .filter((c) => c.countryCode !== 'BD')
            .slice(0, 5)
            .map((c) => {
              const target = project(c.lat, c.lng);
              if (!target.visible) return null;
              const mx = (bd.x + target.x) / 2;
              const my = Math.min(bd.y, target.y) - 28;
              return (
                <path
                  key={`arc-${c.id}`}
                  d={`M ${bd.x} ${bd.y} Q ${mx} ${my} ${target.x} ${target.y}`}
                  fill="none"
                  stroke="rgba(34,211,238,0.28)"
                  strokeWidth="1.1"
                  strokeDasharray="3 4"
                />
              );
            });
        })()}

        {/* Approximate cluster nodes */}
        {clusters.map((cluster) => {
          const pt = project(cluster.lat, cluster.lng);
          if (!pt.visible) return null;
          const isSelected = selectedId === cluster.id;
          const isBD = cluster.countryCode === 'BD';
          const radius = Math.min(9, Math.max(4, Math.sqrt(cluster.activeUsers) * 1.15));

          return (
            <g
              key={cluster.id}
              onClick={() => onSelectCluster?.(cluster)}
              className={onSelectCluster ? 'cursor-pointer' : undefined}
            >
              <motion.circle
                cx={pt.x}
                cy={pt.y}
                r={radius + 6}
                fill={isBD ? 'rgba(34,211,238,0.18)' : 'rgba(129,140,248,0.16)'}
                animate={{ scale: [1, 1.45, 1], opacity: [0.6, 0.15, 0.6] }}
                transition={{ duration: 3, repeat: Infinity, delay: (cluster.lat % 3) * 0.4 }}
                style={{ transformOrigin: `${pt.x}px ${pt.y}px` }}
              />
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isSelected ? radius + 2 : radius}
                fill={isBD ? '#22d3ee' : '#818cf8'}
                stroke="#03060f"
                strokeWidth="1.5"
              />
              {!compact && isBD && cluster.regionName === 'Dhaka' && (
                <text
                  x={pt.x + 12}
                  y={pt.y - 6}
                  fill="#cffafe"
                  fontSize="11"
                  fontFamily="Inter, sans-serif"
                  fontWeight="600"
                >
                  {countryCodeToFlag(cluster.countryCode)} {cluster.regionName}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
