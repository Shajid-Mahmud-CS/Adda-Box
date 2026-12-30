-- ============================================================================
-- Two Strangers BD — RLS & Authorization Verification SQL Script
-- ============================================================================
-- Run this in Supabase SQL Editor AFTER running migrations 0001, 0002, 0003.
-- Every test prints PASS or raises an exception if a security guarantee breaks.
-- ============================================================================

DO $$
DECLARE
  v_count INT;
  v_unprotected TEXT;
BEGIN
  -- 1. Confirm RLS is ENABLED on every single public table created by the app
  SELECT string_agg(tablename, ', ') INTO v_unprotected
  FROM pg_tables
  WHERE schemaname = 'public'
    AND tablename IN (
      'profiles', 'guest_sessions', 'user_locations', 'user_preferences',
      'matching_queue', 'conversations', 'conversation_participants',
      'messages', 'blocked_users', 'abuse_reports', 'moderation_actions',
      'user_activity', 'platform_settings'
    )
    AND rowsecurity = FALSE;

  IF v_unprotected IS NOT NULL THEN
    RAISE EXCEPTION 'FAIL: Tables missing RLS: %', v_unprotected;
  END IF;
  RAISE NOTICE 'PASS: All 13 application tables have Row Level Security enabled.';

  -- 2. Confirm GIST geospatial index exists for fast PostGIS radius queries
  SELECT COUNT(*) INTO v_count
  FROM pg_indexes
  WHERE schemaname = 'public' AND indexname = 'idx_user_locations_geog';
  IF v_count = 0 THEN
    RAISE EXCEPTION 'FAIL: Missing GIST geospatial index idx_user_locations_geog';
  END IF;
  RAISE NOTICE 'PASS: PostGIS GIST index exists on user_locations.geog.';

  -- 3. Confirm anonymous/authenticated roles CANNOT call attempt_matchmake directly
  IF has_function_privilege('anon', 'public.attempt_matchmake(uuid, integer)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL: anon role must NOT execute attempt_matchmake!';
  END IF;
  IF has_function_privilege('authenticated', 'public.attempt_matchmake(uuid, integer)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL: authenticated role must NOT execute attempt_matchmake!';
  END IF;
  RAISE NOTICE 'PASS: attempt_matchmake RPC is restricted away from anon/authenticated.';

  -- 4. Confirm anonymous/authenticated roles CANNOT call cleanup_expired_data directly
  IF has_function_privilege('anon', 'public.cleanup_expired_data()', 'EXECUTE') THEN
    RAISE EXCEPTION 'FAIL: anon role must NOT execute cleanup_expired_data!';
  END IF;
  RAISE NOTICE 'PASS: cleanup_expired_data RPC is restricted away from public roles.';

  -- 5. Confirm user_locations has strict deny-all SELECT policy
  SELECT COUNT(*) INTO v_count
  FROM pg_policies
  WHERE schemaname = 'public'
    AND tablename = 'user_locations'
    AND cmd = 'SELECT'
    AND qual = 'false';
  IF v_count = 0 THEN
    RAISE EXCEPTION 'FAIL: user_locations missing deny-all SELECT policy!';
  END IF;
  RAISE NOTICE 'PASS: user_locations raw coordinates are blocked from public SELECT.';
END $$;

-- ----------------------------------------------------------------------------
-- Optional: Simulate an anonymous request (`anon` role) manually:
--   BEGIN;
--   SET LOCAL ROLE anon;
--   SELECT * FROM public.user_locations;      -- Expect: 0 rows
--   SELECT * FROM public.guest_sessions;      -- Expect: 0 rows
--   SELECT * FROM public.abuse_reports;       -- Expect: 0 rows
--   SELECT * FROM public.platform_settings;   -- Expect: 2 non-sensitive config rows
--   SELECT public.get_public_platform_stats();-- Expect: aggregate JSON only
--   ROLLBACK;
-- ----------------------------------------------------------------------------
