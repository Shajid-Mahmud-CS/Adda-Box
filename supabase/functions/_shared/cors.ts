const ALLOWED_ORIGIN = Deno.env.get('ALLOWED_ORIGIN') || '*';

export function getCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') || '';
  const allowed =
    ALLOWED_ORIGIN === '*'
      ? '*'
      : origin === ALLOWED_ORIGIN
        ? origin
        : ALLOWED_ORIGIN.split(',').map((s) => s.trim()).includes(origin)
          ? origin
          : ALLOWED_ORIGIN.split(',')[0].trim();

  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-guest-token',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Credentials': 'true',
    'Vary': 'Origin',
  };
}

export function jsonResponse(body: unknown, status: number, corsHeaders: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'no-store',
    },
  });
}
