/**
 * Server-side Cloudflare Turnstile verification.
 * Reads TURNSTILE_SECRET_KEY strictly from Supabase Edge Function secrets.
 */
export async function verifyTurnstileToken(token: string | undefined, remoteIp?: string): Promise<boolean> {
  const secret = Deno.env.get('TURNSTILE_SECRET_KEY');
  if (!secret) {
    // Allow local dev when secret isn't set; configure TURNSTILE_SECRET_KEY in production!
    return true;
  }
  if (!token || token.length < 10) return false;

  const formData = new FormData();
  formData.append('secret', secret);
  formData.append('response', token);
  if (remoteIp) formData.append('remoteip', remoteIp);

  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: formData,
  });

  if (!res.ok) return false;
  const data = (await res.json()) as { success?: boolean };
  return Boolean(data.success);
}
