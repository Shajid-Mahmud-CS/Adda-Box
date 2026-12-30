import type { ManualRegion, RadiusStage, GlobeActivityCluster } from '@/types';

/**
 * Default backend-configurable radius expansion stages.
 * When live Supabase is connected, these are loaded from `platform_settings`.
 *
 * Notice how matching intentionally expands gradually:
 *   10 km -> 25 km -> 50 km -> 100 km -> 200 km -> 500 km -> Bangladesh -> Nearby Countries -> Worldwide
 */
export const DEFAULT_RADIUS_STAGES: RadiusStage[] = [
  {
    stage: 1,
    label: '10 km',
    radiusKm: 10,
    scope: 'radius',
    waitSeconds: 3,
    description: 'Immediate neighborhood search',
  },
  {
    stage: 2,
    label: '25 km',
    radiusKm: 25,
    scope: 'radius',
    waitSeconds: 3,
    description: 'Nearby city area',
  },
  {
    stage: 3,
    label: '50 km',
    radiusKm: 50,
    scope: 'radius',
    waitSeconds: 3,
    description: 'Surrounding district',
  },
  {
    stage: 4,
    label: '100 km',
    radiusKm: 100,
    scope: 'radius',
    waitSeconds: 3,
    description: 'Neighboring districts',
  },
  {
    stage: 5,
    label: '200 km',
    radiusKm: 200,
    scope: 'radius',
    waitSeconds: 3,
    description: 'Broader division corridor',
  },
  {
    stage: 6,
    label: '500 km',
    radiusKm: 500,
    scope: 'radius',
    waitSeconds: 3,
    description: 'Cross-regional radius',
  },
  {
    stage: 7,
    label: 'Entire Bangladesh',
    radiusKm: null,
    scope: 'country',
    waitSeconds: 4,
    description: 'All 8 divisions across Bangladesh',
  },
  {
    stage: 8,
    label: 'Nearby Countries',
    radiusKm: 2200,
    scope: 'nearby_countries',
    waitSeconds: 4,
    description: 'South & Southeast Asia region',
  },
  {
    stage: 9,
    label: 'Worldwide',
    radiusKm: null,
    scope: 'worldwide',
    waitSeconds: 5,
    description: 'Open global matching pool',
  },
];

export const NEARBY_COUNTRY_CODES = ['BD', 'IN', 'NP', 'BT', 'LK', 'PK', 'MY', 'SG', 'TH', 'MM'];

/**
 * Approximate city/region centroids for manual selection when a user declines
 * browser geolocation or wants to browse a region without sharing GPS.
 * Coordinates are intentionally coarse city-level centers.
 */
export const MANUAL_REGIONS: ManualRegion[] = [
  { id: 'bd-khulna', name: 'Khulna', country: 'Bangladesh', countryCode: 'BD', regionLabel: 'Khulna Division', lat: 22.85, lng: 89.54, isBangladesh: true },
  { id: 'bd-dhaka', name: 'Dhaka', country: 'Bangladesh', countryCode: 'BD', regionLabel: 'Dhaka Division', lat: 23.81, lng: 90.41, isBangladesh: true },
  { id: 'bd-chattogram', name: 'Chattogram', country: 'Bangladesh', countryCode: 'BD', regionLabel: 'Chattogram Division', lat: 22.36, lng: 91.78, isBangladesh: true },
  { id: 'bd-rajshahi', name: 'Rajshahi', country: 'Bangladesh', countryCode: 'BD', regionLabel: 'Rajshahi Division', lat: 24.37, lng: 88.6, isBangladesh: true },
  { id: 'bd-sylhet', name: 'Sylhet', country: 'Bangladesh', countryCode: 'BD', regionLabel: 'Sylhet Division', lat: 24.9, lng: 91.87, isBangladesh: true },
  { id: 'bd-barishal', name: 'Barishal', country: 'Bangladesh', countryCode: 'BD', regionLabel: 'Barishal Division', lat: 22.7, lng: 90.35, isBangladesh: true },
  { id: 'bd-rangpur', name: 'Rangpur', country: 'Bangladesh', countryCode: 'BD', regionLabel: 'Rangpur Division', lat: 25.74, lng: 89.28, isBangladesh: true },
  { id: 'bd-mymensingh', name: 'Mymensingh', country: 'Bangladesh', countryCode: 'BD', regionLabel: 'Mymensingh Division', lat: 24.75, lng: 90.41, isBangladesh: true },
  { id: 'in-kolkata', name: 'Kolkata', country: 'India', countryCode: 'IN', regionLabel: 'West Bengal', lat: 22.57, lng: 88.36, isBangladesh: false },
  { id: 'in-delhi', name: 'New Delhi', country: 'India', countryCode: 'IN', regionLabel: 'NCR', lat: 28.61, lng: 77.21, isBangladesh: false },
  { id: 'my-kl', name: 'Kuala Lumpur', country: 'Malaysia', countryCode: 'MY', regionLabel: 'Selangor', lat: 3.14, lng: 101.69, isBangladesh: false },
  { id: 'sg-sg', name: 'Singapore', country: 'Singapore', countryCode: 'SG', regionLabel: 'Central', lat: 1.35, lng: 103.82, isBangladesh: false },
  { id: 'ae-dubai', name: 'Dubai', country: 'United Arab Emirates', countryCode: 'AE', regionLabel: 'Dubai', lat: 25.2, lng: 55.27, isBangladesh: false },
  { id: 'gb-london', name: 'London', country: 'United Kingdom', countryCode: 'GB', regionLabel: 'Greater London', lat: 51.51, lng: -0.13, isBangladesh: false },
  { id: 'us-nyc', name: 'New York', country: 'United States', countryCode: 'US', regionLabel: 'Northeast', lat: 40.71, lng: -74.01, isBangladesh: false },
  { id: 'jp-tokyo', name: 'Tokyo', country: 'Japan', countryCode: 'JP', regionLabel: 'Kanto', lat: 35.68, lng: 139.65, isBangladesh: false },
  { id: 'worldwide', name: 'Worldwide (No Region)', country: 'Global', countryCode: 'WW', regionLabel: 'Location Hidden', lat: 23.81, lng: 90.41, isBangladesh: false },
];

/**
 * Sample aggregated region clusters strictly for Development Mode visualization.
 * Never presented as live production users — always accompanied by an explicit sample badge.
 */
export const SAMPLE_GLOBE_CLUSTERS: GlobeActivityCluster[] = [
  { id: 'sample-dhaka', regionName: 'Dhaka', country: 'Bangladesh', countryCode: 'BD', lat: 23.81, lng: 90.41, activeUsers: 42, activeConversations: 16, isSampleData: true },
  { id: 'sample-khulna', regionName: 'Khulna', country: 'Bangladesh', countryCode: 'BD', lat: 22.85, lng: 89.54, activeUsers: 18, activeConversations: 7, isSampleData: true },
  { id: 'sample-chattogram', regionName: 'Chattogram', country: 'Bangladesh', countryCode: 'BD', lat: 22.36, lng: 91.78, activeUsers: 24, activeConversations: 9, isSampleData: true },
  { id: 'sample-sylhet', regionName: 'Sylhet', country: 'Bangladesh', countryCode: 'BD', lat: 24.9, lng: 91.87, activeUsers: 11, activeConversations: 4, isSampleData: true },
  { id: 'sample-rajshahi', regionName: 'Rajshahi', country: 'Bangladesh', countryCode: 'BD', lat: 24.37, lng: 88.6, activeUsers: 14, activeConversations: 5, isSampleData: true },
  { id: 'sample-kolkata', regionName: 'Kolkata', country: 'India', countryCode: 'IN', lat: 22.57, lng: 88.36, activeUsers: 19, activeConversations: 7, isSampleData: true },
  { id: 'sample-kl', regionName: 'Kuala Lumpur', country: 'Malaysia', countryCode: 'MY', lat: 3.14, lng: 101.69, activeUsers: 12, activeConversations: 4, isSampleData: true },
  { id: 'sample-sg', regionName: 'Singapore', country: 'Singapore', countryCode: 'SG', lat: 1.35, lng: 103.82, activeUsers: 9, activeConversations: 3, isSampleData: true },
  { id: 'sample-dubai', regionName: 'Dubai', country: 'United Arab Emirates', countryCode: 'AE', lat: 25.2, lng: 55.27, activeUsers: 15, activeConversations: 6, isSampleData: true },
  { id: 'sample-london', regionName: 'London', country: 'United Kingdom', countryCode: 'GB', lat: 51.51, lng: -0.13, activeUsers: 21, activeConversations: 8, isSampleData: true },
  { id: 'sample-nyc', regionName: 'New York', country: 'United States', countryCode: 'US', lat: 40.71, lng: -74.01, activeUsers: 17, activeConversations: 6, isSampleData: true },
  { id: 'sample-tokyo', regionName: 'Tokyo', country: 'Japan', countryCode: 'JP', lat: 35.68, lng: 139.65, activeUsers: 10, activeConversations: 3, isSampleData: true },
  { id: 'sample-sydney', regionName: 'Sydney', country: 'Australia', countryCode: 'AU', lat: -33.87, lng: 151.21, activeUsers: 8, activeConversations: 2, isSampleData: true },
];
