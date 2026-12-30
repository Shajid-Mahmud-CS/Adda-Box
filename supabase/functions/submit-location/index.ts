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

    const allowed = await checkRateLimit(supabase, actor.publicId, 'location_update', 10);
    if (!allowed) return jsonResponse({ error: 'Rate limit exceeded' }, 429, corsHeaders);

    const body = await req.json();
    const lat = Number(body.lat);
    const lng = Number(body.lng);
    const source = ['browser_gps', 'manual_region', 'worldwide_only'].includes(body.source)
      ? body.source
      : 'manual_region';
    const city = String(body.city || 'Approximate Area').slice(0, 64);
    const country = String(body.country || 'Global').slice(0, 64);
    const countryCode = String(body.countryCode || 'WW').toUpperCase().slice(0, 2);
    const shareOnGlobe = Boolean(body.shareOnGlobe ?? true);

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return jsonResponse({ error: 'Invalid coordinates' }, 400, corsHeaders);
    }

    // Coarsen coordinates to ~10km granularity before persisting
    const coarseLat = Math.round(lat * 10) / 10;
    const coarseLng = Math.round(lng * 10) / 10;
    const wktPoint = `POINT(${coarseLng} ${coarseLat})`;

    const payload = {
      user_id: actor.userId ?? null,
      guest_session_id: actor.guestSessionId ?? null,
      geog: wktPoint,
      approx_city: city,
      country_name: country,
      country_code: countryCode,
      source,
      precision_km: source === 'worldwide_only' ? 0 : 10,
      share_on_globe: shareOnGlobe && source !== 'worldwide_only',
      updated_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 12 * 3600_000).toISOString(),
    };

    const conflictCol = actor.userId ? 'user_id' : 'guest_session_id';
    const { error } = await supabase.from('user_locations').upsert(payload, { onConflict: conflictCol });

    if (error) {
      return jsonResponse({ error: 'Could not save approximate location.' }, 500, corsHeaders);
    }

    return jsonResponse(
      {
        ok: true,
        location: {
          city,
          country,
          countryCode,
          lat: coarseLat,
          lng: coarseLng,
          source,
          precisionKm: payload.precision_km,
        },
      },
      200,
      corsHeaders
    );
  } catch {
    return jsonResponse({ error: 'Internal server error' }, 500, corsHeaders);
  }
});
