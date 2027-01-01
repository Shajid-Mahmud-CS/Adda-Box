
import { countryCodeToFlag } from '@/lib/utils';
import type { GlobeActivityCluster } from '@/types';
import { motion, useAnimationControls } from 'framer-motion';
import { useEffect } from 'react';

interface GlobeFallbackProps {
  clusters: GlobeActivityCluster[];
  onSelectCluster?: (cluster: GlobeActivityCluster) => void;
  selectedId?: string | null;
  compact?: boolean;
  autoRotate?: boolean;
  zoom?: number;
}

export function GlobeFallback({
  clusters,
  onSelectCluster,
  selectedId,
  compact = false,
  autoRotate = true,
  zoom = 2.1,
}: GlobeFallbackProps) {
  const rotationControls = useAnimationControls();

  useEffect(() => {
    if (autoRotate) {
      rotationControls.start({
        rotate: 360,
        transition: {
          duration: 90,
          repeat: Infinity,
          ease: 'linear',
        },
      });
    } else {
      rotationControls.stop();
    }

    return () => rotationControls.stop();
  }, [autoRotate, rotationControls]);

  const cx = 200;
  const cy = 200;
  const radius = 154;

  const project = (lat: number, lng: number) => {
    const centerLng = 80;
    const dLng = ((lng - centerLng) * Math.PI) / 180;
    const latRad = (lat * Math.PI) / 180;

    const cosC = Math.cos(latRad) * Math.cos(dLng);

    return {
      x: cx + radius * Math.cos(latRad) * Math.sin(dLng),
      y: cy - radius * Math.sin(latRad),
      visible: cosC > -0.15,
    };
  };

  const visibleClusters = clusters
    .map((cluster) => ({
      cluster,
      point: project(cluster.lat, cluster.lng),
    }))
    .filter((item) => item.point.visible);

  // Generate filled hexagonal grid cells.
  const hexCells: Array<{
    key: string;
    points: string;
    active: boolean;
  }> = [];

  const hexSize = 9;
  const horizontalSpacing = hexSize * 1.75;
  const verticalSpacing = hexSize * 1.5;

  let row = 0;

  for (let y = cy - radius + 8; y <= cy + radius - 8; y += verticalSpacing) {
    const offset = row % 2 === 0 ? 0 : horizontalSpacing / 2;

    for (
      let x = cx - radius + 8 + offset;
      x <= cx + radius - 8;
      x += horizontalSpacing
    ) {
      const distanceFromCenter = Math.hypot(x - cx, y - cy);

      if (distanceFromCenter > radius - 8) continue;

      const isActive = visibleClusters.some(({ point }) => {
        return Math.hypot(point.x - x, point.y - y) < 30;
      });

      const vertices = Array.from({ length: 6 }, (_, i) => {
        const angle = (Math.PI / 3) * i;
        return `${x + hexSize * Math.cos(angle)},${y + hexSize * Math.sin(angle)}`;
      });

      hexCells.push({
        key: `hex-${row}-${Math.round(x)}`,
        points: vertices.join(' '),
        active: isActive,
      });
    }

    row++;
  }

  const createCurve = (
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    index: number,
  ) => {
    const mx = (x1 + x2) / 2;
    const my = (y1 + y2) / 2;

    const dx = x2 - x1;
    const dy = y2 - y1;

    const distance = Math.sqrt(dx * dx + dy * dy) || 1;
    const curveHeight = Math.min(45, distance * 0.22);
    const direction = index % 2 === 0 ? -1 : 1;

    const controlX = mx - (dy / distance) * curveHeight * direction;
    const controlY = my + (dx / distance) * curveHeight * direction;

    return `M ${x1} ${y1} Q ${controlX} ${controlY} ${x2} ${y2}`;
  };

  return (
    <div className="relative flex w-full items-center justify-center overflow-hidden">
      <svg
        viewBox="0 0 410 410"
        className={
          compact
            ? 'h-[320px] w-[320px] sm:h-[390px] sm:w-[390px]'
            : 'h-[380px] w-[380px] sm:h-[460px] sm:w-[460px]'
        }
        style={{
          transform: `scale(${2.1 / Math.max(zoom, 0.1)})`,
          transformOrigin: 'center center',
          transition: 'transform 350ms ease',
        }}
        role="img"
        aria-label="Animated regional activity globe"
      >
        <defs>
          <radialGradient id="globe-sphere" cx="38%" cy="32%" r="72%">
            <stop offset="0%" stopColor="#301010" />
            <stop offset="52%" stopColor="#140909" />
            <stop offset="100%" stopColor="#050505" />
          </radialGradient>

          <radialGradient id="globe-atmo" cx="50%" cy="50%" r="50%">
            <stop offset="72%" stopColor="rgba(239,68,68,0)" />
            <stop offset="92%" stopColor="rgba(239,68,68,0.20)" />
            <stop offset="100%" stopColor="rgba(185,28,28,0)" />
          </radialGradient>

          <filter id="globe-red-glow">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <clipPath id="globe-clip">
            <circle cx="200" cy="200" r="154" />
          </clipPath>
        </defs>

        {/* Outer atmosphere */}
        <motion.circle
          cx="200"
          cy="200"
          r="186"
          fill="url(#globe-atmo)"
          animate={{ opacity: [0.7, 1, 0.7] }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />

        {/* Orbital rings */}
        <ellipse
          cx="200"
          cy="200"
          rx="184"
          ry="62"
          fill="none"
          stroke="rgba(239,68,68,0.18)"
          strokeWidth="1"
          strokeDasharray="4 6"
          transform="rotate(-16 200 200)"
        />

        <ellipse
          cx="200"
          cy="200"
          rx="170"
          ry="48"
          fill="none"
          stroke="rgba(239,68,68,0.10)"
          strokeWidth="0.8"
          transform="rotate(18 200 200)"
        />

        {/* Globe sphere */}
        <circle
          cx="200"
          cy="200"
          r="154"
          fill="url(#globe-sphere)"
          stroke="rgba(239,68,68,0.45)"
          strokeWidth="1.2"
        />

        {/* Rotating globe contents */}
        <motion.g
          animate={rotationControls}
          style={{ transformOrigin: '200px 200px' }}
        >
          <g clipPath="url(#globe-clip)">
            {/* Filled red hexagonal grid */}
            {hexCells.map((cell) => (
              <polygon
                key={cell.key}
                points={cell.points}
                fill={
                  cell.active
                    ? 'rgba(239,68,68,0.27)'
                    : 'rgba(185,28,28,0.10)'
                }
                stroke={
                  cell.active
                    ? 'rgba(248,113,113,0.55)'
                    : 'rgba(248,113,113,0.20)'
                }
                strokeWidth={cell.active ? 0.8 : 0.5}
              />
            ))}

            {/* Latitude lines */}
            {[-75, -60, -30, 0, 30, 60, 75].map((lat) => {
              const y =
                200 - Math.sin((lat * Math.PI) / 180) * 154;

              const rx =
                Math.cos((lat * Math.PI) / 180) * 154;

              return (
                <ellipse
                  key={`lat-${lat}`}
                  cx="200"
                  cy={y}
                  rx={rx}
                  ry={Math.max(5, rx * 0.14)}
                  fill="none"
                  stroke="rgba(248,113,113,0.22)"
                  strokeWidth="0.9"
                />
              );
            })}

            {/* Longitude lines */}
            {[-75, -50, -25, 0, 25, 50, 75].map((lng) => (
              <ellipse
                key={`lng-${lng}`}
                cx="200"
                cy="200"
                rx={Math.abs(lng) * 1.9 + 24}
                ry="154"
                fill="none"
                stroke="rgba(248,113,113,0.18)"
                strokeWidth="0.9"
              />
            ))}

            {/* Continuous connections with travelling red signals */}
            {visibleClusters.length > 1 &&
              visibleClusters.flatMap((item, index) =>
                [1, 2].map((offset) => {
                  const next =
                    visibleClusters[
                    (index + offset) % visibleClusters.length
                    ];

                  if (!next || item.cluster.id === next.cluster.id) {
                    return null;
                  }

                  const curve = createCurve(
                    item.point.x,
                    item.point.y,
                    next.point.x,
                    next.point.y,
                    index + offset,
                  );

                  return (
                    <g
                      key={`connection-${item.cluster.id}-${next.cluster.id}`}
                    >
                      {/* Always-visible complete line */}
                      <path
                        d={curve}
                        fill="none"
                        stroke="rgba(239,68,68,0.55)"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />

                      {/* Moving signal travelling along the line */}
                      <motion.path
                        d={curve}
                        fill="none"
                        stroke="#ff5555"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeDasharray="0.16 0.84"
                        pathLength={1}
                        filter="url(#globe-red-glow)"
                        animate={{
                          strokeDashoffset: autoRotate ? [1, 0] : 0,
                          opacity: autoRotate ? [0.5, 1, 0.5] : 0.6,
                        }}
                        transition={{
                          strokeDashoffset: {
                            duration: 2.2 + offset * 0.4,
                            repeat: autoRotate ? Infinity : 0,
                            ease: 'linear',
                            delay: index * 0.2,
                          },
                          opacity: {
                            duration: 2.2,
                            repeat: autoRotate ? Infinity : 0,
                            ease: 'easeInOut',
                          },
                        }}
                      />
                    </g>
                  );
                }),
              )}

            {/* Activity markers */}
            {visibleClusters.map(({ cluster, point: pt }) => {
              const isSelected = selectedId === cluster.id;
              const isBD = cluster.countryCode === 'BD';

              const pointRadius = Math.min(
                9,
                Math.max(4, Math.sqrt(cluster.activeUsers) * 1.15),
              );

              return (
                <g
                  key={cluster.id}
                  onClick={() => onSelectCluster?.(cluster)}
                  className={
                    onSelectCluster ? 'cursor-pointer' : undefined
                  }
                >
                  <motion.circle
                    cx={pt.x}
                    cy={pt.y}
                    r={pointRadius + 7}
                    fill={
                      isBD
                        ? 'rgba(239,68,68,0.22)'
                        : 'rgba(248,113,113,0.14)'
                    }
                    animate={{
                      scale: autoRotate ? [1, 1.6, 1] : 1,
                      opacity: autoRotate
                        ? [0.65, 0.12, 0.65]
                        : 0.4,
                    }}
                    transition={{
                      duration: 2.8,
                      repeat: autoRotate ? Infinity : 0,
                      ease: 'easeInOut',
                      delay: (Math.abs(cluster.lat) % 3) * 0.4,
                    }}
                    style={{
                      transformOrigin: `${pt.x}px ${pt.y}px`,
                    }}
                  />

                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isSelected ? pointRadius + 2 : pointRadius}
                    fill={isBD ? '#ef4444' : '#f87171'}
                    stroke="#050505"
                    strokeWidth="1.5"
                  />

                  {isSelected && (
                    <motion.circle
                      cx={pt.x}
                      cy={pt.y}
                      r={pointRadius + 6}
                      fill="none"
                      stroke="#fca5a5"
                      strokeWidth="1.5"
                      animate={{ opacity: [0.5, 1, 0.5] }}
                      transition={{
                        duration: 1.8,
                        repeat: Infinity,
                      }}
                    />
                  )}

                  {!compact &&
                    isBD &&
                    cluster.regionName === 'Dhaka' && (
                      <text
                        x={pt.x + 12}
                        y={pt.y - 6}
                        fill="#fecaca"
                        fontSize="11"
                        fontFamily="Segoe UI, sans-serif"
                        fontWeight="600"
                      >
                        {countryCodeToFlag(cluster.countryCode)}{' '}
                        {cluster.regionName}
                      </text>
                    )}
                </g>
              );
            })}
          </g>
        </motion.g>

        {/* Center lighting */}
        <circle
          cx="200"
          cy="200"
          r="154"
          fill="none"
          stroke="rgba(239,68,68,0.2)"
          strokeWidth="1"
          pointerEvents="none"
        />
      </svg>
    </div>
  );
}
