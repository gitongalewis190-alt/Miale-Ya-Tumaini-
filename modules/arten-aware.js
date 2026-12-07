/* Miale ya Tumaini · modules/arten-aware.js
   Makes the PUBLIC ARTEN aware of where the visitor is and more helpful, without ever inventing a fact.
   - Page awareness: it knows the section in view (or the open programme / post) and offers prompts for it; the hello line says where you are.
   - More to ask: greetings, thanks, "who are you", "what can you do", "what is this section", "what is new", each programme by name,
     the latest posts, the current notice, and everything the staff "feed" it under Admin > ARTEN > Feed ARTEN.
   - Warm, specific answers instead of a flat "I cannot do that": when asked to do something it cannot, it says what the team can do,
     where on this page to go, and how to reach them.
   - Unchanged on purpose: the child-safety check still runs first and returns the help lines only; the limits (300 characters, 2 s, 12 an hour)
     still apply; answers come only from the organisation's own words (knowledge.md, live content, the feed). No names, no data collected. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT || !MT.arten) return;
  var esc = MT.esc, LS = MT.LS, base = MT.arten, origAsk = base.ask;

  MT.strings({
    arten_d: 'I read what the organisation has written, so my answers stay true. Ask me about our work, how to give, where we are, or what you are looking at.',
    arten_note: 'I am a computer program, not a person. I do not guess: if I do not know, I will tell you who does. Please do not type names, phone numbers or addresses here.',
    arten_unknown: 'I do not have that written down, and I will not guess. Our team will know: call {tel} or write to {mail}.',
    arten_here: 'You are looking at', arten_go: 'Go to', arten_call2: 'Call the team', arten_more: 'You could also ask',
    ar_sec_home: 'the start of the page', ar_sec_prog: 'our programmes', ar_sec_impact: 'our impact', ar_sec_give: 'how to give', ar_sec_gallery: 'the photos', ar_sec_videos: 'the videos', ar_sec_voices: 'voices', ar_sec_blog: 'the news', ar_sec_faq: 'the questions', ar_sec_how: 'how we work', ar_sec_visit: 'how to visit us', ar_sec_post: 'a news post', ar_sec_programme: 'a programme'
  }, {
    arten_d: 'Ninasoma yaliyoandikwa na shirika, kwa hiyo majibu yangu ni ya kweli. Niulize kuhusu kazi yetu, jinsi ya kutoa, tulipo, au unachokitazama.',
    arten_note: 'Mimi ni programu ya kompyuta, si mtu. Sibashiri: nisipojua, nitakuambia nani anajua. Tafadhali usiandike majina, nambari za simu wala anwani hapa.',
    arten_unknown: 'Hilo halijaandikwa kwangu, na sitabashiri. Timu yetu itajua: piga {tel} au andika {mail}.',
    arten_here: 'Unatazama', arten_go: 'Nenda', arten_call2: 'Piga timu', arten_more: 'Unaweza pia kuuliza',
    ar_sec_home: 'mwanzo wa ukurasa', ar_sec_prog: 'programu zetu', ar_sec_impact: 'matokeo yetu', ar_sec_give: 'jinsi ya kutoa', ar_sec_gallery: 'picha', ar_sec_videos: 'video', ar_sec_voices: 'sauti', ar_sec_blog: 'habari', ar_sec_faq: 'maswali', ar_sec_how: 'jinsi tunavyofanya kazi', ar_sec_visit: 'jinsi ya kututembelea', ar_sec_post: 'chapisho la habari', ar_sec_programme: 'programu'
  });

  MT.defaults('artenFeed', [], []); MT.keyLabel('artenFeed', 'ARTEN answers');
  MT.defaults('artenCfg', { hello: '' }, { hello: '' }); MT.keyLabel('artenCfg', 'ARTEN greeting');

  function C() { return MT.get('contact') || {}; }
  function tel() { return (C().phones || [])[0] || '0723 315 423'; }
  function mail() { return C().email || 'mialeyatumaini@gmail.com'; }
  function sw() { return MT.lang() === 'sw'; }
  var Q = function (en, swa) { return sw() ? swa : en; };

  /* ---------- where is the visitor? ---------- */
  var SECS = [['programmes', 'prog'], ['impact', 'impact'], ['give', 'give'], ['gallery', 'gallery'], ['films', 'videos'], ['shorts', 'videos'], ['videos', 'videos'], ['voices', 'voices'], ['blog', 'blog'], ['faq', 'faq'], ['how', 'how'], ['visit', 'visit']];
  function where() {
    var d = document.getElementById('postDlg'); if (d && d.open) return 'post';
    var g = document.getElementById('dlg'); if (g && g.open) return 'programme';
    var best = 'home';
    SECS.forEach(function (s) { var el = document.getElementById(s[0]); if (!el) return; var r = el.getBoundingClientRect(); if (r.top < innerHeight * .55 && r.bottom > innerHeight * .25) best = s[1]; });
    return best;
  }
  function nameOf(w) { return MT.sec('ar_sec_' + w); }
  function activeProgramme() { var t = document.querySelector('#dlg h2, #dlg h3'); return t ? t.textContent.trim() : ''; }
  function activePost() { var t = document.querySelector('#postDlg h2'); return t ? t.textContent.trim() : ''; }

  /* prompts per place. Each one is answered from content that exists; none depends on a guess. */
  var CHIPS = {
    home: [['What do you do?', 'Mnafanya nini?'], ['How can I give?', 'Ninawezaje kutoa?'], ['Where are you?', 'Mko wapi?'], ['What can you do?', 'Unaweza kufanya nini?']],
    prog: [['What do you do?', 'Mnafanya nini?'], ['How can I volunteer?', 'Naweza kujitolea vipi?'], ['I need help for my family', 'Naomba msaada kwa familia yangu'], ['What is this section?', 'Sehemu hii ni nini?']],
    programme: [['Tell me about this programme', 'Niambie kuhusu programu hii'], ['How can I give?', 'Ninawezaje kutoa?'], ['How can I volunteer?', 'Naweza kujitolea vipi?']],
    impact: [['What are your numbers?', 'Takwimu zenu ni zipi?'], ['Can I trust your figures?', 'Naweza kuamini takwimu zenu?'], ['How can I give?', 'Ninawezaje kutoa?']],
    give: [['How can I give?', 'Ninawezaje kutoa?'], ['Is my information safe?', 'Taarifa zangu ziko salama?'], ['How will I know my gift arrived?', 'Nitajuaje mchango wangu umefika?'], ['Can I give another way?', 'Naweza kuchangia kwa njia nyingine?']],
    gallery: [['Are children in photos safe?', 'Watoto kwenye picha wako salama?'], ['How is my data kept?', 'Data yangu inatunzwaje?'], ['What is this section?', 'Sehemu hii ni nini?']],
    videos: [['Are children in videos safe?', 'Watoto kwenye video wako salama?'], ['What is this section?', 'Sehemu hii ni nini?'], ['What is new?', 'Kuna nini kipya?']],
    voices: [['What is this section?', 'Sehemu hii ni nini?'], ['How is my data kept?', 'Data yangu inatunzwaje?']],
    blog: [['What is new?', 'Kuna nini kipya?'], ['What is this section?', 'Sehemu hii ni nini?'], ['How do I contact you?', 'Nawezaje kuwasiliana nanyi?']],
    faq: [], how: [['Can I trust your figures?', 'Naweza kuamini takwimu zenu?'], ['How is my data kept?', 'Data yangu inatunzwaje?'], ['What is this section?', 'Sehemu hii ni nini?']],
    visit: [['Where are you?', 'Mko wapi?'], ['How do I contact you?', 'Nawezaje kuwasiliana nanyi?'], ['How can I volunteer?', 'Naweza kujitolea vipi?']],
    post: [['Tell me about this post', 'Niambie kuhusu chapisho hili'], ['What is new?', 'Kuna nini kipya?'], ['How can I give?', 'Ninawezaje kutoa?']]
  };
  function chipsFor(w) {
    var l = (CHIPS[w] || []).map(function (c) { return sw() ? c[1] : c[0]; });
    if (w === 'faq') l = (MT.get('faq') || []).filter(function (f) { return f && f.q && MT.live(f); }).slice(0, 4).map(function (f) { return f.q; });
    var feed = (MT.get('artenFeed') || []).filter(function (f) { return f && f.on !== false && f.chip && f.q && MT.live(f); }).slice(0, 2).map(function (f) { return f.q; });
    return l.concat(feed).filter(function (x, i, a) { return a.indexOf(x) === i; }).slice(0, 6);
  }
  MT.arten.chips = function () { return chipsFor(where()); };
  MT.arten.body = function () {
    var w = where(), pr = w === 'programme' ? activeProgramme() : w === 'post' ? activePost() : '', cfg = MT.get('artenCfg') || {};
    var hello = cfg.hello && String(cfg.hello).trim() ? esc(cfg.hello) : esc(MT.sec('arten_d'));
    return '<div class="ar-hello"><h2>' + esc(MT.sec('arten_h')) + '</h2><p>' + hello + '</p></div>' +
      '<div class="ar-where"><span>' + esc(MT.sec('arten_here')) + '</span> <b>' + esc(pr || nameOf(w)) + '</b></div>' +
      '<p class="muted" style="margin:14px 0 4px;font-size:.85rem">' + esc(MT.sec('arten_try')) + '</p><div class="ar-chips">' + chipsFor(w).map(function (c) { return '<button type="button" class="ar-chip" data-ask="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>' +
      '<div class="ar-note">' + esc(MT.sec('arten_note')) + '</div>';
  };

  /* ---------- small helpers ---------- */
  function norm(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9À-ɏ\s]/g, ' ').replace(/\s+/g, ' ').trim(); }
  var STOP = /^(the|a|an|is|are|do|does|you|your|we|i|me|my|to|of|in|on|at|for|and|or|how|what|when|who|can|it|this|that|with|about|please|tell|show|na|ya|wa|la|za|ni|kwa|je|hii|hiyo|niambie)$/;
  function toks(s) { return norm(s).split(' ').filter(function (w) { return w.length > 2 && !STOP.test(w); }); }
  function para(t) { return '<p>' + esc(t) + '</p>'; }
  function go(id, label) { return '<a class="ar-link" data-ar-go href="#' + esc(id) + '">' + esc(MT.sec('arten_go')) + ' ' + esc(label) + '</a>'; }
  function callLink() { return '<a class="ar-link" href="tel:+254' + esc(tel().replace(/\D/g, '').replace(/^0/, '')) + '">' + esc(MT.sec('arten_call2')) + ' · ' + esc(tel()) + '</a>'; }
  function follow(ids) { var l = ids.map(function (w) { return chipsFor(w)[0]; }).filter(Boolean); return l.length ? '<p class="ar-more">' + esc(MT.sec('arten_more')) + '</p><div class="ar-chips">' + l.map(function (c) { return '<button type="button" class="ar-chip" data-ask="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>' : ''; }
  function limited() {
    var now = Date.now(), log = MT.jget('mt-arten-q', []).filter(function (t) { return now - t < 3600000; });
    if (log.length && now - log[log.length - 1] < 2000) return 'wait'; if (log.length >= 12) return 'limit';
    log.push(now); LS.set('mt-arten-q', JSON.stringify(log)); return '';
  }
  function later(html) { var still = document.documentElement.dataset.motion === 'off' || document.documentElement.classList.contains('a-rm'); return new Promise(function (r) { setTimeout(function () { r(html); }, still ? 0 : 420); }); }

  /* ---------- what the organisation fed it, then live content ---------- */
  function feedHit(q) {
    var qt = toks(q); if (!qt.length) return null;
    var best = null, bs = 0;
    (MT.get('artenFeed') || []).forEach(function (f) {
      if (!f || f.on === false || !f.a || !MT.live(f)) return;
      var kws = toks((f.k || '') + ' ' + (f.q || '')), s = 0, nq = norm(f.q || '');
      if (nq && norm(q) === nq) s += 20;
      qt.forEach(function (w) { if (kws.indexOf(w) >= 0) s += 3; else if (kws.some(function (k) { return k.length > 4 && w.length > 4 && k.slice(0, 4) === w.slice(0, 4); })) s += 1.5; });
      if (s > bs) { bs = s; best = f; }
    });
    return bs >= 3 ? best : null;
  }
  function liveHit(q) {
    var nq = norm(q), w = where(), out = null;
    var P = MT.get('programmes') || [];
    /* "this" questions: the open programme or post, or the section in view */
    if (/\b(this|here|hii|hapa|current|summar|ukurasa|sehemu)\b/.test(nq) && /\b(what|about|tell|explain|summar|nini|niambie|eleza|is)\b/.test(nq)) {
      if (w === 'programme') { var t = activeProgramme(), p = P.filter(function (x) { return x.t === t; })[0]; if (p) return { html: para(p.t + '. ' + p.d) + (p.more ? para(p.more) : '') + go('programmes', nameOf('prog')) }; }
      if (w === 'post') { var pt = activePost(), po = (MT.blogPosts ? MT.blogPosts() : []).filter(function (x) { return x.t === pt; })[0]; if (po) return { html: para(po.t + '. ' + MT.blogExcerpt(po, 260)) }; }
      var sec = w === 'home' ? '' : ({ prog: 'programmes', impact: 'impact', give: 'give', gallery: 'gallery', videos: 'videos', voices: 'voices', blog: 'blog', faq: 'faq', how: 'how', visit: 'visit' })[w];
      var intro = { prog: 'prog_i', impact: 'imp_i', gallery: 'gal_i', voices: 'voi_i', videos: 'vid_i', blog: 'blog_i', faq: 'faq_i' }[w];
      var el = sec && document.getElementById(sec), h = el && el.querySelector('h2'), it = intro && MT.sec(intro);
      if (w === 'home') return { html: para(Q('This is the start of the Miale ya Tumaini page. Scroll down for our programmes, our impact and how to give, or ask me and I will take you there.', 'Huu ni mwanzo wa ukurasa wa Miale ya Tumaini. Telezesha chini kuona programu, matokeo na jinsi ya kutoa, au niulize nikupeleke.')) + go('programmes', nameOf('prog')) + go('give', nameOf('give')) };
      return { html: para(MT.sec('arten_here') + ' ' + (h ? h.textContent : nameOf(w)) + '.' + (it && it !== intro ? ' ' + it : '')) + follow([w]) };
    }
    /* a programme by name */
    var qt = toks(q); if (qt.length) P.forEach(function (p, i) { if (out) return; var tt = toks(p.t).filter(function (x) { return x.length > 3; }); if (tt.length && tt.some(function (x) { return qt.indexOf(x) >= 0; })) out = { html: para(p.t + '. ' + p.d) + (p.more ? para(p.more) : '') + go('programmes', nameOf('prog')) + follow(['give']) }; });
    if (out) return out;
    /* news and the current notice */
    if (/\b(new|news|latest|blog|post|habari|kipya|mpya)\b/.test(nq)) {
      var L = (MT.blogPosts ? MT.blogPosts() : []).slice(0, 3), n = MT.get('notice') || {};
      if (L.length) return { html: para(Q('The latest from the team:', 'Mapya kutoka kwa timu:')) + '<ul class="ar-list">' + L.map(function (x) { return '<li><a data-ar-go href="#post-' + esc(MT.blogId(x, x._i)) + '">' + esc(x.t) + '</a></li>'; }).join('') + '</ul>' };
      if (n.on && n.text && MT.live(n)) return { html: para(n.text) };
      return { html: para(Q('Nothing new has been posted yet. The team will add news here.', 'Bado hakuna habari mpya. Timu itaziweka hapa.')) + callLink() };
    }
    return null;
  }

  /* ---------- conversation ---------- */
  var HI = /^(hi|hello|hey|habari|jambo|mambo|niaje|sasa|good (morning|afternoon|evening)|hujambo)\b/, THX = /\b(thanks|thank you|asante|shukran)\b/, BYE = /\b(bye|goodbye|kwaheri|see you)\b/;
  var WHO = /\b(who are you|are you (a )?(human|real|bot|person)|your name|wewe ni nani|jina lako)\b/, CAN = /\b(what can you do|how can you help|help me|what do you know|unaweza kufanya nini|nisaidie|uwezo)\b/;
  var DOIT = /\b(please )?(open|go to|take me|scroll|change|edit|delete|book|register|sign me up|enrol|enroll|pay|send money|donate for me|transfer|call for me|text|email for me|apply for me|post|upload|fund|nipeleke|nisajili|nilipe)\b/;
  function target(nq) {
    var m = [[/give|donat|gift|mpesa|toa|changia/, 'give', 'give'], [/photo|picture|gallery|picha/, 'gallery', 'gallery'], [/video|film|clip/, 'videos', 'videos'], [/news|blog|habari/, 'blog', 'blog'], [/visit|where|contact|find|wasiliana|mahali/, 'visit', 'visit'], [/impact|number|figure|takwimu/, 'impact', 'impact'], [/question|faq|maswali/, 'faq', 'faq'], [/how we|how it works/, 'how', 'how']].filter(function (x) { return x[0].test(nq); })[0];
    return m ? go(m[1], nameOf(m[2])) : go('programmes', nameOf('prog'));
  }
  function chat(q) {
    var nq = norm(q), w = where(), here = (w === 'programme' ? activeProgramme() : w === 'post' ? activePost() : '') || nameOf(w);
    if (HI.test(nq)) return { html: para(Q('Hello, and welcome. You are looking at ' + here + '. What would you like to know?', 'Habari, karibu. Unatazama ' + here + '. Ungependa kujua nini?')) + '<div class="ar-chips">' + chipsFor(w).slice(0, 4).map(function (c) { return '<button type="button" class="ar-chip" data-ask="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>' };
    if (THX.test(nq)) return { html: para(Q('You are welcome. If anything else is on your mind, I am here.', 'Karibu. Kama kuna jingine, niko hapa.')) };
    if (BYE.test(nq)) return { html: para(Q('Take care. The team is always there at ' + tel() + '.', 'Kwaheri. Timu iko tayari kwa ' + tel() + '.')) };
    if (WHO.test(nq)) return { html: para(Q('I am ARTEN, a computer program for Miale ya Tumaini. I am not a person, and I only say what the organisation has written, so you can rely on it. If I do not know, I say so and point you to the team.', 'Mimi ni ARTEN, programu ya Miale ya Tumaini. Si mtu, na ninasema tu yaliyoandikwa na shirika, kwa hiyo unaweza kuyategemea. Nisipojua, nasema na kukuelekeza kwa timu.')) };
    if (CAN.test(nq)) return { html: para(Q('Here is what I can do for you, right now, on ' + here + ':', 'Haya ndiyo ninayoweza kukufanyia sasa hivi, kwenye ' + here + ':')) + '<ul class="ar-list"><li>' + esc(Q('Explain what you are looking at, and what the organisation does.', 'Kueleza unachotazama, na shirika linachofanya.')) + '</li><li>' + esc(Q('Show you how to give, where we are and how to reach us.', 'Kukuonyesha jinsi ya kutoa, tulipo na jinsi ya kutufikia.')) + '</li><li>' + esc(Q('Take you to the right part of the page.', 'Kukupeleka sehemu sahihi ya ukurasa.')) + '</li><li>' + esc(Q('Answer in English or Kiswahili.', 'Kujibu kwa Kiingereza au Kiswahili.')) + '</li></ul>' + para(Q('For anything personal, such as help for your family, the team answers the phone.', 'Kwa jambo la kibinafsi, kama msaada kwa familia yako, timu hupokea simu.')) + callLink() };
    if (DOIT.test(nq)) {
      var g = /\b(pay|donate|send money|transfer|fund|nilipe)\b/.test(nq), hp = /\b(register|enrol|enroll|sign me up|apply|book|nisajili)\b/.test(nq);
      var msg = g ? Q('I cannot move money for you, and that is on purpose: your gift should only ever go through your own phone. The giving card shows the organisation\'s own details, and you tell the team once you have sent it.', 'Siwezi kutuma pesa kwa niaba yako, na hiyo ni kwa makusudi: mchango wako upitie simu yako mwenyewe. Kadi ya kuchangia inaonyesha maelezo ya shirika, kisha unaiambia timu ukishatuma.')
        : hp ? Q('Signing up is done with a person, so the team can listen properly. Please call and they will guide you through it.', 'Kujisajili kunafanywa na mtu, ili timu isikilize vizuri. Tafadhali piga simu nao watakuongoza.')
        : Q('That is a step you take yourself on the page, and I can point you to it.', 'Hatua hiyo unaichukua mwenyewe kwenye ukurasa, na ninaweza kukuelekeza.');
      return { html: para(msg) + (g ? go('give', nameOf('give')) : /\b(go to|take me|open|scroll|nipeleke)\b/.test(nq) ? target(nq) : '') + callLink() };
    }
    return null;
  }

  /* ---------- the new ask: safety first, then limits, then the richer answers, then the original ---------- */
  MT.arten.ask = function (raw) {
    var q = String(raw || '').trim().slice(0, 300); if (!q) return Promise.resolve('');
    if (base.safe(q)) return base_ask(q);
    var hit = feedHit(q), c = null;
    if (!hit) { c = chat(q) || liveHit(q); }
    if (!hit && !c) return base_ask(q);
    var lim = limited(); if (lim) return Promise.resolve(para(MT.sec(lim === 'wait' ? 'arten_wait' : 'arten_limit')));
    if (MT.track) MT.track('arten', 'ask');
    if (hit) return later(para(hit.a) + '<span class="ar-src">' + esc(MT.sec('arten_src')) + '</span>' + (hit.go ? go(hit.go, nameOf(({ programmes: 'prog', give: 'give', visit: 'visit', impact: 'impact', faq: 'faq' })[hit.go] || 'home')) : '') + follow([where()]));
    return later(c.html);
  };
  function base_ask(q) { return origAsk(q).then(fixUnknown); }
  function fixUnknown(h) {
    var raw = para(MT.sec('arten_unknown'));
    if (h === raw) return para(MT.sec('arten_unknown').replace('{tel}', tel()).replace('{mail}', mail())) + callLink() + follow([where()]);
    return h;
  }
  /* the original unknown line carried a fixed number; show ours with the live contact details */
  MT.arten.safe = base.safe;
})();
