/* Miale ya Tumaini · modules/arten-public.js
   The public ARTEN: an ANSWER-ONLY assistant. It never takes an action, never collects personal data, never gives advice about a person's situation.
   Where answers come from, in this order:
     1. a child-safety check. Anything that sounds like a child being hurt gets the help lines and the team's phones, nothing else, and is never sent anywhere.
     2. knowledge.md (the organisation's words, English and Kiswahili) plus the site's own live content (programmes, contact, help lines, FAQ).
     3. optionally a server function (supabase/functions/arten-public) that rephrases from the same text. It is OFF until the owner switches it on in Settings > ARTEN
        and deploys the function. If it is off or fails, the local answer is used. Nothing is sent from a visitor's device unless it is on.
   The question text is never stored by the site and is not counted: only that a question was asked (event kind "arten").
   Limits on the device: 2 seconds between questions, 12 an hour, 300 characters. The server function repeats those limits per device and per IP. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var esc = MT.esc, LS = MT.LS;

  MT.strings({
    arten_name: 'ARTEN', arten_ask: 'Ask ARTEN', arten_close: 'Close ARTEN', arten_ph: 'Ask about Miale ya Tumaini', arten_send: 'Send', arten_think: 'Looking…',
    arten_h: 'Hello. I am ARTEN.', arten_d: 'I can answer questions about Miale ya Tumaini: what we do, where we are, how to give and how to reach us.',
    arten_note: 'I am a computer program, not a person. I only answer from what the organisation has written, and I cannot take any action. Please do not type names, phone numbers or addresses here.',
    arten_unknown: 'I do not have an answer to that. Our team can help: call 0790 943 693 or write to mialeyatumaini@gmail.com.',
    arten_wait: 'Please wait a moment before the next question.', arten_limit: 'That is enough questions for this hour. Please try again later, or call our team.',
    arten_safe_t: 'If a child is in danger, please call now.', arten_safe_d: 'You do not have to be sure. These people can act today. I am only a program, so I cannot help with this myself.',
    arten_sub: 'Answers about Miale ya Tumaini', arten_src: 'From the organisation’s own words', arten_ai: 'Written by a computer from the organisation’s own words. Please check with the team.',
    arten_priv: 'ARTEN: questions you type here are not saved by this site and are not counted. If the organisation has switched on the writing service, your question is sent to it, with no name, to compose the answer, and is not kept. Please do not type personal details.',
    arten_call: 'Call', arten_try: 'You could ask'
  }, {
    arten_name: 'ARTEN', arten_ask: 'Uliza ARTEN', arten_close: 'Funga ARTEN', arten_ph: 'Uliza kuhusu Miale ya Tumaini', arten_send: 'Tuma', arten_think: 'Natafuta…',
    arten_h: 'Habari. Mimi ni ARTEN.', arten_d: 'Ninaweza kujibu maswali kuhusu Miale ya Tumaini: tunachofanya, tulipo, jinsi ya kutoa na jinsi ya kutufikia.',
    arten_note: 'Mimi ni programu ya kompyuta, si mtu. Ninajibu tu kutokana na yaliyoandikwa na shirika, na siwezi kuchukua hatua yoyote. Tafadhali usiandike majina, nambari za simu wala anwani hapa.',
    arten_unknown: 'Sina jibu la hilo. Timu yetu inaweza kusaidia: piga 0790 943 693 au andika mialeyatumaini@gmail.com.',
    arten_wait: 'Tafadhali subiri kidogo kabla ya swali linalofuata.', arten_limit: 'Maswali yametosha kwa saa hii. Tafadhali jaribu tena baadaye, au piga simu kwa timu yetu.',
    arten_safe_t: 'Mtoto akiwa hatarini, tafadhali piga simu sasa.', arten_safe_d: 'Hauhitaji kuwa na uhakika. Watu hawa wanaweza kuchukua hatua leo. Mimi ni programu tu, kwa hiyo siwezi kusaidia na hili mwenyewe.',
    arten_sub: 'Majibu kuhusu Miale ya Tumaini', arten_src: 'Kutoka maneno ya shirika lenyewe', arten_ai: 'Imeandikwa na kompyuta kutokana na maneno ya shirika. Tafadhali thibitisha na timu.',
    arten_priv: 'ARTEN: maswali unayoandika hapa hayahifadhiwi na tovuti hii wala hayahesabiwi. Shirika likiwasha huduma ya uandishi, swali lako hutumwa humo, bila jina, ili kutunga jibu, na halihifadhiwi. Tafadhali usiandike taarifa binafsi.',
    arten_call: 'Piga', arten_try: 'Unaweza kuuliza'
  });
  MT.keyLabel('arten', 'ARTEN');

  /* ---------- text helpers ---------- */
  var STOP = /^(the|a|an|is|are|do|does|did|you|your|we|i|me|my|to|of|in|on|at|for|and|or|how|what|when|who|can|it|this|that|with|about|please|na|ya|wa|la|za|ni|kwa|je|hii|hiyo|yako|yenu)$/;
  function words(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9À-ɏ\s]/g, ' ').split(/\s+/).filter(function (w) { return w.length > 1 && !STOP.test(w); }); }

  /* ---------- 1. child safety. Wide on purpose: a false alarm shows help lines, a miss could cost a child. ---------- */
  var SAFE = /(abus|beat(s|en|ing)?\b|beats? (me|him|her|them|my)|abus(e|ed|es|ing|ive)\b|bully|bullied|molest|assault|slap(s|ped)? (me|him|her|them)|punch(es|ed)? (me|him|her|them)|touches? (me|him|her|them)|afraid (to go home|of (him|her|them|my))|scared (to go home|of (him|her|them|my))|no food at home|sleeping (outside|on the street)|hits? (me|him|her|them|my|a child)|hitting|rape|raped|molest|defil|sexual|touch(ed|es|ing)? (me|her|him|them|my)|unsafe|in danger|being hurt|hurts? (me|him|her|them|a child)|hurting|kill(ed|ing)? (my|him|her|them)self|suicid|want(s)? to die|self.?harm|traffick|starv|locked (me|him|her|them|in)|runaway|ran away|forced|kidnap|ukatili|nabaka|ananipiga|anampiga|wanampiga|anapigwa|ananigusa|anamgusa|kubaka|abakwa|amebakwa|nimebakwa|hatarini|si salama|kujiua|nataka kufa|kujidhuru|unyanyasaji|anaumizwa|ananiumiza|amefungiwa|ametekwa)/i;
  function digits(v) { return String(v || '').replace(/[^\d]/g, ''); }
  function safeHtml() {
    var lines = (MT.get('helplines') || []).filter(function (l) { return l && l.v; }), C = MT.get('contact') || {};
    return '<div class="safe"><h3 style="margin:0 0 4px;font:800 1.05rem var(--font-d)">' + esc(MT.sec('arten_safe_t')) + '</h3><p>' + esc(MT.sec('arten_safe_d')) + '</p>' +
      lines.map(function (l) { var first = String(l.v).split(/\s+(?:or|au)\s+/i)[0]; return '<a class="tel" href="tel:' + esc(digits(first)) + '" data-track="call" data-d="arten help ' + esc(l.v) + '"><span>' + esc(l.n) + '</span><b>' + esc(l.v) + '</b></a>'; }).join('') +
      (C.phones || []).map(function (p) { return '<a class="tel" href="tel:+254' + esc(digits(p).replace(/^0/, '')) + '" data-track="call" data-d="arten ' + esc(p) + '"><span>' + esc(MT.get('brand').name) + '</span><b>' + esc(p) + '</b></a>'; }).join('') + '</div>';
  }

  /* ---------- 2. knowledge ---------- */
  var KB = null, loading = null;
  function parseKb(txt) {
    var out = [], cur = null;
    String(txt).split(/\r?\n/).forEach(function (ln) {
      var m = /^##\s+([\w-]+)\s*\|\s*(.*)$/.exec(ln);
      if (m) { cur = { id: m[1], kw: words(m[2].replace(/,/g, ' ')), en: '', sw: '' }; out.push(cur); return; }
      if (!cur) return;
      var l = /^(en|sw):\s*(.*)$/.exec(ln); if (l) cur[l[1]] = l[2].trim();
    });
    return out.filter(function (e) { return e.en || e.sw; });
  }
  function load() {
    if (KB) return Promise.resolve(KB);
    if (loading) return loading;
    loading = fetch('knowledge.md', { cache: 'no-cache' }).then(function (r) { return r.ok ? r.text() : ''; }).catch(function () { return ''; }).then(function (t) { KB = parseKb(t); return KB; });
    return loading;
  }
  /* live content the staff edit: FAQ entries become answers too, so editing the FAQ changes what ARTEN says */
  function liveEntries() {
    var out = [], L = MT.lang();
    (MT.get('faq') || []).forEach(function (f, i) { if (f && f.q && f.a && MT.live(f)) out.push({ id: 'faq' + i, kw: words(f.q), en: f.a, sw: f.a, text: f.q + ' ' + f.a, live: true }); });
    return out;
  }
  function score(e, q) {
    var s = 0, qs = q;
    qs.forEach(function (w) {
      if (e.kw.indexOf(w) >= 0) s += 3;
      else if (e.kw.some(function (k) { return k.length > 3 && w.length > 3 && (k.indexOf(w) === 0 || w.indexOf(k) === 0 || (k.length >= 5 && w.length >= 5 && k.slice(0, 4) === w.slice(0, 4))); })) s += 2;
      var body = (e.text || (e.en + ' ' + e.sw)).toLowerCase();
      if (body.indexOf(w) >= 0) s += 1;
    });
    return s;
  }
  /* the suggested questions go straight to their answer, so they never depend on word matching */
  var CHIP = { 'what do you do?': 'programmes', 'where are you?': 'where', 'how can i give?': 'give', 'how do i contact you?': 'contact',
    'mnafanya nini?': 'programmes', 'mko wapi?': 'where', 'ninawezaje kutoa?': 'give', 'nawezaje kuwasiliana nanyi?': 'contact' };
  function pick(q) {
    var cid = CHIP[String(q).trim().toLowerCase()];
    if (cid) { var c = (KB || []).filter(function (e) { return e.id === cid; })[0]; if (c) return c; }
    var ws = words(q); if (!ws.length) return null;
    var best = null, bs = 0;
    (KB || []).concat(liveEntries()).forEach(function (e) { var s = score(e, ws); if (s > bs) { bs = s; best = e; } });
    return bs >= 3 ? best : null;
  }
  function para(t) { return '<p>' + esc(t).replace(/\(CHECK:[^)]*\)/g, '').replace(/\s+$/, '') + '</p>'; }
  function answerHtml(e) {
    var t = (MT.lang() === 'sw' ? (e.sw || e.en) : (e.en || e.sw));
    return para(t) + '<span class="ar-src">' + esc(MT.sec('arten_src')) + '</span>';
  }

  /* ---------- 3. limits ---------- */
  function limited() {
    var now = Date.now(), log = MT.jget('mt-arten-q', []).filter(function (t) { return now - t < 3600000; });
    if (log.length && now - log[log.length - 1] < 2000) return 'wait';
    if (log.length >= 12) return 'limit';
    log.push(now); LS.set('mt-arten-q', JSON.stringify(log)); return '';
  }

  /* ---------- 4. optional server writing service ---------- */
  function viaServer(q, hit) {
    if (!MT.flagOn('artenLlm') || !window.MTDB || !MTDB.fn || !hit) return Promise.resolve(null);
    return Promise.race([MTDB.fn('arten-public', { q: q.slice(0, 300), lang: MT.lang(), id: hit.id, device: MT.deviceId ? MT.deviceId() : '' }), new Promise(function (r) { setTimeout(function () { r(null); }, 9000); })])
      .then(function (r) { return r && r.answer ? String(r.answer).slice(0, 900) : null; }).catch(function () { return null; });
  }

  MT.arten = {
    kind: 'public',
    /* returns a promise of html */
    ask: function (raw) {
      var q = String(raw || '').trim().slice(0, 300);
      if (!q) return Promise.resolve('');
      if (SAFE.test(q)) return Promise.resolve('<div class="ar-safe">' + safeHtml() + '</div>');
      var lim = limited();
      if (lim) return Promise.resolve(para(MT.sec(lim === 'wait' ? 'arten_wait' : 'arten_limit')));
      if (MT.track) MT.track('arten', 'ask');
      return load().then(function () {
        var hit = pick(q);
        if (!hit) return para(MT.sec('arten_unknown'));
        return viaServer(q, hit).then(function (ai) {
          if (ai) return para(ai) + '<span class="ar-src">' + esc(MT.sec('arten_ai')) + '</span>';
          return answerHtml(hit);
        });
      });
    },
    safe: function (q) { return SAFE.test(String(q || '')); },
    chips: function () {
      var L = MT.lang();
      return L === 'sw' ? ['Mnafanya nini?', 'Mko wapi?', 'Ninawezaje kutoa?', 'Nawezaje kuwasiliana nanyi?'] : ['What do you do?', 'Where are you?', 'How can I give?', 'How do I contact you?'];
    },
    body: function () {
      return '<div class="ar-hello"><h2>' + esc(MT.sec('arten_h')) + '</h2><p>' + esc(MT.sec('arten_d')) + '</p></div><div class="ar-note">' + esc(MT.sec('arten_note')) + '</div>' +
        '<p class="muted" style="margin:14px 0 4px;font-size:.85rem">' + esc(MT.sec('arten_try')) + '</p><div class="ar-chips">' + MT.arten.chips().map(function (c) { return '<button type="button" class="ar-chip" data-ask="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>';
    },
    privacyLine: function () { return MT.flag('arten') ? MT.sec('arten_priv') : ''; },
    load: load
  };
  load();
})();
