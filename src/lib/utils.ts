import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { GUEST_ADJECTIVES, GUEST_NOUNS } from '@/constants/safety';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Generates a cryptographically strong random suffix (never sequential).
 * Used locally only in Development Mode; production guest IDs are generated server-side.
 */
export function generateRandomPublicId(prefix = 'STR'): string {
  const bytes = new Uint8Array(6);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
  return `${prefix}-${hex}`;
}

export function generateGuestDisplayName(): string {
  const buf = new Uint32Array(3);
  crypto.getRandomValues(buf);
  const adj = GUEST_ADJECTIVES[buf[0] % GUEST_ADJECTIVES.length];
  const noun = GUEST_NOUNS[buf[1] % GUEST_NOUNS.length];
  const num = 100 + (buf[2] % 900);
  return `${adj}${noun}_${num}`;
}

/**
 * Rounds coordinates to ~10 km precision (~0.1 degree) so raw GPS is never
 * stored in public views or leaked to other users.
 */
export function coarsenCoordinates(lat: number, lng: number): { lat: number; lng: number } {
  return {
    lat: Math.round(lat * 10) / 10,
    lng: Math.round(lng * 10) / 10,
  };
}

/**
 * Haversine great-circle distance in km (used for local dev mode estimation & display).
 * In production, all trusted matching distances are computed server-side by PostGIS.
 */
export function haversineDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

/** Converts an exact km distance into a privacy-safe distance band string. */
export function toDistanceBand(km: number | null, sameCountry: boolean): string {
  if (km === null) return sameCountry ? 'In Bangladesh' : 'Worldwide';
  if (km <= 10) return 'Within 10 km';
  if (km <= 25) return 'Within 25 km';
  if (km <= 50) return 'Within 50 km';
  if (km <= 100) return 'Within 100 km';
  if (km <= 200) return 'Within 200 km';
  if (km <= 500) return 'Within 500 km';
  if (sameCountry) return 'Same country';
  if (km <= 2200) return 'Nearby region';
  return 'International';
}

export function formatTimeShort(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '';
  }
}

export function formatRelativeDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function countryCodeToFlag(code: string): string {
  if (!code || code === 'WW' || code.length !== 2) return '🌍';
  const points = [...code.toUpperCase()].map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...points);
}
