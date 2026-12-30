import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.47.10';

export function getServiceClient(): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL')!;
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  return createClient(url, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export function generateOpaqueToken(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export function generatePublicGuestName(): string {
  const adjs = ['Night', 'Quiet', 'River', 'Cloud', 'Star', 'Coastal', 'Wander', 'Echo', 'Lunar', 'Calm'];
  const nouns = ['Traveler', 'Listener', 'Owl', 'Compass', 'Spark', 'Lantern', 'Drifter', 'Signal', 'Voyager', 'Wave'];
  const buf = new Uint32Array(3);
  crypto.getRandomValues(buf);
  return `${adjs[buf[0] % adjs.length]}${nouns[buf[1] % nouns.length]}_${100 + (buf[2] % 900)}`;
}

export async function hashIp(req: Request): Promise<string | null> {
  const salt = Deno.env.get('IP_HASH_SALT') || 'change-me-in-production';
  const ip = req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (!ip) return null;
  return sha256Hex(`${salt}:${ip}`);
}

export async function checkRateLimit(
  supabase: SupabaseClient,
  actorPublicId: string,
  actionType: 'guest_create' | 'location_update' | 'match_request' | 'message_send' | 'report_submit',
  maxPerMinute: number
): Promise<boolean> {
  const since = new Date(Date.now() - 60_000).toISOString();
  const { count } = await supabase
    .from('user_activity')
    .select('id', { count: 'exact', head: true })
    .eq('actor_public_id', actorPublicId)
    .eq('action_type', actionType)
    .gte('created_at', since);

  if ((count ?? 0) >= maxPerMinute) return false;

  await supabase.from('user_activity').insert({
    actor_public_id: actorPublicId,
    action_type: actionType,
  });

  return true;
}

export interface VerifiedActor {
  kind: 'registered' | 'guest';
  userId?: string;
  guestSessionId?: string;
  publicId: string;
  displayName: string;
}

/**
 * Verifies either a Supabase Auth JWT OR a hashed server-issued guest token.
 * Never trusts a client-supplied user_id!
 */
export async function verifyActor(req: Request, supabase: SupabaseClient): Promise<VerifiedActor | null> {
  const authHeader = req.headers.get('authorization');
  if (authHeader?.startsWith('Bearer ')) {
    const jwt = authHeader.slice(7);
    const { data, error } = await supabase.auth.getUser(jwt);
    if (!error && data.user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('id, public_id, display_name, is_suspended')
        .eq('id', data.user.id)
        .single();
      if (profile && !profile.is_suspended) {
        return {
          kind: 'registered',
          userId: profile.id,
          publicId: profile.public_id,
          displayName: profile.display_name,
        };
      }
      return null;
    }
  }

  const guestToken = req.headers.get('x-guest-token');
  if (guestToken && guestToken.length >= 32) {
    const tokenHash = await sha256Hex(guestToken);
    const { data: session } = await supabase
      .from('guest_sessions')
      .select('id, public_id, display_name, expires_at, revoked_at')
      .eq('token_hash', tokenHash)
      .single();

    if (session && !session.revoked_at && new Date(session.expires_at).getTime() > Date.now()) {
      await supabase
        .from('guest_sessions')
        .update({ last_seen_at: new Date().toISOString() })
        .eq('id', session.id);

      return {
        kind: 'guest',
        guestSessionId: session.id,
        publicId: session.public_id,
        displayName: session.display_name,
      };
    }
  }

  return null;
}
