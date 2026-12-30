import { DEFAULT_RADIUS_STAGES, SAMPLE_GLOBE_CLUSTERS } from '@/constants/matching';
import { GUEST_SESSION_TTL_HOURS, MIN_GLOBE_CLUSTER_SIZE, MESSAGES_PER_MINUTE_LIMIT, MATCH_REQUESTS_PER_MINUTE_LIMIT } from '@/constants/safety';
import { generateGuestDisplayName, generateRandomPublicId, toDistanceBand } from '@/lib/utils';
import type {
  AbuseReport,
  ApproxLocation,
  GlobeActivityCluster,
  GuestSession,
  ModerationLog,
  PartnerSummary,
  PlatformSettings,
  PlatformStats,
  ReportCategory,
} from '@/types';

/**
 * Local Development Mode simulated partner profiles.
 * IMPORTANT: Always visibly marked `isDemoBot: true` so the user NEVER confuses
 * local UI simulation with real strangers.
 */
const DEMO_PARTNERS: {
  displayName: string;
  city: string;
  country: string;
  countryCode: string;
  stage: number;
  distanceKm: number | null;
  greeting: string;
  replies: string[];
}[] = [
  {
    displayName: 'RiverLantern_412',
    city: 'Khulna',
    country: 'Bangladesh',
    countryCode: 'BD',
    stage: 2,
    distanceKm: 18,
    greeting: 'Hey! (Local Demo Partner) Nice to test the nearby radius matching around Khulna. How is your day going?',
    replies: [
      'That sounds interesting! In live mode with Supabase connected, this chat runs over Realtime WebSockets with RLS protection.',
      'I love how the matching starts at 10 km before gradually expanding outward instead of jumping worldwide immediately.',
      'Feel free to test the typing indicator, emoji picker, report modal, or click "New Stranger" to verify skip & anti-rematch!',
      'Have a great day building Two Strangers BD!',
    ],
  },
  {
    displayName: 'MonsoonReader_208',
    city: 'Dhaka',
    country: 'Bangladesh',
    countryCode: 'BD',
    stage: 7,
    distanceKm: 195,
    greeting: 'Assalamu Alaikum! (Local Demo Partner) I matched at the national stage from Dhaka. What are you working on today?',
    replies: [
      'Evening tea and coding is honestly the best combo.',
      'Everything in this session is running in Development Mode — zero fake claims about real online users.',
      'Once you add your Supabase URL and anon key to `.env`, real PostgreSQL + PostGIS matching takes over automatically.',
    ],
  },
  {
    displayName: 'CloudCompass_879',
    city: 'Kuala Lumpur',
    country: 'Malaysia',
    countryCode: 'MY',
    stage: 8,
    distanceKm: 2600,
    greeting: 'Hi from Malaysia! (Local Demo Partner) Looks like the search expanded to nearby countries. Nice to meet you!',
    replies: [
      'Testing cross-border matching is smooth! Notice only my approximate region is shown, never exact GPS coordinates.',
      'You can also visit the Explore Globe page to inspect how regional activity clusters render.',
    ],
  },
  {
    displayName: 'StarVoyager_553',
    city: 'London',
    country: 'United Kingdom',
    countryCode: 'GB',
    stage: 9,
    distanceKm: null,
    greeting: 'Hello! (Local Demo Partner) We connected through the Worldwide fallback stage. What brought you here tonight?',
    replies: [
      'Even across continents, keeping the chat minimal, respectful, and text-only helps keep people safe.',
      'Try testing the End Conversation confirm modal or switching to a registered account to explore saved chat history.',
    ],
  },
];

let demoSettings: PlatformSettings = {
  radiusStages: DEFAULT_RADIUS_STAGES,
  guestSessionHours: GUEST_SESSION_TTL_HOURS,
  messagesPerMinute: MESSAGES_PER_MINUTE_LIMIT,
  matchRequestsPerMinute: MATCH_REQUESTS_PER_MINUTE_LIMIT,
  minClusterSizeForGlobe: MIN_GLOBE_CLUSTER_SIZE,
  turnstileEnabled: false,
};

let demoReports: AbuseReport[] = [
  {
    id: 'rep-demo-1',
    reporterPublicId: 'STR-A9F21C',
    reportedPublicId: 'STR-77DE04',
    category: 'spam',
    details: '[SAMPLE] Repeated promotional links sent within the first few messages.',
    status: 'open',
    severity: 'low',
    createdAt: new Date(Date.now() - 3600_000 * 2).toISOString(),
  },
  {
    id: 'rep-demo-2',
    reporterPublicId: 'REG-11BC9E',
    reportedPublicId: 'STR-4B01AA',
    category: 'harassment',
    details: '[SAMPLE] Disrespectful language after being asked to stop.',
    status: 'reviewing',
    severity: 'high',
    createdAt: new Date(Date.now() - 3600_000 * 6).toISOString(),
  },
];

let demoLogs: ModerationLog[] = [
  {
    id: 'log-1',
    actor: 'System',
    action: 'Initialized Development Mode sample dataset',
    target: 'platform',
    createdAt: new Date(Date.now() - 3600_000 * 4).toISOString(),
    severity: 'info',
  },
  {
    id: 'log-2',
    actor: 'Moderator (Sample)',
    action: 'Marked report rep-demo-2 for review',
    target: 'STR-4B01AA',
    createdAt: new Date(Date.now() - 3600_000 * 1).toISOString(),
    severity: 'warning',
  },
];

export const devAdapter = {
  createGuestSession(location?: ApproxLocation): GuestSession {
    const now = Date.now();
    return {
      id: `dev-guest-${crypto.randomUUID()}`,
      publicId: generateRandomPublicId('STR'),
      displayName: generateGuestDisplayName(),
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + demoSettings.guestSessionHours * 3600_000).toISOString(),
      isGuest: true,
      location,
    };
  },

  getPlatformStats(): PlatformStats {
    const online = SAMPLE_GLOBE_CLUSTERS.reduce((sum, c) => sum + c.activeUsers, 0);
    const chats = SAMPLE_GLOBE_CLUSTERS.reduce((sum, c) => sum + c.activeConversations, 0);
    const countries = new Set(SAMPLE_GLOBE_CLUSTERS.map((c) => c.countryCode)).size;
    return {
      onlineUsers: online,
      activeConversations: chats,
      countriesRepresented: countries,
      isSampleData: true,
      updatedAt: new Date().toISOString(),
      note: 'Sample figures shown for local Development Mode only.',
    };
  },

  getGlobeClusters(): GlobeActivityCluster[] {
    return SAMPLE_GLOBE_CLUSTERS.filter((c) => c.activeUsers >= demoSettings.minClusterSizeForGlobe);
  },

  getPlatformSettings(): PlatformSettings {
    return { ...demoSettings, radiusStages: [...demoSettings.radiusStages] };
  },

  updatePlatformSettings(next: Partial<PlatformSettings>): PlatformSettings {
    demoSettings = { ...demoSettings, ...next };
    demoLogs = [
      {
        id: `log-${Date.now()}`,
        actor: 'Admin (Local Dev)',
        action: 'Updated platform configuration (in-memory only)',
        target: 'platform_settings',
        createdAt: new Date().toISOString(),
        severity: 'info',
      },
      ...demoLogs,
    ];
    return this.getPlatformSettings();
  },

  pickDemoPartner(lastPartnerName?: string, userCountryCode = 'BD', preferredStage = 2): {
    partner: PartnerSummary;
    greeting: string;
    replies: string[];
  } {
    const eligible = DEMO_PARTNERS.filter((p) => p.displayName !== lastPartnerName);
    const pool = eligible.length > 0 ? eligible : DEMO_PARTNERS;
    const match =
      pool.find((p) => p.stage >= preferredStage) || pool[Math.floor(Math.random() * pool.length)];
    const sameCountry = match.countryCode === userCountryCode && userCountryCode !== 'WW';

    return {
      partner: {
        publicId: generateRandomPublicId('DEMO'),
        displayName: match.displayName,
        approxRegion: `${match.city}, ${match.country}`,
        countryCode: match.countryCode,
        distanceBand: toDistanceBand(match.distanceKm, sameCountry),
        matchedStage: Math.max(match.stage, preferredStage),
        isRegistered: false,
        isDemoBot: true,
      },
      greeting: match.greeting,
      replies: match.replies,
    };
  },

  submitReport(reporterPublicId: string, reportedPublicId: string, category: ReportCategory, details: string, conversationId?: string): AbuseReport {
    const severity: AbuseReport['severity'] =
      category === 'minor_safety' || category === 'harassment' || category === 'scam_or_phishing'
        ? 'high'
        : category === 'spam' || category === 'other'
          ? 'low'
          : 'medium';
    const report: AbuseReport = {
      id: `rep-${Date.now()}`,
      reporterPublicId,
      reportedPublicId,
      conversationId,
      category,
      details,
      severity,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    demoReports = [report, ...demoReports];
    demoLogs = [
      {
        id: `log-${Date.now()}`,
        actor: reporterPublicId,
        action: `Submitted abuse report (${category})`,
        target: reportedPublicId,
        createdAt: new Date().toISOString(),
        severity: severity === 'high' ? 'critical' : 'warning',
      },
      ...demoLogs,
    ];
    return report;
  },

  getReports(): AbuseReport[] {
    return [...demoReports];
  },

  updateReportStatus(id: string, status: AbuseReport['status']): AbuseReport[] {
    demoReports = demoReports.map((r) => (r.id === id ? { ...r, status } : r));
    demoLogs = [
      {
        id: `log-${Date.now()}`,
        actor: 'Admin (Local Dev)',
        action: `Set report status to ${status}`,
        target: id,
        createdAt: new Date().toISOString(),
        severity: 'info',
      },
      ...demoLogs,
    ];
    return [...demoReports];
  },

  getModerationLogs(): ModerationLog[] {
    return [...demoLogs];
  },
};
