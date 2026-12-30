import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { getServiceClient, verifyActor } from '../_shared/security.ts';

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);

  try {
    const supabase = getServiceClient();
    const actor = await verifyActor(req, supabase);
    if (!actor || actor.kind !== 'registered' || !actor.userId) {
      return jsonResponse({ error: 'Registered account authentication required.' }, 401, corsHeaders);
    }

    // Delete auth user (cascades to profiles, preferences, locations, blocks, queue)
    const { error } = await supabase.auth.admin.deleteUser(actor.userId);
    if (error) {
      return jsonResponse({ error: 'Account deletion failed. Please try again.' }, 500, corsHeaders);
    }

    return jsonResponse({ ok: true }, 200, corsHeaders);
  } catch {
    return jsonResponse({ error: 'Internal server error' }, 500, corsHeaders);
  }
});
