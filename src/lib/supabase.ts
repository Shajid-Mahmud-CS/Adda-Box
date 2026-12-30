import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { AppMode } from '@/types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';
const forceDevMode = import.meta.env.VITE_FORCE_DEV_MODE === 'true';

/**
 * Turnstile PUBLIC site key only.
 * The secret verification key MUST stay exclusively in Supabase Edge Function secrets.
 */
export const TURNSTILE_SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim() || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    supabaseUrl.startsWith('https://') &&
    !forceDevMode
);

export const APP_MODE: AppMode = isSupabaseConfigured ? 'live' : 'development';

/**
 * Browser-safe Supabase client.
 * Uses ONLY the public anon key — never a service_role key!
 * Security is enforced by PostgreSQL Row Level Security (RLS) and Edge Functions.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

export function getAppModeLabel(): string {
  return APP_MODE === 'live' ? 'Live Backend' : 'Development Mode';
}
