import { create } from 'zustand';
import { APP_MODE, supabase } from '@/lib/supabase';
import { dataService } from '@/services/dataService';
import { supabaseAdapter } from '@/services/supabaseAdapter';
import { regionToApproxLocation } from '@/services/geolocation';
import { generateRandomPublicId } from '@/lib/utils';
import type {
  ApproxLocation,
  BlockedUserEntry,
  Conversation,
  GuestSession,
  UserPreferences,
  UserProfile,
} from '@/types';

const PREFS_KEY = 'tsbd_preferences_v1';
const BLOCKS_KEY = 'tsbd_blocks_v1';
const HISTORY_KEY = 'tsbd_registered_history_v1';
const GUEST_KEY = 'tsbd_guest_session_v1';

const defaultPreferences: UserPreferences = {
  language: 'en',
  matchingMode: 'local',
  preferredRegionId: 'bd-khulna',
  soundEnabled: true,
  reducedMotion: false,
  shareApproxRegionOnGlobe: true,
  allowLocationPermission: false,
  ageRangePreference: 'any',
  theme: 'midnight',
};

function loadJson<T>(storage: Storage, key: string, fallback: T): T {
  try {
    const raw = storage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function applyVisualPreferences(prefs: UserPreferences) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = prefs.theme;
  document.documentElement.dataset.reducedMotion = prefs.reducedMotion ? 'true' : 'false';
}

let authSubscriptionAttached = false;

interface SessionState {
  guestSession: GuestSession | null;
  user: UserProfile | null;
  authLoading: boolean;
  preferences: UserPreferences;
  currentLocation: ApproxLocation;
  blockedUsers: BlockedUserEntry[];
  savedHistory: Conversation[];

  initAuth: () => Promise<void>;
  ensureGuestSession: (turnstileToken?: string) => Promise<GuestSession>;
  clearGuestSession: () => void;
  setLocation: (location: ApproxLocation) => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  blockUser: (publicId: string, displayName: string, reason?: string) => void;
  unblockUser: (publicId: string) => void;
  isBlocked: (publicId: string) => boolean;
  saveConversationToHistory: (conv: Conversation) => void;
  removeHistoryItem: (convId: string) => void;
  login: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  register: (displayName: string, email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  signOutOtherSessions: () => Promise<{ ok: boolean; error?: string }>;
  updateProfile: (patch: Partial<Pick<UserProfile, 'displayName' | 'bio' | 'preferredLanguage'>>) => Promise<void>;
  deleteAccount: () => Promise<{ ok: boolean; error?: string }>;
  getActiveActorPublicId: () => string;
  getActiveDisplayName: () => string;
  getActiveGuestToken: () => string | undefined;
}

export const useSessionStore = create<SessionState>((set, get) => {
  const initialPrefs =
    typeof window !== 'undefined'
      ? { ...defaultPreferences, ...loadJson<Partial<UserPreferences>>(localStorage, PREFS_KEY, {}) }
      : defaultPreferences;

  applyVisualPreferences(initialPrefs);

  const hydrateUserRelations = async (userId: string) => {
    if (APP_MODE !== 'live' || !supabase) return;
    try {
      const [{ data: prefRow }, blocks, history] = await Promise.all([
        supabase.from('user_preferences').select('*').eq('user_id', userId).maybeSingle(),
        supabaseAdapter.listBlocks().catch(() => []),
        supabaseAdapter.getSavedHistory(userId).catch(() => []),
      ]);

      if (prefRow) {
        const merged: UserPreferences = {
          ...get().preferences,
          language: prefRow.language || get().preferences.language,
          matchingMode: prefRow.matching_mode || get().preferences.matchingMode,
          preferredRegionId: prefRow.preferred_region_id || get().preferences.preferredRegionId,
          soundEnabled: Boolean(prefRow.sound_enabled),
          reducedMotion: Boolean(prefRow.reduced_motion),
          shareApproxRegionOnGlobe: Boolean(prefRow.share_approx_region_on_globe),
        };
        applyVisualPreferences(merged);
        set({ preferences: merged });
      }

      set({
        blockedUsers: blocks,
        savedHistory: history,
      });
    } catch {
      // Keep graceful local defaults if backend temporarily unreachable
    }
  };

  return {
    guestSession:
      typeof window !== 'undefined'
        ? (() => {
            const stored = loadJson<GuestSession | null>(sessionStorage, GUEST_KEY, null);
            if (!stored) return null;
            if (new Date(stored.expiresAt).getTime() <= Date.now()) {
              sessionStorage.removeItem(GUEST_KEY);
              return null;
            }
            return stored;
          })()
        : null,
    user: null,
    authLoading: false,
    preferences: initialPrefs,
    currentLocation: regionToApproxLocation(initialPrefs.preferredRegionId),
    blockedUsers: typeof window !== 'undefined' ? loadJson<BlockedUserEntry[]>(localStorage, BLOCKS_KEY, []) : [],
    savedHistory: typeof window !== 'undefined' ? loadJson<Conversation[]>(localStorage, HISTORY_KEY, []) : [],

    initAuth: async () => {
      if (APP_MODE !== 'live' || !supabase) return;

      if (!authSubscriptionAttached) {
        authSubscriptionAttached = true;
        supabase.auth.onAuthStateChange((event) => {
          if (event === 'SIGNED_OUT') {
            set({ user: null, savedHistory: [] });
          } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
            void get().initAuth();
          }
        });
      }

      set({ authLoading: true });
      try {
        const { data } = await supabase.auth.getUser();
        if (data.user) {
          const { data: profile } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', data.user.id)
            .single();
          if (profile) {
            set({
              user: {
                id: profile.id,
                email: data.user.email || '',
                displayName: profile.display_name,
                bio: profile.bio || '',
                role: profile.role,
                preferredLanguage: profile.preferred_language || 'en',
                createdAt: profile.created_at,
                isSuspended: Boolean(profile.is_suspended),
                emailVerified: Boolean(data.user.email_confirmed_at),
                ageVerified: Boolean(profile.age_verified),
              },
            });
            await hydrateUserRelations(data.user.id);
          }
        }
      } finally {
        set({ authLoading: false });
      }
    },

    ensureGuestSession: async (turnstileToken?: string) => {
      const existing = get().guestSession;
      if (existing && new Date(existing.expiresAt).getTime() > Date.now()) {
        return existing;
      }
      const created = await dataService.createGuestSession(get().currentLocation, turnstileToken);
      set({ guestSession: created });
      try {
        sessionStorage.setItem(GUEST_KEY, JSON.stringify(created));
      } catch {
        // Ignore storage quota errors
      }
      return created;
    },

    clearGuestSession: () => {
      set({ guestSession: null });
      try {
        sessionStorage.removeItem(GUEST_KEY);
      } catch {
        // ignore
      }
    },

    setLocation: (location) => {
      set({ currentLocation: location });
    },

    updatePreferences: (patch) => {
      const next = { ...get().preferences, ...patch };
      set({ preferences: next });
      applyVisualPreferences(next);
      if (patch.preferredRegionId && !patch.allowLocationPermission) {
        set({ currentLocation: regionToApproxLocation(patch.preferredRegionId) });
      }
      try {
        localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }

      const activeUser = get().user;
      if (APP_MODE === 'live' && supabase && activeUser) {
        void supabase.from('user_preferences').upsert({
          user_id: activeUser.id,
          language: next.language,
          matching_mode: next.matchingMode,
          preferred_region_id: next.preferredRegionId,
          sound_enabled: next.soundEnabled,
          reduced_motion: next.reducedMotion,
          share_approx_region_on_globe: next.shareApproxRegionOnGlobe,
          updated_at: new Date().toISOString(),
        });
      }
    },

    blockUser: (publicId, displayName, reason) => {
      if (get().blockedUsers.some((b) => b.blockedPublicId === publicId)) return;
      const next: BlockedUserEntry[] = [
        {
          id: `blk-${Date.now()}`,
          blockedPublicId: publicId,
          displayName,
          reason,
          createdAt: new Date().toISOString(),
        },
        ...get().blockedUsers,
      ];
      set({ blockedUsers: next });
      try {
        localStorage.setItem(BLOCKS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }

      if (APP_MODE === 'live') {
        void supabaseAdapter
          .blockUser(publicId, displayName, reason, get().getActiveGuestToken())
          .catch(() => undefined);
      }
    },

    unblockUser: (publicId) => {
      const next = get().blockedUsers.filter((b) => b.blockedPublicId !== publicId);
      set({ blockedUsers: next });
      try {
        localStorage.setItem(BLOCKS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }

      if (APP_MODE === 'live') {
        void supabaseAdapter
          .unblockUser(publicId, get().getActiveGuestToken())
          .catch(() => undefined);
      }
    },

    isBlocked: (publicId) => get().blockedUsers.some((b) => b.blockedPublicId === publicId),

    // Guest conversations are NEVER persisted permanently by default.
    saveConversationToHistory: (conv) => {
      if (!get().user) return;
      const next = [
        { ...conv, isSavedForRegisteredUser: true },
        ...get().savedHistory.filter((c) => c.id !== conv.id),
      ].slice(0, 50);
      set({ savedHistory: next });
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
    },

    removeHistoryItem: (convId) => {
      const next = get().savedHistory.filter((c) => c.id !== convId);
      set({ savedHistory: next });
      try {
        localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
    },

    login: async (email, password) => {
      if (APP_MODE === 'live' && supabase) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) return { ok: false, error: error.message };
        await get().initAuth();
        return { ok: true };
      }
      const demoUser: UserProfile = {
        id: `dev-user-${generateRandomPublicId('U')}`,
        email,
        displayName: email.split('@')[0].slice(0, 20) || 'DemoTraveler',
        bio: 'Local development account (not connected to a live auth server).',
        role: email.toLowerCase().startsWith('admin@') ? 'admin' : 'user',
        preferredLanguage: get().preferences.language,
        createdAt: new Date().toISOString(),
        isSuspended: false,
        emailVerified: true,
        ageVerified: false,
      };
      set({ user: demoUser });
      return { ok: true };
    },

    register: async (displayName, email, password) => {
      const priorGuestToken = get().guestSession?.token;
      if (APP_MODE === 'live' && supabase) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: displayName } },
        });
        if (error) return { ok: false, error: error.message };
        await get().initAuth();

        // Optionally migrate eligible guest data (blocks & approximate region)
        if (priorGuestToken && get().user) {
          await supabaseAdapter.convertGuestToAccount(priorGuestToken).catch(() => undefined);
          get().clearGuestSession();
        }
        return { ok: true };
      }

      const demoUser: UserProfile = {
        id: `dev-user-${generateRandomPublicId('U')}`,
        email,
        displayName,
        bio: get().guestSession
          ? `Converted from guest session ${get().guestSession?.displayName}.`
          : 'Exploring conversations across Bangladesh and beyond.',
        role: 'user',
        preferredLanguage: get().preferences.language,
        createdAt: new Date().toISOString(),
        isSuspended: false,
        emailVerified: false,
        ageVerified: false,
      };
      set({ user: demoUser, guestSession: null });
      try {
        sessionStorage.removeItem(GUEST_KEY);
      } catch {
        // ignore
      }
      return { ok: true };
    },

    logout: async () => {
      if (APP_MODE === 'live' && supabase) {
        await supabase.auth.signOut();
      }
      set({ user: null });
    },

    signOutOtherSessions: async () => {
      if (APP_MODE === 'live' && supabase) {
        try {
          await supabaseAdapter.signOutOtherSessions();
          return { ok: true };
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : 'Unable to revoke other sessions.' };
        }
      }
      return { ok: true };
    },

    updateProfile: async (patch) => {
      const current = get().user;
      if (!current) return;
      if (APP_MODE === 'live' && supabase) {
        await supabase
          .from('profiles')
          .update({
            display_name: patch.displayName ?? current.displayName,
            bio: patch.bio ?? current.bio,
            preferred_language: patch.preferredLanguage ?? current.preferredLanguage,
            updated_at: new Date().toISOString(),
          })
          .eq('id', current.id);
      }
      set({ user: { ...current, ...patch } });
    },

    deleteAccount: async () => {
      if (APP_MODE === 'live' && supabase) {
        try {
          await supabaseAdapter.deleteAccount();
          await supabase.auth.signOut();
        } catch (err) {
          return { ok: false, error: err instanceof Error ? err.message : 'Account deletion failed.' };
        }
      }
      set({ user: null, savedHistory: [], blockedUsers: [] });
      try {
        localStorage.removeItem(HISTORY_KEY);
        localStorage.removeItem(BLOCKS_KEY);
      } catch {
        // ignore
      }
      return { ok: true };
    },

    getActiveActorPublicId: () => {
      const { user, guestSession } = get();
      if (user) return `REG-${user.id.slice(-6).toUpperCase()}`;
      if (guestSession) return guestSession.publicId;
      return 'ANON-PENDING';
    },

    getActiveDisplayName: () => {
      const { user, guestSession } = get();
      if (user) return user.displayName;
      if (guestSession) return guestSession.displayName;
      return 'Guest';
    },

    getActiveGuestToken: () => {
      const { user, guestSession } = get();
      if (user) return undefined;
      return guestSession?.token;
    },
  };
});
