import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { checkRateLimit, getServiceClient, verifyActor } from '../_shared/security.ts';

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);

  try {
    const supabase = getServiceClient();
    const actor = await verifyActor(req, supabase);
    if (!actor) return jsonResponse({ error: 'Unauthorized' }, 401, corsHeaders);

    const body = await req.json().catch(() => ({}));
    const action = body.action as 'enqueue' | 'poll' | 'cancel';

    if (action === 'cancel') {
      const col = actor.userId ? 'user_id' : 'guest_session_id';
      const val = actor.userId || actor.guestSessionId;
      await supabase
        .from('matching_queue')
        .update({ status: 'cancelled', updated_at: new Date().toISOString() })
        .eq(col, val)
        .eq('status', 'waiting');
      return jsonResponse({ ok: true, status: 'cancelled' }, 200, corsHeaders);
    }

    const stage = Math.min(9, Math.max(1, Number(body.stage || 1)));

    if (action === 'enqueue') {
      const allowed = await checkRateLimit(supabase, actor.publicId, 'match_request', 6);
      if (!allowed) return jsonResponse({ error: 'Please wait a moment before starting another search.' }, 429, corsHeaders);

      const col = actor.userId ? 'user_id' : 'guest_session_id';
      const val = actor.userId || actor.guestSessionId;

      // Cancel any stale waiting row for this actor first
      await supabase
        .from('matching_queue')
        .update({ status: 'cancelled' })
        .eq(col, val)
        .eq('status', 'waiting');

      // Read server-stored location (never trust raw coordinates sent on matchmake!)
      const { data: loc } = await supabase
        .from('user_locations')
        .select('geog, approx_city, country_code')
        .eq(col, val)
        .single();

      const language = String(body.language || 'en').slice(0, 12);
      const matchingMode = ['local', 'national', 'worldwide'].includes(body.matchingMode)
        ? body.matchingMode
        : 'local';
      const lastPartner = body.lastPartnerPublicId ? String(body.lastPartnerPublicId).slice(0, 32) : null;

      const { data: queueRow, error: insertError } = await supabase
        .from('matching_queue')
        .insert({
          user_id: actor.userId ?? null,
          guest_session_id: actor.guestSessionId ?? null,
          public_id: actor.publicId,
          display_name: actor.displayName,
          language,
          matching_mode: matchingMode,
          current_stage: stage,
          geog: loc?.geog ?? null,
          country_code: loc?.country_code ?? 'WW',
          approx_city: loc?.approx_city ?? 'Worldwide',
          last_partner_public_id: lastPartner,
          status: 'waiting',
          expires_at: new Date(Date.now() + 10 * 60_000).toISOString(),
        })
        .select('id')
        .single();

      if (insertError || !queueRow) {
        return jsonResponse({ error: 'Could not enter matching queue.' }, 500, corsHeaders);
      }

      const { data: matchResult } = await supabase.rpc('attempt_matchmake', {
        p_queue_id: queueRow.id,
        p_stage: stage,
      });

      return jsonResponse({ queueId: queueRow.id, result: matchResult }, 200, corsHeaders);
    }

    if (action === 'poll') {
      const queueId = String(body.queueId || '');
      if (!queueId) return jsonResponse({ error: 'queueId required' }, 400, corsHeaders);

      // Verify ownership before polling
      const { data: row } = await supabase
        .from('matching_queue')
        .select('id, user_id, guest_session_id')
        .eq('id', queueId)
        .single();

      if (!row || (actor.userId ? row.user_id !== actor.userId : row.guest_session_id !== actor.guestSessionId)) {
        return jsonResponse({ error: 'Forbidden' }, 403, corsHeaders);
      }

      const { data: matchResult } = await supabase.rpc('attempt_matchmake', {
        p_queue_id: queueId,
        p_stage: stage,
      });

      return jsonResponse({ queueId, result: matchResult }, 200, corsHeaders);
    }

    return jsonResponse({ error: 'Invalid action' }, 400, corsHeaders);
  } catch {
    return jsonResponse({ error: 'Internal server error' }, 500, corsHeaders);
  }
});
