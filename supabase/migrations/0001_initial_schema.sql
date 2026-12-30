-- ============================================================================
-- Two Strangers BD — Migration 0001: Initial PostgreSQL + PostGIS Schema
-- ============================================================================
-- Run this first in the Supabase SQL Editor (or via `supabase db push`).
--
-- Beginner note:
--   PostGIS adds the `GEOGRAPHY(POINT, 4326)` data type so PostgreSQL can
--   accurately calculate real Earth distances in meters between two users
--   using spherical math — completely free, no paid Maps/Distance API needed!
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "postgis";

-- Custom enums for strict server-side state validation
DO $$ BEGIN
  CREATE TYPE user_role AS ENUM ('user', 'moderator', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE matching_mode AS ENUM ('local', 'national', 'worldwide');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE match_queue_status AS ENUM ('waiting', 'matched', 'cancelled', 'expired');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE conversation_status AS ENUM ('active', 'ended', 'disconnected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE report_status AS ENUM ('open', 'reviewing', 'resolved', 'dismissed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE report_severity AS ENUM ('low', 'medium', 'high');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ----------------------------------------------------------------------------
-- 1. profiles (Optional registered accounts linked to Supabase Auth)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  public_id TEXT UNIQUE NOT NULL DEFAULT ('REG-' || UPPER(ENCODE(gen_random_bytes(5), 'hex'))),
  display_name TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 3 AND 28),
  bio TEXT NOT NULL DEFAULT '' CHECK (char_length(bio) <= 240),
  role user_role NOT NULL DEFAULT 'user',
  preferred_language TEXT NOT NULL DEFAULT 'en',
  is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  suspended_reason TEXT,
  age_verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. guest_sessions (Anonymous, expiring, non-sequential server-issued IDs)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.guest_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  public_id TEXT UNIQUE NOT NULL DEFAULT ('STR-' || UPPER(ENCODE(gen_random_bytes(6), 'hex'))),
  -- Store ONLY a SHA-256 hash of the bearer token, never the raw secret token.
  token_hash TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 3 AND 32),
  converted_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  ip_hash TEXT, -- Salted hash for rate limiting only; raw IP is never exposed
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_guest_sessions_expires ON public.guest_sessions(expires_at) WHERE revoked_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_guest_sessions_token_hash ON public.guest_sessions(token_hash);

-- ----------------------------------------------------------------------------
-- 3. user_locations (PRIVATE table — never publicly readable!)
--    Stores coarsened PostGIS geography point for matching.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_locations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  guest_session_id UUID REFERENCES public.guest_sessions(id) ON DELETE CASCADE,
  -- Exact/working point used strictly by PostGIS RPCs inside the backend
  geog GEOGRAPHY(POINT, 4326) NOT NULL,
  -- Coarse rounded label (~10km+ granularity) safe for aggregate clustering
  approx_city TEXT NOT NULL DEFAULT 'Approximate Area',
  country_code CHAR(2) NOT NULL DEFAULT 'WW',
  country_name TEXT NOT NULL DEFAULT 'Global',
  source TEXT NOT NULL CHECK (source IN ('browser_gps', 'manual_region', 'worldwide_only')),
  precision_km INTEGER NOT NULL DEFAULT 10 CHECK (precision_km >= 0 AND precision_km <= 500),
  share_on_globe BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '12 hours'),
  CONSTRAINT chk_location_owner CHECK (
    (user_id IS NOT NULL)::INT + (guest_session_id IS NOT NULL)::INT = 1
  ),
  UNIQUE (user_id),
  UNIQUE (guest_session_id)
);

-- Geospatial index makes "find users within 10km/25km/50km" blazing fast!
CREATE INDEX IF NOT EXISTS idx_user_locations_geog ON public.user_locations USING GIST (geog);
CREATE INDEX IF NOT EXISTS idx_user_locations_country ON public.user_locations(country_code);
CREATE INDEX IF NOT EXISTS idx_user_locations_expires ON public.user_locations(expires_at);

-- ----------------------------------------------------------------------------
-- 4. user_preferences
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  language TEXT NOT NULL DEFAULT 'en',
  matching_mode matching_mode NOT NULL DEFAULT 'local',
  preferred_region_id TEXT NOT NULL DEFAULT 'bd-dhaka',
  sound_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  reduced_motion BOOLEAN NOT NULL DEFAULT FALSE,
  share_approx_region_on_globe BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 5. matching_queue (Active users searching for a stranger)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.matching_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  guest_session_id UUID REFERENCES public.guest_sessions(id) ON DELETE CASCADE,
  public_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  language TEXT NOT NULL DEFAULT 'en',
  matching_mode matching_mode NOT NULL DEFAULT 'local',
  current_stage INTEGER NOT NULL DEFAULT 1 CHECK (current_stage BETWEEN 1 AND 9),
  geog GEOGRAPHY(POINT, 4326),
  country_code CHAR(2) NOT NULL DEFAULT 'WW',
  approx_city TEXT NOT NULL DEFAULT 'Worldwide',
  last_partner_public_id TEXT, -- Avoid immediately rematching the same stranger
  status match_queue_status NOT NULL DEFAULT 'waiting',
  matched_conversation_id UUID,
  enqueued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (NOW() + INTERVAL '10 minutes'),
  CONSTRAINT chk_queue_owner CHECK (
    (user_id IS NOT NULL)::INT + (guest_session_id IS NOT NULL)::INT = 1
  )
);

-- Partial unique indexes guarantee one user cannot be in the waiting queue twice!
CREATE UNIQUE INDEX IF NOT EXISTS uq_queue_waiting_user
  ON public.matching_queue(user_id) WHERE status = 'waiting' AND user_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_queue_waiting_guest
  ON public.matching_queue(guest_session_id) WHERE status = 'waiting' AND guest_session_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_queue_geog_waiting
  ON public.matching_queue USING GIST (geog) WHERE status = 'waiting';
CREATE INDEX IF NOT EXISTS idx_queue_status_stage
  ON public.matching_queue(status, current_stage, enqueued_at);

-- ----------------------------------------------------------------------------
-- 6. conversations
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  status conversation_status NOT NULL DEFAULT 'active',
  matched_stage INTEGER NOT NULL DEFAULT 1,
  matched_radius_label TEXT NOT NULL DEFAULT 'Worldwide',
  is_ephemeral BOOLEAN NOT NULL DEFAULT TRUE, -- True for guest-only chats (auto-purged)
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ -- Set when ephemeral so background cleanup purges guest chats
);

CREATE INDEX IF NOT EXISTS idx_conversations_status ON public.conversations(status);
CREATE INDEX IF NOT EXISTS idx_conversations_expires ON public.conversations(expires_at) WHERE expires_at IS NOT NULL;

ALTER TABLE public.matching_queue
  DROP CONSTRAINT IF EXISTS fk_queue_conversation;
ALTER TABLE public.matching_queue
  ADD CONSTRAINT fk_queue_conversation
  FOREIGN KEY (matched_conversation_id) REFERENCES public.conversations(id) ON DELETE SET NULL;

-- ----------------------------------------------------------------------------
-- 7. conversation_participants
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.conversation_participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  guest_session_id UUID REFERENCES public.guest_sessions(id) ON DELETE CASCADE,
  public_id TEXT NOT NULL,
  display_name TEXT NOT NULL,
  approx_region TEXT NOT NULL DEFAULT 'Worldwide',
  country_code CHAR(2) NOT NULL DEFAULT 'WW',
  distance_band TEXT NOT NULL DEFAULT 'Worldwide',
  is_saved BOOLEAN NOT NULL DEFAULT FALSE, -- Only registered users can persist chats
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  left_at TIMESTAMPTZ,
  CONSTRAINT chk_participant_owner CHECK (
    (user_id IS NOT NULL)::INT + (guest_session_id IS NOT NULL)::INT = 1
  ),
  UNIQUE (conversation_id, public_id)
);

CREATE INDEX IF NOT EXISTS idx_conv_part_user ON public.conversation_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_conv_part_guest ON public.conversation_participants(guest_session_id);
CREATE INDEX IF NOT EXISTS idx_conv_part_conv ON public.conversation_participants(conversation_id);

-- ----------------------------------------------------------------------------
-- 8. messages
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  sender_guest_id UUID REFERENCES public.guest_sessions(id) ON DELETE SET NULL,
  sender_public_id TEXT NOT NULL,
  client_temp_id TEXT,
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  -- Prevents duplicate message inserts on flaky mobile networks
  UNIQUE (conversation_id, sender_public_id, client_temp_id)
);

CREATE INDEX IF NOT EXISTS idx_messages_conv_created ON public.messages(conversation_id, created_at ASC);

-- ----------------------------------------------------------------------------
-- 9. blocked_users
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.blocked_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocker_guest_id UUID REFERENCES public.guest_sessions(id) ON DELETE CASCADE,
  blocked_public_id TEXT NOT NULL,
  blocked_display_name TEXT NOT NULL DEFAULT 'Stranger',
  reason TEXT CHECK (char_length(reason) <= 200),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT chk_blocker_owner CHECK (
    (blocker_user_id IS NOT NULL)::INT + (blocker_guest_id IS NOT NULL)::INT = 1
  )
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_block_user_target
  ON public.blocked_users(blocker_user_id, blocked_public_id) WHERE blocker_user_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_block_guest_target
  ON public.blocked_users(blocker_guest_id, blocked_public_id) WHERE blocker_guest_id IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 10. abuse_reports
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.abuse_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reporter_guest_id UUID REFERENCES public.guest_sessions(id) ON DELETE SET NULL,
  reporter_public_id TEXT NOT NULL,
  reported_public_id TEXT NOT NULL,
  conversation_id UUID REFERENCES public.conversations(id) ON DELETE SET NULL,
  category TEXT NOT NULL CHECK (category IN (
    'harassment', 'spam', 'inappropriate_content',
    'scam_or_phishing', 'impersonation', 'minor_safety', 'other'
  )),
  details TEXT NOT NULL CHECK (char_length(details) BETWEEN 5 AND 500),
  severity report_severity NOT NULL DEFAULT 'medium',
  status report_status NOT NULL DEFAULT 'open',
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON public.abuse_reports(status, severity, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_reported ON public.abuse_reports(reported_public_id);

-- ----------------------------------------------------------------------------
-- 11. moderation_actions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.moderation_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_identifier TEXT NOT NULL,
  notes TEXT CHECK (char_length(notes) <= 500),
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mod_actions_created ON public.moderation_actions(created_at DESC);

-- ----------------------------------------------------------------------------
-- 12. user_activity (Rate limiting & suspicious activity audit trail)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_public_id TEXT NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN ('guest_create', 'location_update', 'match_request', 'message_send', 'report_submit')),
  ip_hash TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_activity_rate_limit ON public.user_activity(actor_public_id, action_type, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_ip_rate ON public.user_activity(ip_hash, action_type, created_at DESC) WHERE ip_hash IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 13. platform_settings (Backend-configurable radius stages & rate limits)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  description TEXT,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.platform_settings (key, value, description)
VALUES
  (
    'radius_stages',
    '[
      {"stage":1,"label":"10 km","radiusKm":10,"scope":"radius","waitSeconds":3,"description":"Immediate neighborhood search"},
      {"stage":2,"label":"25 km","radiusKm":25,"scope":"radius","waitSeconds":3,"description":"Nearby city area"},
      {"stage":3,"label":"50 km","radiusKm":50,"scope":"radius","waitSeconds":3,"description":"Surrounding district"},
      {"stage":4,"label":"100 km","radiusKm":100,"scope":"radius","waitSeconds":3,"description":"Neighboring districts"},
      {"stage":5,"label":"200 km","radiusKm":200,"scope":"radius","waitSeconds":3,"description":"Broader division corridor"},
      {"stage":6,"label":"500 km","radiusKm":500,"scope":"radius","waitSeconds":3,"description":"Cross-regional radius"},
      {"stage":7,"label":"Entire Bangladesh","radiusKm":null,"scope":"country","waitSeconds":4,"description":"All 8 divisions across Bangladesh"},
      {"stage":8,"label":"Nearby Countries","radiusKm":2200,"scope":"nearby_countries","waitSeconds":4,"description":"South & Southeast Asia region"},
      {"stage":9,"label":"Worldwide","radiusKm":null,"scope":"worldwide","waitSeconds":5,"description":"Open global matching pool"}
    ]'::jsonb,
    'Ordered geographical expansion stages used by the matchmaking RPC'
  ),
  (
    'security_limits',
    '{"guestSessionHours":12,"messagesPerMinute":20,"matchRequestsPerMinute":6,"minClusterSizeForGlobe":3}'::jsonb,
    'Global rate limits, guest session TTL, and globe k-anonymity minimum cluster size'
  )
ON CONFLICT (key) DO NOTHING;

-- Automatically create a profile row when a new user registers via Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (
    NEW.id,
    COALESCE(NULLIF(trim(NEW.raw_user_meta_data->>'display_name'), ''), 'Traveler_' || substr(NEW.id::text, 1, 6))
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- Enable Supabase Realtime publication for messages & conversations
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.conversations;
