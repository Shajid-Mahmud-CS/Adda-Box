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

    const allowed = await checkRateLimit(supabase, actor.publicId, 'message_send', 20);
    if (!allowed) return jsonResponse({ error: 'Sending too fast. Please slow down.' }, 429, corsHeaders);

    const body = await req.json();
    const conversationId = String(body.conversationId || '');
    const rawContent = String(body.content || '').trim();
    const clientTempId = body.clientTempId ? String(body.clientTempId).slice(0, 64) : null;

    if (!conversationId || rawContent.length < 1 || rawContent.length > 1000) {
      return jsonResponse({ error: 'Invalid message payload.' }, 400, corsHeaders);
    }

    // Verify caller is an authorized participant of an ACTIVE conversation
    const { data: participant } = await supabase
      .from('conversation_participants')
      .select('id')
      .eq('conversation_id', conversationId)
      .eq('public_id', actor.publicId)
      .single();

    if (!participant) return jsonResponse({ error: 'Forbidden' }, 403, corsHeaders);

    const { data: conv } = await supabase
      .from('conversations')
      .select('status')
      .eq('id', conversationId)
      .single();

    if (!conv || conv.status !== 'active') {
      return jsonResponse({ error: 'Conversation is no longer active.' }, 409, corsHeaders);
    }

    const { data: message, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: conversationId,
        sender_user_id: actor.userId ?? null,
        sender_guest_id: actor.guestSessionId ?? null,
        sender_public_id: actor.publicId,
        client_temp_id: clientTempId,
        content: rawContent,
      })
      .select('id, conversation_id, sender_public_id, content, created_at, client_temp_id')
      .single();

    if (error) {
      // Unique constraint hit = duplicate retry from flaky network -> idempotent ok
      if (error.code === '23505') {
        return jsonResponse({ ok: true, duplicate: true }, 200, corsHeaders);
      }
      return jsonResponse({ error: 'Could not send message.' }, 500, corsHeaders);
    }

    return jsonResponse({ ok: true, message }, 201, corsHeaders);
  } catch {
    return jsonResponse({ error: 'Internal server error' }, 500, corsHeaders);
  }
});
