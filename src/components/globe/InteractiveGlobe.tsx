import { useEffect, useMemo, useRef, useState } from 'react';
import Globe, { type GlobeMethods } from 'react-globe.gl';
import type { GlobeActivityCluster } from '@/types';
import { GlobeFallback } from './GlobeFallback';

interface InteractiveGlobeProps {
  clusters: GlobeActivityCluster[];
  autoRotate: boolean;
  onSelectCluster?: (cluster: GlobeActivityCluster) => void;
  focusCoords?: { lat: number; lng: number; altitude?: number } | null;
  height?: number;
  width?: number;
  resetSignal?: number;
}

function hasWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return Boolean(
      window.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

/**
 * Interactive 3D Earth powered by Three.js / react-globe.gl.
 * Always displays privacy-safe aggregated regional clusters — never individual GPS points.
 */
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
  const [webglReady] = useState(() => (typeof window !== 'undefined' ? hasWebGL() : false));

  const arcs = useMemo(() => {
    const dhaka = clusters.find((c) => c.countryCode === 'BD' && c.regionName === 'Dhaka') || clusters[0];
    if (!dhaka) return [];
    return clusters
      .filter((c) => c.id !== dhaka.id)
      .slice(0, 7)
      .map((target) => ({
        startLat: dhaka.lat,
        startLng: dhaka.lng,
        endLat: target.lat,
        endLng: target.lng,
        color: target.countryCode === 'BD' ? ['#22d3ee', '#2dd4bf'] : ['#22d3ee', '#818cf8'],
      }));
  }, [clusters]);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    const controls = globe.controls();
    if (controls) {
      controls.autoRotate = autoRotate;
      controls.autoRotateSpeed = 0.55;
      controls.enableDamping = true;
      controls.minDistance = 175;
      controls.maxDistance = 420;
    }
  }, [autoRotate]);

  useEffect(() => {
    const globe = globeRef.current;
    if (!globe) return;
    if (focusCoords) {
      globe.pointOfView(
        { lat: focusCoords.lat, lng: focusCoords.lng, altitude: focusCoords.altitude ?? 1.55 },
        900
      );
    } else {
      // Center warmly around Bangladesh / South Asia
      globe.pointOfView({ lat: 23.6, lng: 89.8, altitude: 2.15 }, 900);
    }
  }, [focusCoords, resetSignal]);

  if (!webglReady) {
    return (
      <div className="flex flex-col items-center justify-center gap-3">
        <GlobeFallback clusters={clusters} onSelectCluster={onSelectCluster} />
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
        backgroundColor="rgba(0,0,0,0)"
        globeImageUrl="//unpkg.com/three-globe/example/img/earth-night.jpg"
        bumpImageUrl="//unpkg.com/three-globe/example/img/earth-topology.png"
        atmosphereColor="#22d3ee"
        atmosphereAltitude={0.18}
        showGraticules={false}
        pointsData={clusters}
        pointLat="lat"
        pointLng="lng"
        pointColor={(obj) => {
          const c = obj as GlobeActivityCluster;
          return c.countryCode === 'BD' ? '#22d3ee' : '#818cf8';
        }}
        pointAltitude={(obj) => {
          const c = obj as GlobeActivityCluster;
          return Math.min(0.24, 0.04 + c.activeUsers * 0.004);
        }}
        pointRadius={(obj) => {
          const c = obj as GlobeActivityCluster;
          return Math.min(1.05, 0.35 + Math.sqrt(c.activeUsers) * 0.09);
        }}
        pointLabel={(obj) => {
          const c = obj as GlobeActivityCluster;
          return `<div style="padding:8px 10px;border-radius:10px;background:#081024;border:1px solid rgba(34,211,238,0.3);color:#f1f5f9;font-family:Inter,sans-serif;font-size:12px;">
            <strong>${c.regionName}, ${c.country}</strong><br/>
            <span style="color:#67e8f9">~${c.activeUsers} active${c.isSampleData ? ' (sample)' : ''}</span>
          </div>`;
        }}
        onPointClick={(obj) => onSelectCluster?.(obj as GlobeActivityCluster)}
        arcsData={arcs}
        arcColor="color"
        arcDashLength={0.45}
        arcDashGap={0.28}
        arcDashAnimateTime={2600}
        arcStroke={0.55}
        ringsData={clusters}
        ringLat="lat"
        ringLng="lng"
        ringColor={() => 'rgba(34,211,238,0.45)'}
        ringMaxRadius={3.2}
        ringPropagationSpeed={1.6}
        ringRepeatPeriod={2400}
      />
    </div>
  );
}
