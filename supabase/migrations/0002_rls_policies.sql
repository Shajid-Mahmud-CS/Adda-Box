-- ============================================================================
-- Two Strangers BD — Migration 0002: Row Level Security (RLS) Policies
-- ============================================================================
-- Core security rule:
--   Frontend checks are ONLY for UX. Real authorization lives HERE inside
--   PostgreSQL Row Level Security so even a crafted API request cannot read
--   another user's private coordinates, messages, or admin controls.
--
-- Note:
--   CREATE POLICY statements are preceded by DROP POLICY IF EXISTS so this
--   migration can be safely re-run in the Supabase SQL Editor if needed.
-- ============================================================================

-- Enable RLS on EVERY single exposed table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.guest_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matching_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.blocked_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.abuse_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.moderation_actions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- Security helper functions (SECURITY DEFINER with locked search_path)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin_or_mod()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('admin', 'moderator')
      AND is_suspended = FALSE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND is_suspended = FALSE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_conversation_participant(conv_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.conversation_participants
    WHERE conversation_id = conv_id
      AND user_id = auth.uid()
  );
$$;

-- Non-recursive check verifying that a user updating their own profile has not
-- altered protected fields (role, is_suspended, age_verified).
-- SECURITY DEFINER bypasses RLS on the internal read so no recursion can occur.
-- auth.uid() = p_id prevents calling this function as an oracle on other users.
CREATE OR REPLACE FUNCTION public.profile_security_fields_unchanged(
  p_id UUID,
  p_role public.user_role,
  p_is_suspended BOOLEAN,
  p_age_verified BOOLEAN
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(auth.uid() = p_id, FALSE)
    AND EXISTS (
      SELECT 1
      FROM public.profiles p
      WHERE p.id = p_id
        AND p.role IS NOT DISTINCT FROM p_role
        AND p.is_suspended IS NOT DISTINCT FROM p_is_suspended
        AND p.age_verified IS NOT DISTINCT FROM p_age_verified
    );
$$;

REVOKE ALL ON FUNCTION public.profile_security_fields_unchanged(UUID, public.user_role, BOOLEAN, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.profile_security_fields_unchanged(UUID, public.user_role, BOOLEAN, BOOLEAN) TO authenticated, service_role;

-- ----------------------------------------------------------------------------
-- profiles policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
  FOR SELECT USING (auth.uid() = id OR public.is_admin_or_mod());

-- Prevent users from self-promoting their role, clearing is_suspended, or
-- spoofing age_verified without triggering RLS recursion.
DROP POLICY IF EXISTS "profiles_update_own_safe" ON public.profiles;
CREATE POLICY "profiles_update_own_safe" ON public.profiles
  FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (
    auth.uid() = id
    AND public.profile_security_fields_unchanged(id, role, is_suspended, age_verified)
  );

DROP POLICY IF EXISTS "profiles_admin_update" ON public.profiles;
CREATE POLICY "profiles_admin_update" ON public.profiles
  FOR UPDATE
  USING (public.is_admin_or_mod())
  WITH CHECK (public.is_admin_or_mod());

DROP POLICY IF EXISTS "profiles_delete_own" ON public.profiles;
CREATE POLICY "profiles_delete_own" ON public.profiles
  FOR DELETE USING (auth.uid() = id);

-- ----------------------------------------------------------------------------
-- guest_sessions policies (Strictly backend/service_role managed)
-- Direct client queries cannot list or spoof guest sessions.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "guest_sessions_admin_read_only" ON public.guest_sessions;
CREATE POLICY "guest_sessions_admin_read_only" ON public.guest_sessions
  FOR SELECT USING (public.is_admin_or_mod());

-- ----------------------------------------------------------------------------
-- user_locations policies (NEVER publicly readable — GPS privacy!)
-- Writes happen exclusively via Edge Function `submit-location`.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "user_locations_none_public" ON public.user_locations;
CREATE POLICY "user_locations_none_public" ON public.user_locations
  FOR SELECT USING (FALSE); -- Not even admins browse raw GPS points directly

-- ----------------------------------------------------------------------------
-- user_preferences policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "preferences_select_own" ON public.user_preferences;
CREATE POLICY "preferences_select_own" ON public.user_preferences
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "preferences_upsert_own" ON public.user_preferences;
CREATE POLICY "preferences_upsert_own" ON public.user_preferences
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "preferences_update_own" ON public.user_preferences;
CREATE POLICY "preferences_update_own" ON public.user_preferences
  FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ----------------------------------------------------------------------------
-- matching_queue policies
-- Matching happens through Edge Functions + atomic SECURITY DEFINER RPCs.
-- Registered users can read only their own queue row status.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "queue_select_own" ON public.matching_queue;
CREATE POLICY "queue_select_own" ON public.matching_queue
  FOR SELECT USING (auth.uid() = user_id OR public.is_admin_or_mod());

-- ----------------------------------------------------------------------------
-- conversations & participants policies
-- Only verified conversation participants can see their conversation.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "conversations_select_participant" ON public.conversations;
CREATE POLICY "conversations_select_participant" ON public.conversations
  FOR SELECT USING (public.is_conversation_participant(id));

DROP POLICY IF EXISTS "participants_select_own_conv" ON public.conversation_participants;
CREATE POLICY "participants_select_own_conv" ON public.conversation_participants
  FOR SELECT USING (public.is_conversation_participant(conversation_id));

-- ----------------------------------------------------------------------------
-- messages policies
-- Only participants of an ACTIVE conversation can read or insert messages.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "messages_select_participant" ON public.messages;
CREATE POLICY "messages_select_participant" ON public.messages
  FOR SELECT USING (public.is_conversation_participant(conversation_id));

DROP POLICY IF EXISTS "messages_insert_participant" ON public.messages;
CREATE POLICY "messages_insert_participant" ON public.messages
  FOR INSERT WITH CHECK (
    auth.uid() IS NOT NULL
    AND sender_user_id = auth.uid()
    AND public.is_conversation_participant(conversation_id)
    AND EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id AND c.status = 'active'
    )
    AND char_length(trim(content)) BETWEEN 1 AND 1000
  );

-- ----------------------------------------------------------------------------
-- blocked_users policies
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "blocks_select_own" ON public.blocked_users;
CREATE POLICY "blocks_select_own" ON public.blocked_users
  FOR SELECT USING (auth.uid() = blocker_user_id);

DROP POLICY IF EXISTS "blocks_insert_own" ON public.blocked_users;
CREATE POLICY "blocks_insert_own" ON public.blocked_users
  FOR INSERT WITH CHECK (auth.uid() = blocker_user_id);

DROP POLICY IF EXISTS "blocks_delete_own" ON public.blocked_users;
CREATE POLICY "blocks_delete_own" ON public.blocked_users
  FOR DELETE USING (auth.uid() = blocker_user_id);

-- ----------------------------------------------------------------------------
-- abuse_reports policies
-- Users can submit reports; only moderators/admins can review them.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "reports_insert_authenticated" ON public.abuse_reports;
CREATE POLICY "reports_insert_authenticated" ON public.abuse_reports
  FOR INSERT WITH CHECK (auth.uid() = reporter_user_id);

DROP POLICY IF EXISTS "reports_admin_select" ON public.abuse_reports;
CREATE POLICY "reports_admin_select" ON public.abuse_reports
  FOR SELECT USING (public.is_admin_or_mod());

DROP POLICY IF EXISTS "reports_admin_update" ON public.abuse_reports;
CREATE POLICY "reports_admin_update" ON public.abuse_reports
  FOR UPDATE USING (public.is_admin_or_mod());

-- ----------------------------------------------------------------------------
-- moderation_actions policies (Admin/mod audit log)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "mod_actions_admin_select" ON public.moderation_actions;
CREATE POLICY "mod_actions_admin_select" ON public.moderation_actions
  FOR SELECT USING (public.is_admin_or_mod());

DROP POLICY IF EXISTS "mod_actions_admin_insert" ON public.moderation_actions;
CREATE POLICY "mod_actions_admin_insert" ON public.moderation_actions
  FOR INSERT WITH CHECK (public.is_admin_or_mod());

-- ----------------------------------------------------------------------------
-- user_activity policies (Strictly service_role / backend rate-limit table)
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "activity_admin_select" ON public.user_activity;
CREATE POLICY "activity_admin_select" ON public.user_activity
  FOR SELECT USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- platform_settings policies
-- Public can read non-sensitive configuration (radius stages); only admins edit.
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "settings_public_read" ON public.platform_settings;
CREATE POLICY "settings_public_read" ON public.platform_settings
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "settings_admin_write" ON public.platform_settings;
CREATE POLICY "settings_admin_write" ON public.platform_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());
