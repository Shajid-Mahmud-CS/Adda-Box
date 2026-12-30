import { describe, expect, it } from 'vitest';
import { DEFAULT_RADIUS_STAGES, MANUAL_REGIONS } from '@/constants/matching';
import {
  coarsenCoordinates,
  generateRandomPublicId,
  haversineDistanceKm,
  toDistanceBand,
} from '@/lib/utils';

describe('Location-Based Matching Utilities', () => {
  it('orders the 9 radius expansion stages from 10 km to Worldwide', () => {
    expect(DEFAULT_RADIUS_STAGES).toHaveLength(9);
    expect(DEFAULT_RADIUS_STAGES[0].radiusKm).toBe(10);
    expect(DEFAULT_RADIUS_STAGES[1].radiusKm).toBe(25);
    expect(DEFAULT_RADIUS_STAGES[2].radiusKm).toBe(50);
    expect(DEFAULT_RADIUS_STAGES[3].radiusKm).toBe(100);
    expect(DEFAULT_RADIUS_STAGES[4].radiusKm).toBe(200);
    expect(DEFAULT_RADIUS_STAGES[5].radiusKm).toBe(500);
    expect(DEFAULT_RADIUS_STAGES[6].scope).toBe('country');
    expect(DEFAULT_RADIUS_STAGES[7].scope).toBe('nearby_countries');
    expect(DEFAULT_RADIUS_STAGES[8].scope).toBe('worldwide');
  });

  it('computes realistic distance between Khulna and Dhaka', () => {
    const khulna = MANUAL_REGIONS.find((r) => r.id === 'bd-khulna')!;
    const dhaka = MANUAL_REGIONS.find((r) => r.id === 'bd-dhaka')!;
    const km = haversineDistanceKm(khulna.lat, khulna.lng, dhaka.lat, dhaka.lng);
    expect(km).toBeGreaterThan(100);
    expect(km).toBeLessThan(200);
  });

  it('coarsens coordinates to protect precise GPS privacy', () => {
    const coarse = coarsenCoordinates(22.845678, 89.540321);
    expect(coarse.lat).toBe(22.8);
    expect(coarse.lng).toBe(89.5);
  });

  it('maps exact distances to privacy-safe distance bands', () => {
    expect(toDistanceBand(7, true)).toBe('Within 10 km');
    expect(toDistanceBand(22, true)).toBe('Within 25 km');
    expect(toDistanceBand(160, true)).toBe('Within 200 km');
    expect(toDistanceBand(800, true)).toBe('Same country');
    expect(toDistanceBand(1500, false)).toBe('Nearby region');
    expect(toDistanceBand(6000, false)).toBe('International');
    expect(toDistanceBand(null, true)).toBe('In Bangladesh');
    expect(toDistanceBand(null, false)).toBe('Worldwide');
  });

  it('generates non-sequential random public IDs', () => {
    const id1 = generateRandomPublicId('STR');
    const id2 = generateRandomPublicId('STR');
    expect(id1).toMatch(/^STR-[0-9A-F]{12}$/);
    expect(id2).toMatch(/^STR-[0-9A-F]{12}$/);
    expect(id1).not.toBe(id2);
  });
});
