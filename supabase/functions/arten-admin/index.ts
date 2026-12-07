// ARTEN admin helper (Ask mode only; the slash commands run in the browser). Deploy: supabase functions deploy arten-admin --no-verify-jwt
// PROTECTION WHILE SIGN-IN IS OFF: the site is in testing mode, so anyone could call this. It therefore requires a staff passphrase in the x-arten-key header,
// compared with the secret ARTEN_ADMIN_KEY (set with `supabase secrets set ARTEN_ADMIN_KEY=...`). The passphrase is typed into ARTEN with /key and kept only in that browser tab.
// WHEN SIGN-IN IS ON: a real admin JWT is accepted instead (public.is_real_admin()), and the passphrase is no longer needed.
// Secrets: ANTHROPIC_API_KEY, ARTEN_ADMIN_KEY, ALLOWED_ORIGINS. 20 questions an hour per caller.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { claude, clientIp, json, cors, sha } from '../_shared/util.ts';

const PAGES = 'Overview, This week (Monday briefing), Inbox, Approvals (comments, gifts), Website (Content, Programmes, Impact, Stories, Site notice, FAQ, Help lines), Media (Images, Home photo & slider, Audio, Video, Short clips), Records & reports (Records, Monthly report, Content calendar, Consent register, Data requests, Accessibility check), Settings (Identity: Colours, Type, Shapes; Experience: Motion, Sounds, Language; Business: Give, Contact; Admin: Guided setup, Safety & controls, Trash, Message delivery, Appearance, Data, Storage, Team, Activity, Launch checklist).';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
  if (req.method !== 'POST') return json(req, { error: 'method' }, 405);
  const key = Deno.env.get('ARTEN_ADMIN_KEY') || '';
  const given = req.headers.get('x-arten-key') || '';
  let allowed = key.length >= 12 && given === key;
  if (!allowed && req.headers.get('authorization')) {
    const c = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('authorization')! } } });
    const r = await c.rpc('is_real_admin'); allowed = r.data === true;
  }
  if (!allowed) return json(req, { error: 'not allowed' }, 401);
  let body: any; try { body = await req.json(); } catch { return json(req, { error: 'bad json' }, 400); }
  const q = String(body.q || '').trim().slice(0, 400); if (!q) return json(req, { error: 'empty' }, 400);
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const who = await sha(given + clientIp(req));
  const c = await db.from('arten_hits').select('id', { count: 'exact', head: true }).eq('kind', 'admin').eq('device_hash', who).gte('created_at', new Date(Date.now() - 3600000).toISOString());
  if ((c.count || 0) >= 20) return json(req, { error: 'rate' }, 429);
  await db.from('arten_hits').insert({ kind: 'admin', device_hash: who });
  const system = 'You help staff of a small children\'s charity use their website admin. Answer in at most four short sentences, in plain words, in ' + (body.lang === 'sw' ? 'Kiswahili' : 'English') + '. ' +
    'You only explain where things are and how to do routine tasks. You cannot change anything. Never ask for or repeat passwords, keys or personal data about children. The admin pages are: ' + PAGES;
  const out = await claude(system, q, 350);
  return json(req, { answer: out ? out.trim() : null });
});
