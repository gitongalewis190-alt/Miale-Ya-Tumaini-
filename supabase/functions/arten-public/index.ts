// ARTEN public answers. Deploy: supabase functions deploy arten-public --no-verify-jwt
// Secrets needed: ANTHROPIC_API_KEY, SITE_URL (e.g. https://your-site), ALLOWED_ORIGINS, SUPABASE_SERVICE_ROLE_KEY (set by Supabase), ARTEN_MODEL (optional).
// It rewrites an answer from the organisation's own knowledge.md. It never invents, never gives advice about a person's situation, and refuses anything that sounds like a child in danger
// (the site shows the help lines for that and never sends such a question here). Limits: 300 characters, 8 questions an hour per device, 30 an hour per network address. The question is not stored.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { claude, clientIp, json, cors, sha } from '../_shared/util.ts';

const SAFE = /(abus|beat|rape|molest|defil|sexual|unsafe|in danger|hurt|suicid|want to die|self.?harm|traffick|starv|ukatili|kubaka|hatarini|kujiua|unyanyasaji)/i;
let kb = ''; let kbAt = 0;
async function knowledge(): Promise<string> {
  if (kb && Date.now() - kbAt < 600000) return kb;
  const base = Deno.env.get('SITE_URL'); if (!base) return kb;
  try { const r = await fetch(base.replace(/\/$/, '') + '/knowledge.md'); if (r.ok) { kb = await r.text(); kbAt = Date.now(); } } catch { /* keep the old copy */ }
  return kb;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
  if (req.method !== 'POST') return json(req, { error: 'method' }, 405);
  let body: any; try { body = await req.json(); } catch { return json(req, { error: 'bad json' }, 400); }
  const q = String(body.q || '').trim().slice(0, 300); const lang = body.lang === 'sw' ? 'sw' : 'en';
  if (!q) return json(req, { error: 'empty' }, 400);
  if (SAFE.test(q)) return json(req, { answer: null, safe: true });          // the site shows the help lines itself

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const dev = await sha(String(body.device || 'none')), ip = await sha(clientIp(req));
  const since = new Date(Date.now() - 3600000).toISOString();
  const [a, b] = await Promise.all([
    db.from('arten_hits').select('id', { count: 'exact', head: true }).eq('kind', 'public').eq('device_hash', dev).gte('created_at', since),
    db.from('arten_hits').select('id', { count: 'exact', head: true }).eq('kind', 'public').eq('ip_hash', ip).gte('created_at', since),
  ]);
  if ((a.count || 0) >= 8 || (b.count || 0) >= 30) return json(req, { error: 'rate' }, 429);
  await db.from('arten_hits').insert({ kind: 'public', device_hash: dev, ip_hash: ip });

  const k = await knowledge();
  if (!k) return json(req, { answer: null });
  const system = 'You are ARTEN, the answer-only assistant on the website of Miale ya Tumaini, a children and family charity in Kware, Ongata Rongai, Kenya. ' +
    'Answer ONLY from the KNOWLEDGE text below. If it does not contain the answer, say you do not know and suggest calling the team. ' +
    'Never invent facts, figures, names, dates or promises. Never give advice about a person\'s situation, health, legal matters or safety. ' +
    'If the question mentions a child being hurt or in danger, reply only: "Please call Childline Kenya on 116 now." Never ask for personal details. ' +
    'Reply in ' + (lang === 'sw' ? 'Kiswahili' : 'English') + ', in at most three short sentences, plain words.\n\nKNOWLEDGE:\n' + k;
  const out = await claude(system, q, 300);
  return json(req, { answer: out ? out.trim().slice(0, 900) : null });
});
