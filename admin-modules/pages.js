/* Miale ya Tumaini · admin-modules/pages.js
   Admin pages that are not in admin.js. Each one is registered with MT.adm.addPage(id, title, icon, def):
     def.html()     the editor (use MT.adm.F / listEd / panelBox, so saving, history and the activity log work with no extra code)
     def.preview()  the live preview beside it (needs def.split = true)
     def.after()    run after the page is drawn (for custom buttons)
     def.lang       true if the page edits text that exists in English and Kiswahili
   Also: the "Needs attention" panel on Statistics (MT.adm.attention) and translation progress on Language (MT.adm.langProgress). */
(function () {
  'use strict';
  var MT = window.MT; if (!MT || !MT.adm || !MT.adm.addPage) return;
  var A = MT.adm, $ = MT.$, $$ = MT.$$, esc = MT.esc, F = A.F, box = A.panelBox, ic = A.ic;
  var S = function () { return MT.S(); };
  var get = MT.get;

  var P2 = {
    notice: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0"/>',
    faq: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>',
    helplines: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/><path d="M15 3a6 6 0 0 1 6 6"/>',
    team: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c.8-3.6 3.5-5.5 7-5.5s6.2 1.9 7 5.5M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .7 3.4 2.4 4 5.2"/>',
    activity: '<path d="M12 7v5l3 2M3 12a9 9 0 1 0 3-6.7M3 4v4h4"/>',
    launch: '<path d="M5 12l5 5 9-10"/><rect x="3" y="3" width="18" height="18" rx="4"/>',
    guide: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>'
  };
  A.P2 = P2;
  var telOf = function (p) { return 'tel:+254' + String(p).replace(/\D/g, '').replace(/^0/, ''); };
  function when(t) { return new Date(t).toLocaleString('en-KE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }

  /* ---------- Site notice ---------- */
  A.addPage('notice', 'Site notice', P2.notice, {
    split: true, lang: true, sub: 'A short message across the top of the site, for closures, holidays or news. Off until you switch it on.',
    html: function () {
      var n = get('notice');
      return box('Notice bar', '<label class="tog"><input type="checkbox" data-gb="notice.on" ' + (n.on ? 'checked' : '') + '><span>Show the notice on the site</span></label>' +
        F('notice', 'Message', n.text, { k: 'text', area: 1, rows: 2 }) + '<div class="row2">' + F('notice', 'Link (optional, a web address, tel: or #section)', n.link, { k: 'link' }) + F('notice', 'Link words', n.linkText, { k: 'linkText' }) + '</div>',
        'Keep it to one sentence. Visitors can dismiss it; it returns when you change the words.');
    },
    preview: function () { var n = get('notice'); return n.on && n.text ? '<div class="pv-site" style="padding:0;overflow:hidden;border-radius:16px">' + MT.noticeHtml(n, true) + '</div>' : '<p class="muted" style="margin:0">The notice is off or empty, so nothing shows on the site.</p>'; }
  });

  /* ---------- Questions (FAQ) ---------- */
  A.addPage('faq', 'Questions (FAQ)', P2.faq, {
    split: true, lang: true, sub: 'Questions visitors ask, with short answers. Search engines read this list too.',
    html: function () { return box('Questions and answers', A.listEd('faq', [['q', 'Question'], ['a', 'Answer', 1, 3]], 'question'), 'Four to six is plenty. Answer only with facts the organisation can stand behind.'); },
    preview: function () { var l = get('faq').filter(function (x) { return x.q; }); return l.length ? '<div class="pv-site"><div class="faq" style="margin:0">' + MT.faqHtml(l) + '</div></div>' : '<p class="muted" style="margin:0">Add a question to see it here.</p>'; }
  });

  /* ---------- Help lines ---------- */
  A.addPage('helplines', 'Help lines', P2.helplines, {
    split: true, lang: true, sub: 'Numbers a person can call if a child is in danger, and how people can volunteer.',
    html: function () {
      var H = get('help');
      return box('"If a child is in danger" section', '<label class="tog"><input type="checkbox" data-gb="help.on" ' + (H.on ? 'checked' : '') + '><span>Show this section on the site</span></label>' + F('help', 'Heading', H.t, { k: 't' }) + F('help', 'Short text', H.d, { k: 'd', area: 1, rows: 3 })) +
        box('Help lines', A.listEd('helplines', [['n', 'Name of the service'], ['v', 'Number (as people should dial it)'], ['d', 'Short note']], 'line'), 'The organisation\'s own phone numbers (Contact) are added under these automatically.') +
        '<section class="panel newpanel"><h3>Check before launch</h3><p class="muted" style="margin:0">The first three lines were added by the developer from public information (Childline Kenya 116, the GBV helpline 1195, police and emergency 999 or 112). They were not supplied by the organisation. Dial each one, confirm it is in service, then tick the box.</p><label class="tog"><input type="checkbox" data-gb="help.verified" ' + (H.verified ? 'checked' : '') + '><span>I have checked that every number above is correct and in service</span></label></section>' +
        box('Volunteer and partner card', F('help', 'Heading', H.volT, { k: 'volT' }) + F('help', 'Text', H.volD, { k: 'volD', area: 1, rows: 3 }) + '<div class="row2">' + F('help', 'Button words', H.volBtn, { k: 'volBtn' }) + F('help', 'First words of the WhatsApp message', H.volMsg, { k: 'volMsg' }) + '</div>', 'Opens WhatsApp to the number in Contact. Hidden if there is no WhatsApp number.');
    },
    preview: function () { var H = get('help'), C = get('contact'); return (H.on ? '<div class="pv-site">' + MT.helpHtml(H, C, telOf) + '</div>' : '<p class="muted" style="margin:0">This section is switched off.</p>'); }
  });

  /* ---------- Team and roles ---------- */
  A.addPage('team', 'Team & roles', P2.team, {
    sub: 'Who looks after the site. This is a roster for your records until sign-in is switched on.',
    html: function () {
      var T = S().team || [];
      return '<section class="panel newpanel"><h3>Roster</h3><p class="muted" style="margin:0">Adding someone here does not give them access. Access is granted in Supabase when sign-in is switched on (see ARCHITECTURE.md, "Turning sign-in on"). Until then the admin is open for testing.</p>' +
        (T.length ? '<div class="tw"><table><thead><tr><th>Name</th><th>Email</th><th>Role</th><th></th></tr></thead><tbody>' + T.map(function (t, i) { return '<tr><td>' + esc(t.n) + '</td><td>' + esc(t.e) + '</td><td>' + esc(t.role) + '</td><td><button type="button" class="ibtn-s danger" data-teamrm="' + i + '" aria-label="Remove ' + esc(t.n) + '">' + ic(A.P.trash) + '</button></td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted" style="margin:0">Nobody listed yet.</p>') + '</section>' +
        box('Add to the roster', '<div class="row2"><div class="field"><label for="tn">Name</label><input class="in" id="tn"></div><div class="field"><label for="te">Email</label><input class="in" id="te" type="email"></div></div><div class="field"><label for="tr">Role</label><select class="in" id="tr"><option>Owner</option><option selected>Editor</option><option>Viewer</option></select></div><div><button type="button" class="btn btn-sm btn-p" id="teamadd">Add</button></div>') +
        box('What each role will be able to do', '<div class="tw"><table><thead><tr><th>Can</th><th>Owner</th><th>Editor</th><th>Viewer</th></tr></thead><tbody>' + [['See statistics and the inbox', 1, 1, 1], ['Edit content, media and comments', 1, 1, 0], ['Change brand, shapes and sounds', 1, 0, 0], ['Export, reset and manage the team', 1, 0, 0]].map(function (r) { return '<tr><td>' + r[0] + '</td>' + r.slice(1).map(function (v) { return '<td><span class="tag ' + (v ? 'on' : '') + '">' + (v ? 'Yes' : 'No') + '</span></td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>', 'Only the owner role exists in the database today. Editor and Viewer need a schema change; see DATA.md.');
    },
    after: function () {
      var b = $('#teamadd'); if (!b) return;
      b.onclick = function () {
        var n = $('#tn').value.trim(), e = $('#te').value.trim();
        if (!n || !/^\S+@\S+\.\S+$/.test(e)) { MT.toast('Add a name and a valid email.', 'err'); return; }
        var s = S(); s.team = (s.team || []).concat([{ n: n, e: e, role: $('#tr').value }]); log('Added ' + n + ' to the roster'); MT.saveS(); A.panel('team');
      };
      $$('[data-teamrm]').forEach(function (x) { x.onclick = function () { var s = S(), r = (s.team || []).splice(+x.dataset.teamrm, 1)[0]; log('Removed ' + (r ? r.n : 'someone') + ' from the roster'); MT.saveS(); A.panel('team'); }; });
    }
  });
  function log(what) { var s = S(); s.log = s.log || []; s.log.unshift({ t: Date.now(), what: what }); s.log.length = Math.min(s.log.length, 100); }

  /* ---------- Activity log ---------- */
  A.addPage('activity', 'Activity log', P2.activity, {
    sub: 'Every change made in the admin, newest first. Kept with the content, last 100.',
    html: function () {
      var L = S().log || [];
      return '<section class="panel newpanel"><h3>Recent changes</h3>' + (L.length ? '<div class="tw"><table><thead><tr><th>When</th><th>What</th></tr></thead><tbody>' + L.slice(0, 60).map(function (l) { return '<tr><td>' + esc(when(l.t)) + '</td><td>' + esc(l.what) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="muted" style="margin:0">Nothing changed yet. Edit any text and it shows up here.</p>') + '</section>';
    }
  });

  /* ---------- translation progress ---------- */
  var SKIP = /^(on|verified|exitOn|exitUrl|link|url|till|paybill|paybillAcct|phone|phoneName|n|s|v|wa|email|phones|fb|ig|amounts|img|src)$/;
  function val(l, k) {
    var d = MT.DEF[l][k], v = S().c[l][k];
    if (v === undefined) return d;
    return (v && d && typeof v === 'object' && typeof d === 'object' && !Array.isArray(v) && !Array.isArray(d)) ? Object.assign({}, d, v) : v;
  }
  function count(a, b) {
    var tot = 0, gap = 0;
    (function w(x, y) {
      if (typeof x === 'string') { if (x) { tot++; if (!y) gap++; } return; }
      if (Array.isArray(x)) { x.forEach(function (it, i) { w(it, y && y[i]); }); return; }
      if (x && typeof x === 'object') Object.keys(x).forEach(function (k) { if (!SKIP.test(k)) w(x[k], y ? y[k] : ''); });
    })(a, b);
    return { tot: tot, gap: gap };
  }
  var AREAS = [['Home hero', 'hero', 'content', 'hero'], ['Mission', 'mission', 'content', 'mission'], ['What we do', 'pillars', 'content', 'pillars'], ['Programmes', 'programmes', 'programmes'], ['Impact figures', 'figures', 'impact'], ['How we work', 'how', 'content', 'how'],
    ['Questions', 'faq', 'faq'], ['Help section', 'help', 'helplines'], ['Help lines', 'helplines', 'helplines'], ['Footer', 'foot', 'content', 'foot'], ['Donations', 'give', 'give'], ['Section titles', 'sec', 'content', 'sec'], ['Safety and privacy', 'safety', 'content', 'safety'], ['Site notice', 'notice', 'notice']];
  function progress() { var tot = 0, gap = 0, rows = AREAS.map(function (a) { var c = count(val('en', a[1]), val('sw', a[1])); tot += c.tot; gap += c.gap; return { a: a, c: c }; }); return { tot: tot, gap: gap, rows: rows, pct: tot ? Math.round((tot - gap) / tot * 100) : 100 }; }
  A.missingSw = function () { return progress().gap; };
  A.langProgress = function () {
    var p = progress();
    return '<section class="panel newpanel"><h3>Translation progress <span class="newtag">New</span></h3><p class="muted" style="margin:0">Kiswahili is ' + p.pct + '% complete. Empty Kiswahili texts show in English on the site. The Kiswahili wording supplied by the developer should be read by a Kiswahili speaker from the organisation.</p>' +
      '<div class="meter" role="img" aria-label="' + p.pct + ' percent translated"><i style="width:' + p.pct + '%"></i></div><div class="tw"><table><thead><tr><th>Area</th><th>Still empty in Kiswahili</th><th></th></tr></thead><tbody>' +
      p.rows.map(function (r) { return '<tr><td>' + esc(r.a[0]) + '</td><td>' + (r.c.gap ? '<span class="tag warn">' + r.c.gap + '</span>' : '<span class="tag on">Done</span>') + '</td><td>' + (r.c.gap ? '<button type="button" class="btn btn-sm btn-ghost" data-fixsw="' + r.a[1] + '">Edit in Kiswahili</button>' : '') + '</td></tr>'; }).join('') + '</tbody></table></div></section>';
  };
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-fixsw]'); if (!b) return;
    var a = AREAS.filter(function (x) { return x[1] === b.dataset.fixsw; })[0]; if (!a) return;
    MT.setLang('sw'); if (a[3] && A.setArea) A.setArea(a[3]); location.hash = '#/admin/' + a[2]; A.panel(a[2]);
  });

  /* ---------- Needs attention (top of Statistics) and the Launch checklist ---------- */
  function chk() { var s = S(); s.launch = s.launch || {}; return s.launch; }
  function items() {
    var cms = MT.comments(), media = MT.MEDIA().filter(function (m) { return m.kind === 'img'; }), G = get('give'), C = get('contact'), H = get('help'), L = chk();
    var waiting = cms.filter(function (c) { return !c.ok; }).length;
    var hidden = media.filter(function (m) { return MT.CONSENT_CATS.indexOf(m.cat) >= 0 && !m.consent; }).length;
    var noalt = media.filter(function (m) { return !m.desc; }).length;
    var pay = !!(G.till || G.paybill || G.phone || G.link || G.mpesa || G.account);
    var gap = progress().gap;
    return { waiting: waiting, hidden: hidden, noalt: noalt, pay: pay, gap: gap, H: H, C: C, L: L, media: media.length };
  }
  A.attention = function () {
    var x = items(), rows = [];
    rows.push([x.waiting ? 'warn' : 'ok', x.waiting + ' comment' + (x.waiting === 1 ? '' : 's') + ' waiting for approval', x.waiting ? 'stories' : '', 'Review']);
    rows.push([x.hidden ? 'warn' : 'ok', x.hidden + ' photo' + (x.hidden === 1 ? '' : 's') + ' hidden because consent is not ticked', x.hidden ? 'images' : '', 'Open images']);
    rows.push([x.noalt ? 'warn' : 'ok', x.noalt + ' photo' + (x.noalt === 1 ? '' : 's') + ' without a description for screen readers', x.noalt ? 'images' : '', 'Add text']);
    rows.push([x.pay ? 'ok' : 'bad', x.pay ? 'Donation details are filled in' : 'No M-Pesa, bank or donation link yet, so the giving card asks visitors to call', x.pay ? '' : 'give', 'Fill in']);
    rows.push([x.H.verified ? 'ok' : 'warn', x.H.verified ? 'Help lines checked' : 'Help lines have not been checked by the organisation', x.H.verified ? '' : 'helplines', 'Check']);
    rows.push([x.gap ? 'warn' : 'ok', x.gap ? x.gap + ' Kiswahili text' + (x.gap === 1 ? '' : 's') + ' still empty' : 'Kiswahili is complete', x.gap ? 'language' : '', 'See where']);
    if (A.DEV) rows.push(['warn', 'Sign-in is switched off for testing. Anyone can open the admin.', 'launch', 'Open checklist']);
    var open = rows.filter(function (r) { return r[0] !== 'ok'; }).length;
    return '<section class="panel newpanel"><div><h3>Needs your attention <span class="newtag">New</span></h3><p class="muted" style="margin:4px 0 0">' + (open ? open + ' thing' + (open === 1 ? '' : 's') + ' to look at.' : 'Nothing needs attention.') + '</p></div><div class="attn">' +
      rows.map(function (r) { return '<div class="attn-row"><span class="dot ' + (r[0] === 'ok' ? 'ok' : r[0] === 'bad' ? 'bad' : '') + '"></span><span>' + esc(r[1]) + '</span>' + (r[2] ? '<a class="btn btn-sm btn-ghost" href="#/admin/' + r[2] + '">' + r[3] + '</a>' : '<span class="tag on">Done</span>') + '</div>'; }).join('') + '</div></section>';
  };

  A.addPage('launch', 'Launch checklist', P2.launch, {
    sub: 'What still needs to be done before the site goes public.',
    html: function () {
      var x = items(), L = x.L;
      var rows = [
        ['Sign-in is switched on (config.js: devOpenAdmin is false)', !A.DEV, 'Do this last, straight after the owner account is created. See ARCHITECTURE.md.'],
        ['Donation details filled in (M-Pesa, bank or link)', x.pay, ''],
        ['Phone and email checked', !!((x.C.phones || []).length && x.C.email), ''],
        ['Help lines dialled and confirmed in service', !!x.H.verified, 'Tick it in Help lines.'],
        ['Kiswahili text complete and read by a Kiswahili speaker', x.gap === 0 && !!L.swread, x.gap ? x.gap + ' text' + (x.gap === 1 ? '' : 's') + ' still empty' : '', 'swread'],
        ['Every photo has a description for screen readers', x.noalt === 0, x.noalt ? x.noalt + ' without' : ''],
        ['Impact figures checked against the organisation\'s records', !!L.figures, '', 'figures'],
        ['Privacy text approved by the organisation', !!L.privacy, 'Content > Safety and privacy.', 'privacy'],
        ['FAQ answers approved by the organisation', !!L.faq, '', 'faq'],
        ['Real domain set in sitemap.xml and the Open Graph tags', !!L.domain, 'Both say REPLACE-WITH-DOMAIN until then.', 'domain'],
        ['ARTEN: knowledge.md and the wording read and approved by the organisation (or ARTEN switched off in Safety & controls)', !!L.arten || !MT.flag('arten'), 'Public ARTEN answers only from knowledge.md and the FAQ.', 'arten'],
        ['No photo is waiting on a failed face check', !(MT.MEDIA() || []).some(function (m) { var b = (S().mm || {})[m.id]; b = b && b.blur; return b && b.method === 'failed' && !b.override; }), 'Open the image library and finish each one.'],
        ['Video limits (45 MB / 180 s films, 20 MB / 60 s clips) confirmed by the owner', !!L.vlim, '', 'vlim'],
        ['The panic switch and the maintenance page are both off', !(S().flags && (S().flags.panic || S().flags.maint)), 'Settings > Admin > Safety & controls.'],
        ['A backup has been exported', !!L.exported, 'Data & backup.']
      ];
      var done = rows.filter(function (r) { return r[1]; }).length;
      return '<section class="panel newpanel"><h3>' + done + ' of ' + rows.length + ' ready</h3><div class="meter"><i style="width:' + Math.round(done / rows.length * 100) + '%"></i></div><div class="attn">' +
        rows.map(function (r) {
          return '<div class="attn-row"><span class="dot ' + (r[1] ? 'ok' : 'bad') + '"></span><span>' + esc(r[0]) + (r[2] ? '<small class="muted" style="display:block">' + esc(r[2]) + '</small>' : '') + '</span>' +
            (r[3] ? '<label class="tog"><input type="checkbox" data-launch="' + r[3] + '" ' + (L[r[3]] ? 'checked' : '') + '><span>Confirmed</span></label>' : '<span class="tag ' + (r[1] ? 'on' : 'warn') + '">' + (r[1] ? 'Done' : 'To do') + '</span>') + '</div>';
        }).join('') + '</div></section>';
    }
  });
  document.addEventListener('change', function (e) { var t = e.target; if (t.dataset && t.dataset.launch) { var l = chk(); l[t.dataset.launch] = t.checked ? Date.now() : 0; log('Launch checklist: ' + t.dataset.launch + (t.checked ? ' confirmed' : ' cleared')); MT.saveS(); MT.flash(); A.panel('launch'); } });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-export]')) { chk().exported = Date.now(); MT.saveS(); } }, true);

  /* ---------- Help and shortcuts ---------- */
  A.addPage('guide', 'Help & shortcuts', P2.guide, {
    sub: 'Short answers, and the keyboard shortcuts.',
    html: function () {
      var k = function (x) { return '<span class="kbd">' + x + '</span>'; };
      return box('Keyboard shortcuts', '<div class="tw"><table><tbody>' + [['Search the admin and jump to any page', k('Ctrl') + ' ' + k('K')], ['Open the site preview', k('P')], ['Go back one menu level', k('Esc')]].map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>'; }).join('') + '</tbody></table></div>') +
        box('Quick answers', '<div class="stack" style="display:grid;gap:10px">' + [
          ['Where did a page go?', 'Open a section in the menu (Website, Media, Settings) and its pages appear. The path is shown above every page, and Ctrl K finds anything.'],
          ['How do I undo a change?', 'Press History above the page. Every edit this session is listed with Restore.'],
          ['Why is a photo not on the site?', 'Photos of children stay hidden until Consent is ticked. The Consent register on Images shows how many are waiting.'],
          ['Do changes save?', 'Yes, as you type. The Saved label shows the time. Changes stay on this device until sign-in is on and the database accepts them.'],
          ['Why can I open the admin without a password?', 'Sign-in is switched off while the site is being tested. Turn it on before launch; the Launch checklist reminds you.']
        ].map(function (q) { return '<details class="item"><summary style="font-weight:700;cursor:pointer">' + q[0] + '</summary><p class="muted" style="margin:8px 0 0">' + q[1] + '</p></details>'; }).join('') + '</div>');
    }
  });
})();
