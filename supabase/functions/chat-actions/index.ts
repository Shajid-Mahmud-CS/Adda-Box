import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { checkRateLimit, getServiceClient, verifyActor } from '../_shared/security.ts';

/**
 * Unified, authenticated action handler that works safely for BOTH:
 *   - Optional registered users (Supabase Auth JWT)
 *   - Anonymous guests (SHA-256 hashed server-issued `x-guest-token`)
 *
 * Actions:
 *   - get_conversation: fetch conversation details, partner summary, and ordered messages
 *   - end_conversation: mark an active conversation as ended/disconnected
 *   - block_user: add a block entry in both guest and registered modes
 *   - unblock_user: remove a block entry
 *   - list_blocks: list caller's blocked users
 *   - submit_report: create an abuse report securely (works for guests too!)
 *   - convert_guest: attach a guest session's blocks/history to a newly registered account
 */
Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);

  try {
    const supabase = getServiceClient();
    const actor = await verifyActor(req, supabase);
    if (!actor) return jsonResponse({ error: 'Unauthorized' }, 401, corsHeaders);

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '');

    // ------------------------------------------------------------------------
    // get_conversation (participant-verified)
    // ------------------------------------------------------------------------
    if (action === 'get_conversation') {
      const conversationId = String(body.conversationId || '');
      if (!conversationId) return jsonResponse({ error: 'conversationId required' }, 400, corsHeaders);

      const { data: myPart } = await supabase
        .from('conversation_participants')
        .select('id, public_id, distance_band')
        .eq('conversation_id', conversationId)
        .eq('public_id', actor.publicId)
        .single();

      if (!myPart) return jsonResponse({ error: 'Forbidden' }, 403, corsHeaders);

      const { data: conv } = await supabase
        .from('conversations')
        .select('id, status, matched_stage, matched_radius_label, is_ephemeral, started_at, ended_at')
        .eq('id', conversationId)
        .single();

      const { data: partnerPart } = await supabase
        .from('conversation_participants')
        .select('public_id, display_name, approx_region, country_code, distance_band, user_id')
        .eq('conversation_id', conversationId)
        .neq('public_id', actor.publicId)
        .maybeSingle();

      const { data: messages } = await supabase
        .from('messages')
        .select('id, conversation_id, sender_public_id, content, created_at, client_temp_id')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })
        .limit(200);

      return jsonResponse(
        {
          ok: true,
          conversation: conv,
          partner: partnerPart
            ? {
                publicId: partnerPart.public_id,
                displayName: partnerPart.display_name,
                approxRegion: partnerPart.approx_region,
                countryCode: partnerPart.country_code,
                distanceBand: partnerPart.distance_band,
                matchedStage: conv?.matched_stage ?? 1,
                isRegistered: Boolean(partnerPart.user_id),
              }
            : null,
          messages: messages ?? [],
        },
        200,
        corsHeaders
      );
    }

    // ------------------------------------------------------------------------
    // end_conversation (participant-verified)
    // ------------------------------------------------------------------------
    if (action === 'end_conversation') {
      const conversationId = String(body.conversationId || '');
      const reason = body.reason === 'disconnected' ? 'disconnected' : 'ended';
      if (!conversationId) return jsonResponse({ error: 'conversationId required' }, 400, corsHeaders);

      const { data: myPart } = await supabase
        .from('conversation_participants')
        .select('id')
        .eq('conversation_id', conversationId)
        .eq('public_id', actor.publicId)
        .single();

      if (!myPart) return jsonResponse({ error: 'Forbidden' }, 403, corsHeaders);

      const nowIso = new Date().toISOString();
      await supabase
        .from('conversations')
        .update({ status: reason, ended_at: nowIso })
        .eq('id', conversationId);

      await supabase
        .from('conversation_participants')
        .update({ left_at: nowIso })
        .eq('conversation_id', conversationId)
        .eq('public_id', actor.publicId);

      return jsonResponse({ ok: true, status: reason, endedAt: nowIso }, 200, corsHeaders);
    }

    // ------------------------------------------------------------------------
    // block_user / unblock_user / list_blocks
    // ------------------------------------------------------------------------
    if (action === 'block_user') {
      const blockedPublicId = String(body.blockedPublicId || '').trim().slice(0, 40);
      const displayName = String(body.displayName || 'Stranger').trim().slice(0, 40);
      const reason = body.reason ? String(body.reason).trim().slice(0, 200) : null;
      if (!blockedPublicId || blockedPublicId === actor.publicId) {
        return jsonResponse({ error: 'Invalid blocked target.' }, 400, corsHeaders);
      }

      const payload = {
        blocker_user_id: actor.userId ?? null,
        blocker_guest_id: actor.guestSessionId ?? null,
        blocked_public_id: blockedPublicId,
        blocked_display_name: displayName,
        reason,
      };

      const { error } = await supabase.from('blocked_users').insert(payload);
      if (error && error.code !== '23505') {
        return jsonResponse({ error: 'Could not block user.' }, 500, corsHeaders);
      }
      return jsonResponse({ ok: true }, 200, corsHeaders);
    }

    if (action === 'unblock_user') {
      const blockedPublicId = String(body.blockedPublicId || '').trim();
      const col = actor.userId ? 'blocker_user_id' : 'blocker_guest_id';
      const val = actor.userId || actor.guestSessionId;
      await supabase
        .from('blocked_users')
        .delete()
        .eq(col, val)
        .eq('blocked_public_id', blockedPublicId);
      return jsonResponse({ ok: true }, 200, corsHeaders);
    }

    if (action === 'list_blocks') {
      const col = actor.userId ? 'blocker_user_id' : 'blocker_guest_id';
      const val = actor.userId || actor.guestSessionId;
      const { data } = await supabase
        .from('blocked_users')
        .select('id, blocked_public_id, blocked_display_name, reason, created_at')
        .eq(col, val)
        .order('created_at', { ascending: false });
      return jsonResponse({ ok: true, blocks: data ?? [] }, 200, corsHeaders);
    }

    // ------------------------------------------------------------------------
    // submit_report (rate-limited, works for both guests and registered users)
    // ------------------------------------------------------------------------
    if (action === 'submit_report') {
      const allowed = await checkRateLimit(supabase, actor.publicId, 'report_submit', 5);
      if (!allowed) {
        return jsonResponse({ error: 'Too many reports submitted. Please wait a minute.' }, 429, corsHeaders);
      }

      const validCategories = [
        'harassment',
        'spam',
        'inappropriate_content',
        'scam_or_phishing',
        'impersonation',
        'minor_safety',
        'other',
      ];
      const category = String(body.category || '');
      const details = String(body.details || '').trim();
      const reportedPublicId = String(body.reportedPublicId || '').trim().slice(0, 40);
      const conversationId = body.conversationId ? String(body.conversationId) : null;

      if (!validCategories.includes(category) || details.length < 5 || details.length > 500 || !reportedPublicId) {
        return jsonResponse({ error: 'Invalid report payload.' }, 400, corsHeaders);
      }

      const severity =
        category === 'minor_safety' || category === 'harassment' || category === 'scam_or_phishing'
          ? 'high'
          : category === 'spam' || category === 'other'
            ? 'low'
            : 'medium';

      const { data, error } = await supabase
        .from('abuse_reports')
        .insert({
          reporter_user_id: actor.userId ?? null,
          reporter_guest_id: actor.guestSessionId ?? null,
          reporter_public_id: actor.publicId,
          reported_public_id: reportedPublicId,
          conversation_id: conversationId,
          category,
          details,
          severity,
        })
        .select('id, status, severity, created_at')
        .single();

      if (error) return jsonResponse({ error: 'Could not save report.' }, 500, corsHeaders);
      return jsonResponse({ ok: true, report: data }, 201, corsHeaders);
    }

    // ------------------------------------------------------------------------
    // convert_guest (link prior guest token's blocks to authenticated account)
    // ------------------------------------------------------------------------
    if (action === 'convert_guest') {
      if (actor.kind !== 'registered' || !actor.userId) {
        return jsonResponse({ error: 'Registered account authentication required.' }, 401, corsHeaders);
      }
      const guestToken = req.headers.get('x-guest-token');
      if (!guestToken || guestToken.length < 32) {
        return jsonResponse({ error: 'Missing guest session token.' }, 400, corsHeaders);
      }

      const encoder = new TextEncoder();
      const digest = await crypto.subtle.digest('SHA-256', encoder.encode(guestToken));
      const tokenHash = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');

      const { data: guest } = await supabase
        .from('guest_sessions')
        .select('id, converted_user_id')
        .eq('token_hash', tokenHash)
        .single();

      if (!guest || (guest.converted_user_id && guest.converted_user_id !== actor.userId)) {
        return jsonResponse({ error: 'Guest session cannot be converted.' }, 409, corsHeaders);
      }

      await supabase
        .from('guest_sessions')
        .update({ converted_user_id: actor.userId, revoked_at: new Date().toISOString() })
        .eq('id', guest.id);

      // Migrate eligible blocks from guest -> registered user
      await supabase
        .from('blocked_users')
        .update({ blocker_user_id: actor.userId, blocker_guest_id: null })
        .eq('blocker_guest_id', guest.id);

      // Migrate eligible location if user does not already have one
      const { data: existingLoc } = await supabase
        .from('user_locations')
        .select('id')
        .eq('user_id', actor.userId)
        .maybeSingle();

      if (!existingLoc) {
        await supabase
          .from('user_locations')
          .update({ user_id: actor.userId, guest_session_id: null })
          .eq('guest_session_id', guest.id);
      }

      return jsonResponse({ ok: true, converted: true }, 200, corsHeaders);
    }

    return jsonResponse({ error: 'Invalid action' }, 400, corsHeaders);
  } catch {
    return jsonResponse({ error: 'Internal server error' }, 500, corsHeaders);
  }
});
