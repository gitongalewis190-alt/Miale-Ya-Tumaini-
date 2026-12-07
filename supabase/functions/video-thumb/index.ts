// Fetches the cover picture of a YouTube or Vimeo link and stores it in OUR media bucket, so the public page never loads anything from those sites until a visitor presses play.
// Deploy: supabase functions deploy video-thumb --no-verify-jwt. Secrets: ALLOWED_ORIGINS. Only callers for whom public.is_admin() is true (testing mode, or a real admin) are served.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { json, cors } from '../_shared/util.ts';

function parse(u: string): { kind: 'yt' | 'vimeo'; id: string } | null {
  try {
    const x = new URL(u); const h = x.hostname.replace(/^www\./, '');
    if (h === 'youtu.be') return { kind: 'yt', id: x.pathname.slice(1, 12) };
    if (h === 'youtube.com' || h === 'm.youtube.com' || h === 'youtube-nocookie.com') { const v = x.searchParams.get('v') || x.pathname.split('/').pop() || ''; return /^[\w-]{11}$/.test(v) ? { kind: 'yt', id: v } : null; }
    if (h === 'vimeo.com' || h === 'player.vimeo.com') { const id = x.pathname.split('/').filter(Boolean).pop() || ''; return /^\d+$/.test(id) ? { kind: 'vimeo', id } : null; }
  } catch { /* fallthrough */ }
  return null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
  if (req.method !== 'POST') return json(req, { error: 'method' }, 405);
  const caller = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('authorization') || '' } } });
  const ok = await caller.rpc('is_admin'); if (ok.data !== true) return json(req, { error: 'not allowed' }, 401);
  let body: any; try { body = await req.json(); } catch { return json(req, { error: 'bad json' }, 400); }
  const v = parse(String(body.url || '')); if (!v) return json(req, { error: 'not a YouTube or Vimeo link' }, 400);
  let src = '';
  if (v.kind === 'yt') src = `https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`;
  else { const r = await fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent('https://vimeo.com/' + v.id)}`); if (!r.ok) return json(req, { error: 'no thumbnail' }, 404); src = (await r.json()).thumbnail_url; }
  const img = await fetch(src); if (!img.ok) return json(req, { error: 'no thumbnail' }, 404);
  const bytes = new Uint8Array(await img.arrayBuffer()); if (bytes.length > 2_000_000) return json(req, { error: 'too large' }, 413);
  const svc = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const path = `thumbs/${v.kind}-${v.id}.jpg`;
  const up = await svc.storage.from('media').upload(path, bytes, { contentType: 'image/jpeg', upsert: true });
  if (up.error) return json(req, { error: 'could not store' }, 500);
  return json(req, { path, url: svc.storage.from('media').getPublicUrl(path).data.publicUrl });
});
