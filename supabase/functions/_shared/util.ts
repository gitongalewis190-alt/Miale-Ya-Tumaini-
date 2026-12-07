// Shared helpers for the Miale ya Tumaini edge functions. No secret is written here: every key comes from the function's environment (Supabase secrets).
export function cors(req: Request): Record<string, string> {
  const allow = (Deno.env.get('ALLOWED_ORIGINS') || '').split(',').map((s) => s.trim()).filter(Boolean);
  const origin = req.headers.get('origin') || '';
  const ok = allow.length === 0 ? '' : allow.includes(origin) ? origin : allow[0];
  return { 'Access-Control-Allow-Origin': ok, 'Vary': 'Origin', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-arten-key', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
}
export function json(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...cors(req), 'Content-Type': 'application/json' } });
}
export async function sha(s: string): Promise<string> {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(b)).map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 32);
}
export function clientIp(req: Request): string {
  return (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';
}
/** Calls Claude with a short system prompt. Returns null on any failure so the caller can fall back to the on-device answer. */
export async function claude(system: string, user: string, maxTokens = 400): Promise<string | null> {
  const key = Deno.env.get('ANTHROPIC_API_KEY'); if (!key) return null;
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({ model: Deno.env.get('ARTEN_MODEL') || 'claude-haiku-5-5', max_tokens: maxTokens, system, messages: [{ role: 'user', content: user }] }),
    });
    if (!r.ok) return null;
    const j = await r.json();
    return (j.content && j.content[0] && j.content[0].text) || null;
  } catch { return null; }
}
