import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getServiceClient, verifyActor } from '../_shared/security.ts';

/**
 * Protected admin-only endpoint for moderation actions that require
 * elevated privileges (e.g., suspending a user by public_id, logging audit events).
 */
Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);

  try {
    const supabase = getServiceClient();
    const actor = await verifyActor(req, supabase);
    if (!actor || actor.kind !== 'registered' || !actor.userId) {
      return jsonResponse({ error: 'Unauthorized' }, 401, corsHeaders);
    }

    // Verify moderator/admin role straight from PostgreSQL (never trust client!)
    const { data: actorProfile } = await supabase
      .from('profiles')
      .select('role, is_suspended')
      .eq('id', actor.userId)
      .single();

    if (!actorProfile || actorProfile.is_suspended || !['admin', 'moderator'].includes(actorProfile.role)) {
      return jsonResponse({ error: 'Forbidden' }, 403, corsHeaders);
    }

    const body = await req.json().catch(() => ({}));
    const action = String(body.action || '');

    if (action === 'suspend_by_public_id') {
      const targetPublicId = String(body.targetPublicId || '').trim();
      const reason = String(body.reason || 'Violated Community Guidelines').trim().slice(0, 200);
      const suspend = Boolean(body.suspend ?? true);

      if (!targetPublicId) return jsonResponse({ error: 'targetPublicId required' }, 400, corsHeaders);

      if (targetPublicId.startsWith('REG-')) {
        const { data: updated, error } = await supabase
          .from('profiles')
          .update({ is_suspended: suspend, suspended_reason: suspend ? reason : null })
          .eq('public_id', targetPublicId)
          .select('id, public_id, is_suspended')
          .single();

        if (error || !updated) return jsonResponse({ error: 'Registered account not found.' }, 404, corsHeaders);
      } else {
        // Revoke active guest sessions matching that public_id
        await supabase
          .from('guest_sessions')
          .update({ revoked_at: suspend ? new Date().toISOString() : null })
          .eq('public_id', targetPublicId);
      }

      await supabase.from('moderation_actions').insert({
        actor_user_id: actor.userId,
        action: suspend ? `Suspended ${targetPublicId}` : `Reinstated ${targetPublicId}`,
        target_type: targetPublicId.startsWith('REG-') ? 'profile' : 'guest_session',
        target_identifier: targetPublicId,
        notes: reason,
        severity: suspend ? 'critical' : 'info',
      });

      return jsonResponse({ ok: true, targetPublicId, suspended: suspend }, 200, corsHeaders);
    }

    return jsonResponse({ error: 'Invalid action' }, 400, corsHeaders);
  } catch {
    return jsonResponse({ error: 'Internal server error' }, 500, corsHeaders);
  }
});
