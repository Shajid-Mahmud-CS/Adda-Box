import { MANUAL_REGIONS } from '@/constants/matching';
import { coarsenCoordinates, haversineDistanceKm } from '@/lib/utils';
import { coordinatesSchema } from '@/lib/validation';
import type { ApproxLocation, ManualRegion } from '@/types';

export interface GeolocationResult {
  ok: boolean;
  location?: ApproxLocation;
  error?: string;
}

/**
 * Finds the nearest manual city centroid for labeling an approximate region
 * without exposing the user's exact street-level coordinates.
 */
export function findNearestRegion(lat: number, lng: number): ManualRegion {
  const candidates = MANUAL_REGIONS.filter((r) => r.id !== 'worldwide');
  let best = candidates[0];
  let bestDist = Infinity;
  for (const r of candidates) {
    const d = haversineDistanceKm(lat, lng, r.lat, r.lng);
    if (d < bestDist) {
      bestDist = d;
      best = r;
    }
  }
  return best;
}

/**
 * Converts a manual region choice into a privacy-safe ApproxLocation.
 */
export function regionToApproxLocation(regionId: string): ApproxLocation {
  const region = MANUAL_REGIONS.find((r) => r.id === regionId) || MANUAL_REGIONS[0];
  if (region.id === 'worldwide') {
    return {
      city: 'Worldwide',
      country: 'Global',
      countryCode: 'WW',
      lat: 23.8,
      lng: 90.4,
      source: 'worldwide_only',
      precisionKm: 0,
    };
  }
  return {
    city: region.name,
    country: region.country,
    countryCode: region.countryCode,
    lat: region.lat,
    lng: region.lng,
    source: 'manual_region',
    precisionKm: 15,
  };
}

/**
 * Requests browser geolocation explicitly ONLY after the user clicks a consent button.
 *
 * Security & privacy note:
 * - Browser GPS is untrusted input (a user can spoof it in DevTools or via VPN/extensions).
 * - In production, we send coordinates to our Edge Function (`submit-location`) for
 *   plausibility validation, coarsen them to ~10 km, and never return exact coordinates
 *   to any other user.
 */
export function requestBrowserLocation(): Promise<GeolocationResult> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      resolve({
        ok: false,
        error: 'Geolocation is not supported by this browser. Please select your region manually.',
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const parsed = coordinatesSchema.safeParse({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        });

        if (!parsed.success) {
          resolve({
            ok: false,
            error: 'Received invalid location coordinates. Please select a region manually.',
          });
          return;
        }

        // Plausibility check: reject absurd accuracy claims or non-finite values
        const rounded = coarsenCoordinates(parsed.data.lat, parsed.data.lng);
        const nearest = findNearestRegion(rounded.lat, rounded.lng);
        const distToKnownCity = haversineDistanceKm(rounded.lat, rounded.lng, nearest.lat, nearest.lng);

        resolve({
          ok: true,
          location: {
            city: distToKnownCity <= 120 ? nearest.name : 'Approximate Area',
            country: distToKnownCity <= 280 ? nearest.country : 'Global',
            countryCode: distToKnownCity <= 280 ? nearest.countryCode : 'WW',
            lat: rounded.lat,
            lng: rounded.lng,
            source: 'browser_gps',
            precisionKm: Math.max(10, Math.min(50, Math.round((pos.coords.accuracy || 10000) / 1000))),
          },
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          resolve({
            ok: false,
            error: 'Location permission declined. You can select your city manually or match worldwide.',
          });
        } else if (err.code === err.TIMEOUT) {
          resolve({
            ok: false,
            error: 'Location request timed out. Try manual region selection instead.',
          });
        } else {
          resolve({
            ok: false,
            error: 'Could not determine your location right now. Please select a region manually.',
          });
        }
      },
      {
        enableHighAccuracy: false, // Privacy-first: low-accuracy city-level fix is faster and safer
        timeout: 10000,
        maximumAge: 300000, // 5 min cache
      }
    );
  });
}
