// STAFF-ONLY message delivery: the Monday briefing, gift nudges and the monthly report, by email (Brevo) and WhatsApp/SMS (Twilio). NOT CONNECTED: nothing here runs until the organisation
// supplies the accounts and approves the wording. Recipients come from public.staff_contacts (private, real admins only), never from the site.
// Deploy: supabase functions deploy notify --no-verify-jwt, then schedule it (pg_cron or the Supabase scheduler) with a POST body {"what":"briefing"}.
// Secrets: BREVO_API_KEY, BREVO_SENDER_EMAIL, BREVO_SENDER_NAME, TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_FROM, TWILIO_SMS_FROM, NOTIFY_SECRET (a long random string the scheduler sends in x-notify-secret).
// It sends to staff only. It never sends to visitors or donors.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { json, cors } from '../_shared/util.ts';

const WORDING = Deno.env.get('NOTIFY_PLACEHOLDER_WORDING') || 'PLACEHOLDER: the organisation approves the real wording before this is connected.';

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
  const secret = Deno.env.get('NOTIFY_SECRET') || '';
  if (secret.length < 24 || req.headers.get('x-notify-secret') !== secret) return json(req, { error: 'not allowed' }, 401);
  let body: any = {}; try { body = await req.json(); } catch { /* default */ }
  const what = ['briefing', 'gift', 'report'].includes(body.what) ? body.what : 'briefing';
  const text = String(body.text || WORDING).slice(0, 1500);
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: rows } = await db.from('staff_contacts').select('kind,value,label,wants').eq('active', true).contains('wants', [what]);
  const sent: string[] = [], failed: string[] = [];
  for (const r of rows || []) {
    try {
      if (r.kind === 'email') {
        const res = await fetch('https://api.brevo.com/v3/smtp/email', { method: 'POST', headers: { 'api-key': Deno.env.get('BREVO_API_KEY') || '', 'content-type': 'application/json' },
          body: JSON.stringify({ sender: { email: Deno.env.get('BREVO_SENDER_EMAIL'), name: Deno.env.get('BREVO_SENDER_NAME') || 'Miale ya Tumaini' }, to: [{ email: r.value }], subject: 'Miale ya Tumaini: ' + what, textContent: text }) });
        (res.ok ? sent : failed).push('email');
      } else {
        const from = r.kind === 'whatsapp' ? 'whatsapp:' + Deno.env.get('TWILIO_WHATSAPP_FROM') : Deno.env.get('TWILIO_SMS_FROM');
        const to = r.kind === 'whatsapp' ? 'whatsapp:' + r.value : r.value;
        const sid = Deno.env.get('TWILIO_ACCOUNT_SID'), tok = Deno.env.get('TWILIO_AUTH_TOKEN');
        const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, { method: 'POST', headers: { Authorization: 'Basic ' + btoa(`${sid}:${tok}`), 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ From: from!, To: to, Body: text }) });
        (res.ok ? sent : failed).push(r.kind);
      }
    } catch { failed.push(r.kind); }
  }
  return json(req, { what, sent: sent.length, failed: failed.length });
});
