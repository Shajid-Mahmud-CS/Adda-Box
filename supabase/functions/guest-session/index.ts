import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';
import { verifyTurnstileToken } from '../_shared/turnstile.ts';
import {
  generateOpaqueToken,
  generatePublicGuestName,
  getServiceClient,
  hashIp,
  sha256Hex,
} from '../_shared/security.ts';

Deno.serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);

  try {
    const body = await req.json().catch(() => ({}));
    const ip = req.headers.get('cf-connecting-ip') || undefined;

    // 1. Optional Turnstile bot protection
    const humanOk = await verifyTurnstileToken(body.turnstileToken, ip);
    if (!humanOk) {
      return jsonResponse({ error: 'Bot verification failed. Please retry.' }, 403, corsHeaders);
    }

    const supabase = getServiceClient();
    const ipHash = await hashIp(req);

    // 2. IP-based rate limit for new guest session creation (max 10/min per hashed IP)
    if (ipHash) {
      const since = new Date(Date.now() - 60_000).toISOString();
      const { count } = await supabase
        .from('user_activity')
        .select('id', { count: 'exact', head: true })
        .eq('ip_hash', ipHash)
        .eq('action_type', 'guest_create')
        .gte('created_at', since);

      if ((count ?? 0) >= 10) {
        return jsonResponse({ error: 'Too many sessions created. Please wait a moment.' }, 429, corsHeaders);
      }

      await supabase.from('user_activity').insert({
        actor_public_id: 'anonymous-ip',
        action_type: 'guest_create',
        ip_hash: ipHash,
      });
    }

    // 3. Read configured session TTL
    const { data: settingsRow } = await supabase
      .from('platform_settings')
      .select('value')
      .eq('key', 'security_limits')
      .single();

    const ttlHours = Math.min(72, Math.max(1, Number(settingsRow?.value?.guestSessionHours ?? 12)));
    const rawToken = generateOpaqueToken();
    const tokenHash = await sha256Hex(rawToken);
    const displayName = generatePublicGuestName();
    const expiresAt = new Date(Date.now() + ttlHours * 3600_000).toISOString();

    const { data: created, error } = await supabase
      .from('guest_sessions')
      .insert({
        token_hash: tokenHash,
        display_name: displayName,
        ip_hash: ipHash,
        expires_at: expiresAt,
      })
      .select('id, public_id, display_name, created_at, expires_at')
      .single();

    if (error || !created) {
      return jsonResponse({ error: 'Unable to establish guest session.' }, 500, corsHeaders);
    }

    return jsonResponse(
      {
        session: {
          id: created.id,
          publicId: created.public_id,
          displayName: created.display_name,
          createdAt: created.created_at,
          expiresAt: created.expires_at,
          token: rawToken, // Client keeps strictly in memory / sessionStorage
          isGuest: true,
        },
      },
      201,
      corsHeaders
    );
  } catch {
    return jsonResponse({ error: 'Internal server error' }, 500, corsHeaders);
  }
});
