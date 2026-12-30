-- ============================================================================
-- Two Strangers BD — Migration 0003: Atomic PostGIS Matchmaking & Privacy RPCs
-- ============================================================================
-- Why PostgreSQL RPCs instead of client-side JavaScript?
--   1. Atomic locking (`FOR UPDATE SKIP LOCKED`) ensures two strangers can
--      NEVER accidentally get matched into two simultaneous chats at once.
--   2. PostGIS `ST_DWithin` / `ST_Distance` runs inside the database on real
--      spherical Earth coordinates, so exact GPS never leaves the backend.
--   3. Blocks, last-partner avoidance, and privacy-safe distance bands are all
--      enforced on the server.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.distance_to_band(km DOUBLE PRECISION, same_country BOOLEAN)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
BEGIN
  IF km IS NULL THEN
    RETURN CASE WHEN same_country THEN 'In Bangladesh' ELSE 'Worldwide' END;
  ELSIF km <= 10 THEN RETURN 'Within 10 km';
  ELSIF km <= 25 THEN RETURN 'Within 25 km';
  ELSIF km <= 50 THEN RETURN 'Within 50 km';
  ELSIF km <= 100 THEN RETURN 'Within 100 km';
  ELSIF km <= 200 THEN RETURN 'Within 200 km';
  ELSIF km <= 500 THEN RETURN 'Within 500 km';
  ELSIF same_country THEN RETURN 'Same country';
  ELSIF km <= 2200 THEN RETURN 'Nearby region';
  ELSE RETURN 'International';
  END IF;
END;
$$;

-- ----------------------------------------------------------------------------
-- Atomic matchmaking RPC (called strictly by trusted Edge Functions via service_role)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.attempt_matchmake(
  p_queue_id UUID,
  p_stage INTEGER
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_me public.matching_queue%ROWTYPE;
  v_candidate public.matching_queue%ROWTYPE;
  v_max_meters DOUBLE PRECISION;
  v_stage_label TEXT;
  v_scope TEXT;
  v_conv_id UUID;
  v_dist_km DOUBLE PRECISION;
  v_same_country BOOLEAN;
  v_nearby_codes TEXT[] := ARRAY['BD','IN','NP','BT','LK','PK','MY','SG','TH','MM'];
  v_is_ephemeral BOOLEAN;
BEGIN
  -- 1. Lock caller's queue entry
  SELECT * INTO v_me
  FROM public.matching_queue
  WHERE id = p_queue_id
    AND status = 'waiting'
    AND expires_at > NOW()
  FOR UPDATE;

  IF NOT FOUND THEN
    -- Check if already matched concurrently by another caller
    SELECT * INTO v_me FROM public.matching_queue WHERE id = p_queue_id;
    IF v_me.status = 'matched' AND v_me.matched_conversation_id IS NOT NULL THEN
      RETURN jsonb_build_object(
        'matched', TRUE,
        'conversation_id', v_me.matched_conversation_id,
        'already_matched', TRUE
      );
    END IF;
    RETURN jsonb_build_object('matched', FALSE, 'reason', 'queue_entry_inactive');
  END IF;

  -- Update stage
  UPDATE public.matching_queue
  SET current_stage = LEAST(GREATEST(p_stage, 1), 9),
      updated_at = NOW()
  WHERE id = v_me.id;

  -- Resolve stage parameters from platform_settings
  SELECT
    CASE WHEN (elem->>'radiusKm') IS NULL THEN NULL ELSE (elem->>'radiusKm')::DOUBLE PRECISION * 1000 END,
    elem->>'label',
    elem->>'scope'
  INTO v_max_meters, v_stage_label, v_scope
  FROM public.platform_settings ps,
       jsonb_array_elements(ps.value) elem
  WHERE ps.key = 'radius_stages'
    AND (elem->>'stage')::INT = LEAST(GREATEST(p_stage, 1), 9)
  LIMIT 1;

  IF v_scope IS NULL THEN
    v_scope := 'worldwide';
    v_stage_label := 'Worldwide';
  END IF;

  -- 2. Atomically lock the CLOSEST eligible waiting stranger
  SELECT q.* INTO v_candidate
  FROM public.matching_queue q
  WHERE q.id <> v_me.id
    AND q.status = 'waiting'
    AND q.expires_at > NOW()
    -- Avoid rematching the exact same stranger immediately
    AND COALESCE(q.public_id, '') <> COALESCE(v_me.last_partner_public_id, '__none__')
    AND COALESCE(v_me.public_id, '') <> COALESCE(q.last_partner_public_id, '__none__')
    -- Respect blocks in BOTH directions
    AND NOT EXISTS (
      SELECT 1 FROM public.blocked_users b
      WHERE (
        (v_me.user_id IS NOT NULL AND b.blocker_user_id = v_me.user_id AND b.blocked_public_id = q.public_id)
        OR (v_me.guest_session_id IS NOT NULL AND b.blocker_guest_id = v_me.guest_session_id AND b.blocked_public_id = q.public_id)
        OR (q.user_id IS NOT NULL AND b.blocker_user_id = q.user_id AND b.blocked_public_id = v_me.public_id)
        OR (q.guest_session_id IS NOT NULL AND b.blocker_guest_id = q.guest_session_id AND b.blocked_public_id = v_me.public_id)
      )
    )
    -- Respect language preference (when neither chose 'any')
    AND (
      v_me.language = 'any'
      OR q.language = 'any'
      OR v_me.language = q.language
    )
    -- Apply geographical matching stage
    AND (
      v_scope = 'worldwide'
      OR (v_scope = 'nearby_countries' AND (q.country_code = ANY(v_nearby_codes) OR (v_me.geog IS NOT NULL AND q.geog IS NOT NULL AND ST_DWithin(v_me.geog, q.geog, COALESCE(v_max_meters, 2200000)))))
      OR (v_scope = 'country' AND q.country_code = v_me.country_code AND v_me.country_code <> 'WW')
      OR (v_scope = 'radius' AND v_me.geog IS NOT NULL AND q.geog IS NOT NULL AND ST_DWithin(v_me.geog, q.geog, v_max_meters))
    )
  ORDER BY
    CASE
      WHEN v_me.geog IS NOT NULL AND q.geog IS NOT NULL
        THEN ST_Distance(v_me.geog, q.geog)
      ELSE 999999999
    END ASC,
    q.enqueued_at ASC
  LIMIT 1
  FOR UPDATE SKIP LOCKED;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'matched', FALSE,
      'stage', p_stage,
      'stage_label', v_stage_label
    );
  END IF;

  -- 3. Compute privacy-safe distance band (never return exact km or raw coords!)
  IF v_me.geog IS NOT NULL AND v_candidate.geog IS NOT NULL THEN
    v_dist_km := ST_Distance(v_me.geog, v_candidate.geog) / 1000.0;
  END IF;
  v_same_country := (v_me.country_code = v_candidate.country_code AND v_me.country_code <> 'WW');
  v_is_ephemeral := (v_me.user_id IS NULL AND v_candidate.user_id IS NULL);

  -- 4. Create conversation atomically
  INSERT INTO public.conversations (status, matched_stage, matched_radius_label, is_ephemeral, expires_at)
  VALUES (
    'active',
    p_stage,
    v_stage_label,
    v_is_ephemeral,
    CASE WHEN v_is_ephemeral THEN NOW() + INTERVAL '24 hours' ELSE NULL END
  )
  RETURNING id INTO v_conv_id;

  -- Insert both participants (each sees only the other's approximate region & distance band)
  INSERT INTO public.conversation_participants (
    conversation_id, user_id, guest_session_id, public_id, display_name, approx_region, country_code, distance_band
  )
  VALUES
    (v_conv_id, v_me.user_id, v_me.guest_session_id, v_me.public_id, v_me.display_name, v_me.approx_city, v_me.country_code, public.distance_to_band(v_dist_km, v_same_country)),
    (v_conv_id, v_candidate.user_id, v_candidate.guest_session_id, v_candidate.public_id, v_candidate.display_name, v_candidate.approx_city, v_candidate.country_code, public.distance_to_band(v_dist_km, v_same_country));

  -- Mark both queue rows as matched
  UPDATE public.matching_queue
  SET status = 'matched',
      matched_conversation_id = v_conv_id,
      updated_at = NOW()
  WHERE id IN (v_me.id, v_candidate.id);

  RETURN jsonb_build_object(
    'matched', TRUE,
    'conversation_id', v_conv_id,
    'stage', p_stage,
    'stage_label', v_stage_label,
    'partner', jsonb_build_object(
      'public_id', v_candidate.public_id,
      'display_name', v_candidate.display_name,
      'approx_region', v_candidate.approx_city,
      'country_code', v_candidate.country_code,
      'distance_band', public.distance_to_band(v_dist_km, v_same_country),
      'matched_stage', p_stage,
      'is_registered', (v_candidate.user_id IS NOT NULL)
    )
  );
END;
$$;

-- Restrict RPC execution strictly to backend service_role
REVOKE ALL ON FUNCTION public.attempt_matchmake(UUID, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.attempt_matchmake(UUID, INTEGER) FROM anon, authenticated;

-- ----------------------------------------------------------------------------
-- Privacy-preserving aggregate stats for the Homepage & Globe
-- Enforces k-anonymity (suppresses small clusters so individuals can't be traced)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_public_globe_clusters()
RETURNS TABLE (
  region_name TEXT,
  country_name TEXT,
  country_code TEXT,
  lat DOUBLE PRECISION,
  lng DOUBLE PRECISION,
  active_users BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH threshold AS (
    SELECT COALESCE((value->>'minClusterSizeForGlobe')::INT, 3) AS min_count
    FROM public.platform_settings
    WHERE key = 'security_limits'
  )
  SELECT
    l.approx_city AS region_name,
    l.country_name,
    l.country_code::TEXT,
    ROUND(ST_Y(l.geog::geometry)::numeric, 1)::DOUBLE PRECISION AS lat,
    ROUND(ST_X(l.geog::geometry)::numeric, 1)::DOUBLE PRECISION AS lng,
    COUNT(*) AS active_users
  FROM public.user_locations l, threshold t
  WHERE l.share_on_globe = TRUE
    AND l.expires_at > NOW()
    AND l.country_code <> 'WW'
  GROUP BY l.approx_city, l.country_name, l.country_code, ROUND(ST_Y(l.geog::geometry)::numeric, 1), ROUND(ST_X(l.geog::geometry)::numeric, 1), t.min_count
  HAVING COUNT(*) >= t.min_count;
$$;

CREATE OR REPLACE FUNCTION public.get_public_platform_stats()
RETURNS JSONB
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'online_users', (
      SELECT COUNT(*) FROM public.guest_sessions WHERE revoked_at IS NULL AND expires_at > NOW() AND last_seen_at > NOW() - INTERVAL '15 minutes'
    ),
    'active_conversations', (
      SELECT COUNT(*) FROM public.conversations WHERE status = 'active'
    ),
    'countries_represented', (
      SELECT COUNT(DISTINCT country_code) FROM public.user_locations WHERE expires_at > NOW() AND country_code <> 'WW'
    ),
    'updated_at', NOW()
  );
$$;

-- ----------------------------------------------------------------------------
-- Scheduled cleanup RPC (call via Supabase pg_cron or Edge Function cron)
-- Purges expired guest sessions, stale locations, queue entries, & ephemeral chats
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.cleanup_expired_data()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_locs INT;
  v_queue INT;
  v_convs INT;
  v_guests INT;
  v_activity INT;
BEGIN
  DELETE FROM public.user_locations WHERE expires_at < NOW();
  GET DIAGNOSTICS v_locs = ROW_COUNT;

  UPDATE public.matching_queue SET status = 'expired' WHERE status = 'waiting' AND expires_at < NOW();
  GET DIAGNOSTICS v_queue = ROW_COUNT;

  DELETE FROM public.conversations WHERE is_ephemeral = TRUE AND expires_at IS NOT NULL AND expires_at < NOW();
  GET DIAGNOSTICS v_convs = ROW_COUNT;

  DELETE FROM public.guest_sessions WHERE expires_at < NOW() - INTERVAL '1 day';
  GET DIAGNOSTICS v_guests = ROW_COUNT;

  DELETE FROM public.user_activity WHERE created_at < NOW() - INTERVAL '7 days';
  GET DIAGNOSTICS v_activity = ROW_COUNT;

  RETURN jsonb_build_object(
    'locations_deleted', v_locs,
    'queue_expired', v_queue,
    'ephemeral_conversations_deleted', v_convs,
    'guest_sessions_purged', v_guests,
    'activity_logs_purged', v_activity
  );
END;
$$;

REVOKE ALL ON FUNCTION public.cleanup_expired_data() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cleanup_expired_data() FROM anon, authenticated;
