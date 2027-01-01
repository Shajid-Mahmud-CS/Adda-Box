
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import Globe, { type GlobeMethods } from 'react-globe.gl';

import type { GlobeActivityCluster } from '@/types';
import { GlobeFallback } from './GlobeFallback';

interface InteractiveGlobeProps {
  clusters: GlobeActivityCluster[];
  autoRotate: boolean;
  onSelectCluster?: (cluster: GlobeActivityCluster) => void;
  focusCoords?: {
    lat: number;
    lng: number;
    altitude?: number;
  } | null;
  height?: number;
  width?: number;
  resetSignal?: number;
}

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');

    const supported =
      typeof window.WebGL2RenderingContext !== 'undefined' ||
      typeof window.WebGLRenderingContext !== 'undefined';

    if (!supported) return false;

    const context =
      canvas.getContext('webgl2') ||
      canvas.getContext('webgl') ||
      canvas.getContext('experimental-webgl');

    return Boolean(context);
  } catch {
    return false;
  }
}

export default function InteractiveGlobe({
  clusters,
  autoRotate,
  onSelectCluster,
  focusCoords,
  height = 520,
  width = 520,
  resetSignal = 0,
}: InteractiveGlobeProps) {
  const globeRef = useRef<GlobeMethods | undefined>(undefined);

  const [webglReady] = useState(() =>
    typeof window !== 'undefined' ? hasWebGL() : false
  );

  // Worldwide geographic hexagonal grid.
  const hexPoints = useMemo(() => {
    const points: Array<{
      lat: number;
      lng: number;
      isActivity: boolean;
    }> = [];

    for (let lat = -78; lat <= 78; lat += 12) {
      const longitudeOffset = lat % 24 === 0 ? 0 : 6;

      for (let lng = -180; lng < 180; lng += 12) {
        points.push({
          lat,
          lng: lng + longitudeOffset,
          isActivity: false,
        });
      }
    }

    clusters.forEach((cluster) => {
      points.push({
        lat: cluster.lat,
        lng: cluster.lng,
        isActivity: true,
      });
    });

    return points;
  }, [clusters]);

  // Connections between regional locations.
  const arcs = useMemo(() => {
    if (clusters.length < 2) return [];

    const connections: {
      startLat: number;
      startLng: number;
      endLat: number;
      endLng: number;
      color: string[];
    }[] = [];

    clusters.forEach((source, index) => {
      [1, 2].forEach((offset) => {
        const target =
          clusters[(index + offset) % clusters.length];

        if (!target || source.id === target.id) return;

        connections.push({
          startLat: source.lat,
          startLng: source.lng,
          endLat: target.lat,
          endLng: target.lng,
          color:
            target.countryCode === 'BD'
              ? ['#ef4444', '#f87171']
              : ['#ef4444', '#b91c1c'],
        });
      });
    });

    return connections;
  }, [clusters]);

  // Configure globe controls.
  const configureControls = useCallback(() => {
    const globe = globeRef.current;
    if (!globe) return;

    const controls = globe.controls();
    if (!controls) return;

    controls.enabled = true;
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 0.8;

    controls.enableDamping = true;
    controls.dampingFactor = 0.05;

    controls.enableZoom = true;
    controls.enablePan = false;

    controls.minDistance = 175;
    controls.maxDistance = 420;

    controls.update();
  }, [autoRotate]);

  useEffect(() => {
    configureControls();
  }, [configureControls]);

  // Apply camera position whenever zoom, selection or reset changes.
  const updateGlobeView = useCallback(() => {
    const globe = globeRef.current;
    if (!globe) return;

    const view = focusCoords ?? {
      lat: 23.6,
      lng: 89.8,
      altitude: 2.1,
    };

    globe.pointOfView(
      {
        lat: view.lat,
        lng: view.lng,
        altitude: view.altitude ?? 2.1,
      },
      700,
    );
  }, [focusCoords]);

  useEffect(() => {
    updateGlobeView();
  }, [updateGlobeView, resetSignal]);

  // SVG fallback when WebGL is unavailable.
  if (!webglReady) {
    return (
      <div className="flex flex-col items-center justify-center gap-3">
        <GlobeFallback
          key={resetSignal}
          clusters={clusters}
          onSelectCluster={onSelectCluster}
          autoRotate={autoRotate}
          zoom={focusCoords?.altitude ?? 2.1}
        />

        <p className="text-xs text-slate-400">
          Showing lightweight SVG globe (WebGL is disabled on this device).
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex items-center justify-center overflow-hidden rounded-2xl">
      <Globe
        ref={globeRef}
        width={width}
        height={height}
        animateIn={true}
        enablePointerInteraction={true}

        // Worldwide hexagonal geographic grid.
        hexBinPointsData={hexPoints}
        hexBinPointLat="lat"
        hexBinPointLng="lng"
        hexBinPointWeight={(obj) => {
          const point = obj as { isActivity: boolean };
          return point.isActivity ? 5 : 1;
        }}
        hexBinResolution={3}
        hexTopColor={(bin: any) => {
          const hasActivity = bin.points.some(
            (point: { isActivity: boolean }) => point.isActivity
          );

          return hasActivity
            ? '#ef4444'
            : 'rgba(248,113,113,0.13)';
        }}
        hexSideColor={(bin: any) => {
          const hasActivity = bin.points.some(
            (point: { isActivity: boolean }) => point.isActivity
          );

          return hasActivity
            ? '#991b1b'
            : 'rgba(127,29,29,0.12)';
        }}
        hexAltitude={0.006}
        hexBinMerge={false}

        onGlobeReady={() => {
          configureControls();
          updateGlobeView();
        }}

        // Earth appearance.
        backgroundColor="rgba(0,0,0,0)"
        globeImageUrl="https://unpkg.com/three-globe/example/img/earth-night.jpg"
        bumpImageUrl="https://unpkg.com/three-globe/example/img/earth-topology.png"
        atmosphereColor="#ef4444"
        atmosphereAltitude={0.18}
        showGraticules={false}
        showAtmosphere={true}

        // Activity points.
        pointsData={clusters}
        pointLat="lat"
        pointLng="lng"
        pointColor={(obj) => {
          const cluster = obj as GlobeActivityCluster;
          return cluster.countryCode === 'BD'
            ? '#ef4444'
            : '#f87171';
        }}
        pointAltitude={(obj) => {
          const cluster = obj as GlobeActivityCluster;
          return Math.min(
            0.24,
            0.04 + cluster.activeUsers * 0.004
          );
        }}
        pointRadius={(obj) => {
          const cluster = obj as GlobeActivityCluster;
          return Math.min(
            1.05,
            0.35 + Math.sqrt(cluster.activeUsers) * 0.09
          );
        }}
        pointLabel={(obj) => {
          const cluster = obj as GlobeActivityCluster;

          const escapeHtml = (value: string) =>
            value.replace(/[&<>"']/g, (char) => {
              const entities: Record<string, string> = {
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;',
              };

              return entities[char];
            });

          return `
            <div style="
              padding:10px 12px;
              border-radius:10px;
              background:#140909;
              border:1px solid rgba(239,68,68,0.45);
              color:#f1f5f9;
              font-family:Segoe UI,sans-serif;
              font-size:12px;
            ">
              <strong>
                ${escapeHtml(cluster.regionName)}, ${escapeHtml(cluster.country)}
              </strong>
              <div style="
                margin-top:4px;
                color:#f87171;
              ">
                ~${cluster.activeUsers} active
                ${cluster.isSampleData ? '(sample)' : ''}
              </div>
            </div>
          `;
        }}
        onPointClick={(obj) => {
          onSelectCluster?.(obj as GlobeActivityCluster);
        }}

        // Animated travelling connections.
        arcsData={arcs}
        arcColor="color"
        arcDashLength={0.18}
        arcDashGap={0.82}
        arcDashInitialGap={0}
        arcDashAnimateTime={1800}
        arcStroke={1.1}
        arcAltitudeAutoScale={0.35}

        // Pulsating activity rings.
        ringsData={clusters}
        ringLat="lat"
        ringLng="lng"
        ringColor={() => 'rgba(239,68,68,0.65)'}
        ringMaxRadius={3.2}
        ringPropagationSpeed={2.2}
        ringRepeatPeriod={1800}
      />
    </div>
  );
}
