export type AppMode = 'live' | 'development';

export type MatchingMode = 'local' | 'national' | 'worldwide';

export type MatchState =
  | 'IDLE'
  | 'INITIALIZING'
  | 'SEARCHING'
  | 'EXPANDING_RADIUS'
  | 'MATCH_FOUND'
  | 'CONNECTING'
  | 'CHATTING'
  | 'DISCONNECTED'
  | 'CANCELLED';

export type UserRole = 'user' | 'moderator' | 'admin';

export interface RadiusStage {
  stage: number;
  label: string;
  radiusKm: number | null; // null = entire country / nearby / worldwide scope
  scope: 'radius' | 'country' | 'nearby_countries' | 'worldwide';
  waitSeconds: number;
  description: string;
}

export interface ManualRegion {
  id: string;
  name: string;
  country: string;
  countryCode: string;
  regionLabel: string;
  lat: number;
  lng: number;
  isBangladesh: boolean;
}

export interface ApproxLocation {
  city: string;
  country: string;
  countryCode: string;
  /** Rounded approximate lat/lng (never raw high-precision GPS exposed publicly) */
  lat: number;
  lng: number;
  source: 'browser_gps' | 'manual_region' | 'worldwide_only';
  precisionKm: number;
}

export interface GuestSession {
  id: string;
  publicId: string;
  displayName: string;
  token?: string;
  createdAt: string;
  expiresAt: string;
  isGuest: true;
  location?: ApproxLocation;
}

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  bio: string;
  role: UserRole;
  preferredLanguage: string;
  createdAt: string;
  isSuspended: boolean;
  emailVerified: boolean;
  /** True only when age was verified by a trusted flow — never self-reported promise */
  ageVerified: boolean;
}

export interface UserPreferences {
  language: string;
  matchingMode: MatchingMode;
  preferredRegionId: string;
  soundEnabled: boolean;
  reducedMotion: boolean;
  shareApproxRegionOnGlobe: boolean;
  allowLocationPermission: boolean;
  /** Display-only until backend verified age exists */
  ageRangePreference: 'any' | '18-24' | '25-34' | '35+';
  theme: 'midnight' | 'deep-indigo';
}

export interface PartnerSummary {
  publicId: string;
  displayName: string;
  approxRegion: string;
  countryCode: string;
  distanceBand: string; // Privacy-safe range e.g. "Within 25 km", "In Bangladesh", "International"
  matchedStage: number;
  isRegistered: boolean;
  isDemoBot?: boolean;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderType: 'self' | 'partner' | 'system';
  senderPublicId: string;
  content: string;
  createdAt: string;
  clientTempId?: string;
  status: 'sending' | 'sent' | 'failed';
}

export interface Conversation {
  id: string;
  partner: PartnerSummary;
  status: 'active' | 'ended' | 'disconnected';
  startedAt: string;
  endedAt?: string;
  matchedRadiusLabel: string;
  isSavedForRegisteredUser: boolean;
  messageCount: number;
  lastMessagePreview?: string;
}

export interface BlockedUserEntry {
  id: string;
  blockedPublicId: string;
  displayName: string;
  reason?: string;
  createdAt: string;
}

export interface AbuseReport {
  id: string;
  reporterPublicId: string;
  reportedPublicId: string;
  conversationId?: string;
  category: ReportCategory;
  details: string;
  status: 'open' | 'reviewing' | 'resolved' | 'dismissed';
  createdAt: string;
  severity: 'low' | 'medium' | 'high';
}

export type ReportCategory =
  | 'harassment'
  | 'spam'
  | 'inappropriate_content'
  | 'scam_or_phishing'
  | 'impersonation'
  | 'minor_safety'
  | 'other';

export interface GlobeActivityCluster {
  id: string;
  regionName: string;
  country: string;
  countryCode: string;
  lat: number;
  lng: number;
  activeUsers: number;
  activeConversations: number;
  /** True when k-anonymity threshold suppresses small individual counts */
  suppressed?: boolean;
  isSampleData: boolean;
}

export interface PlatformStats {
  onlineUsers: number | null;
  activeConversations: number | null;
  countriesRepresented: number | null;
  isSampleData: boolean;
  updatedAt: string;
  note?: string;
}

export interface PlatformSettings {
  radiusStages: RadiusStage[];
  guestSessionHours: number;
  messagesPerMinute: number;
  matchRequestsPerMinute: number;
  minClusterSizeForGlobe: number;
  turnstileEnabled: boolean;
}

export interface ModerationLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  createdAt: string;
  severity: 'info' | 'warning' | 'critical';
}
