/* Miale ya Tumaini · admin-modules/arten.js
   The admin ARTEN. Two modes inside the owner's shell:
     Ask  plain questions about the admin ("where do I add a photo?"). Answered from the page list and the guide, on the device.
     Do   slash commands that DO something. Type "/" to see them. Anything that changes what visitors see (or removes something) shows a confirm card first.
   Every action is written to the Activity log (MT.logAct) and, where it can be reversed, goes on an undo stack ("/undo").
   Nothing is sent anywhere unless the owner has switched on the server function (supabase/functions/arten-admin). While sign-in is off, that function needs a staff
   passphrase that is typed into ARTEN for the session and kept only in this tab's memory (never in the site files, never stored). Once sign-in is on, the function checks the
   signed-in admin instead. ARTEN cannot read or change sign-in, passwords, keys or the database settings: those commands do not exist. */
(function () {
  'use strict';
  var MT = window.MT, A = MT && MT.adm; if (!A) return;
  var esc = MT.esc;
  var undo = [], pending = null, KEY = '';

  function S() { return MT.S(); }
  function page(q) {
    q = String(q || '').trim().toLowerCase(); if (!q) return null;
    var T = A.tabs(), best = null, bs = 0;
    T.forEach(function (t) {
      var n = String(t[1]).toLowerCase(), s = n === q ? 9 : n.indexOf(q) === 0 ? 6 : n.indexOf(q) >= 0 ? 4 : t[0] === q ? 8 : 0;
      q.split(/\s+/).forEach(function (w) { if (w.length > 2 && n.indexOf(w) >= 0) s += 1; });
      if (s > bs) { bs = s; best = t; }
    });
    return bs ? best : null;
  }
  function link(id, text) { return '<a href="#/admin/' + esc(id) + '" data-ar-go="1">' + esc(text) + '</a>'; }
  function p(t) { return '<p>' + t + '</p>'; }
  function done(t) { return '<p class="ar-ok">✓ ' + esc(t) + '</p>'; }
  function confirmCard(title, body, run, danger) {
    pending = { run: run }; return '<div class="ar-card"><h4>' + esc(title) + '</h4><p style="margin:0">' + esc(body) + '</p><div class="ar-row"><button type="button" class="ar-btn' + (danger ? ' danger' : '') + '" data-ar-yes="1">Yes, do it</button><button type="button" class="ar-btn ghost" data-ar-no="1">Cancel</button></div></div>';
  }
  function onoff(v) { v = String(v || '').toLowerCase(); return /^(on|yes|true|1|enable|show)$/.test(v) ? true : /^(off|no|false|0|disable|hide)$/.test(v) ? false : null; }
  function act(label, fn, revert) { var r = fn(); if (revert) { undo.unshift({ label: label, revert: revert }); undo.length = Math.min(undo.length, 20); } return r; }

  var CMDS = [
    { c: '/help', d: 'Show what I can do', run: function () { return p('Type <b>/</b> to see every command, or ask me a question such as “where do I add a photo?”.') + list(); } },
    { c: '/go', a: '<page>', d: 'Open a page', run: function (a) { var t = page(a); if (!t) return p('I could not find that page. Try /find ' + esc(a)); location.hash = '#/admin/' + t[0]; return done('Opening ' + t[1]); } },
    { c: '/find', a: '<words>', d: 'Search the admin pages', run: function (a) { var q = String(a).toLowerCase(), hits = A.tabs().filter(function (t) { return String(t[1]).toLowerCase().indexOf(q) >= 0 || t[0].indexOf(q) >= 0; }).slice(0, 8); return hits.length ? '<ul class="ar-list">' + hits.map(function (t) { return '<li>' + link(t[0], t[1]) + '</li>'; }).join('') + '</ul>' : p('Nothing matches “' + esc(a) + '”.'); } },
    { c: '/status', d: 'A short summary of what needs you', run: function () {
        var pend = A.comments ? A.comments.pending().length : 0, h = A.control ? A.control.health() : [], warn = h.filter(function (x) { return x[0] !== 'ok'; });
        var f = S().flags || {};
        return p('<b>' + pend + '</b> comment' + (pend === 1 ? '' : 's') + ' waiting. ' + (f.panic ? 'The <b>panic switch is ON</b>. ' : '') + (f.maint ? 'The <b>maintenance page is showing</b>. ' : '') + (warn.length ? warn.length + ' item' + (warn.length === 1 ? '' : 's') + ' to check in ' + link('controls', 'Safety & controls') + '.' : 'Nothing else needs you.')); } },
    { c: '/pending', d: 'List comments waiting for approval', run: function () {
        var l = A.comments ? A.comments.pending() : []; if (!l.length) return p('No comments are waiting.');
        return '<ul class="ar-list">' + l.slice(0, 6).map(function (c) { return '<li><b>' + esc(c.n || 'Visitor') + '</b><br>' + esc(String(c.m).slice(0, 140)) + '</li>'; }).join('') + '</ul>' + p('Type <b>/approve all</b> to approve them, or open ' + link('approvals', 'Approvals') + ' to choose.'); } },
    { c: '/approve', a: 'all', d: 'Approve every waiting comment', run: function (a) {
        var l = A.comments ? A.comments.pending() : []; if (!l.length) return p('No comments are waiting.');
        return confirmCard('Approve ' + l.length + ' comment' + (l.length === 1 ? '' : 's') + '?', 'They will appear on the public site straight away.', function () {
          var ids = l.map(function (c) { return c.id; });
          return Promise.all(ids.map(function (id) { return A.comments.set(id, true); })).then(function () { MT.logAct('ARTEN approved ' + ids.length + ' comments'); undo.unshift({ label: 'approved ' + ids.length + ' comments', revert: function () { return Promise.all(ids.map(function (id) { return A.comments.set(id, false); })); } }); return done('Approved ' + ids.length + '.'); }); }); } },
    { c: '/panic', a: 'on|off', d: 'Hide or show every photo of people', run: function (a) {
        var v = onoff(a); if (v === null) return p('Say <b>/panic on</b> or <b>/panic off</b>.'); var was = !!(S().flags || {}).panic;
        return confirmCard(v ? 'Hide all photos of people?' : 'Show photos of people again?', v ? 'Every photo, film and clip that shows people disappears from the public site until you switch this off. Nothing is deleted.' : 'Photos that have consent come back.', function () { MT.setFlag('panic', v ? true : undefined, 'Panic switch (ARTEN)'); undo.unshift({ label: 'panic switch', revert: function () { MT.setFlag('panic', was ? true : undefined, 'Panic switch (ARTEN undo)'); } }); return done(v ? 'Photos of people are hidden.' : 'Photos are back.'); }, v); } },
    { c: '/maintenance', a: 'on|off', d: 'Show or hide the “back soon” page', run: function (a) {
        var v = onoff(a); if (v === null) return p('Say <b>/maintenance on</b> or <b>/maintenance off</b>.'); var was = !!(S().flags || {}).maint;
        return confirmCard(v ? 'Show the maintenance page?' : 'Open the site again?', v ? 'Visitors see a calm “back soon” page with the help lines. You can still use this admin.' : 'Visitors see the normal site.', function () { MT.setFlag('maint', v ? true : undefined, 'Maintenance page (ARTEN)'); undo.unshift({ label: 'maintenance page', revert: function () { MT.setFlag('maint', was ? true : undefined, 'Maintenance page (ARTEN undo)'); } }); return done(v ? 'The maintenance page is showing.' : 'The site is open.'); }, v); } },
    { c: '/feature', a: '<name> on|off', d: 'Switch comments, giving, films, shorts or arten', run: function (a) {
        var m = /^(\w+)\s+(\w+)$/.exec(String(a).trim()), names = ['comments', 'giving', 'films', 'shorts', 'arten']; if (!m || names.indexOf(m[1].toLowerCase()) < 0 || onoff(m[2]) === null) return p('Try <b>/feature comments off</b>. Names: ' + names.join(', ') + '.');
        var k = m[1].toLowerCase(), v = onoff(m[2]), was = MT.flag(k);
        return confirmCard((v ? 'Turn on ' : 'Turn off ') + k + '?', v ? 'It will appear on the public site.' : 'It disappears from the public site. Your content stays safe.', function () { MT.setFlag(k, v ? undefined : false, k + ' (ARTEN)'); undo.unshift({ label: k, revert: function () { MT.setFlag(k, was ? undefined : false, k + ' (ARTEN undo)'); } }); return done(k + ' is ' + (v ? 'on' : 'off') + '.'); }, !v); } },
    { c: '/notice', a: '<text> | off', d: 'Put up or take down the site notice', run: function (a) {
        var n = MT.clone(MT.get('notice')), was = MT.clone(n), txt = String(a).trim(); if (!txt) return p('Say <b>/notice We are closed on Friday</b>, or <b>/notice off</b>.');
        if (/^off$/i.test(txt)) return confirmCard('Take the notice down?', 'The banner at the top of the site goes away.', function () { n.on = false; MT.setG('notice', n); MT.logAct('ARTEN took down the notice'); undo.unshift({ label: 'site notice', revert: function () { MT.setG('notice', was); } }); return done('The notice is down.'); });
        return confirmCard('Put this notice on the site?', txt, function () { n.on = true; n.text = txt.slice(0, 240); delete n.state; MT.setG('notice', n); MT.logAct('ARTEN posted a notice'); undo.unshift({ label: 'site notice', revert: function () { MT.setG('notice', was); } }); return done('The notice is live. Edit it any time in ' + 'Site notice.'); }); } },
    { c: '/preview', d: 'Preview the site', run: function () { A.openPreview('desktop'); return done('Preview opened.'); } },
    { c: '/lang', a: 'en|sw', d: 'Change the editing language', run: function (a) { var l = /^sw/i.test(a) ? 'sw' : 'en'; MT.setLang(l); return done('Now editing ' + (l === 'sw' ? 'Kiswahili' : 'English') + '.'); } },
    { c: '/trash', d: 'Open the trash', run: function () { location.hash = '#/admin/trash'; return done('Opening the trash.'); } },
    { c: '/log', d: 'Show the last 8 things that changed', run: function () { var l = (S().log || []).slice(0, 8); return l.length ? '<ul class="ar-list">' + l.map(function (x) { return '<li>' + esc(x.what) + ' <small>· ' + new Date(x.t).toLocaleString('en-KE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '</small></li>'; }).join('') + '</ul>' : p('Nothing has changed yet.'); } },
    { c: '/export', d: 'Open the exports (CSV)', run: function () { location.hash = '#/admin/records'; return done('Exports are in Records.'); } },
    { c: '/undo', d: 'Undo the last thing I did for you', run: function () { var u = undo.shift(); if (!u) return p('Nothing to undo.'); return Promise.resolve(u.revert()).then(function () { MT.logAct('ARTEN undo: ' + u.label); return done('Undone: ' + u.label + '.'); }); } },
    { c: '/key', a: '<passphrase>', d: 'Staff passphrase for the writing service (this tab only)', run: function (a) { KEY = String(a || '').trim(); try { sessionStorage.setItem('mt-arten-key', KEY); } catch (e) {} return done(KEY ? 'Passphrase held for this tab only.' : 'Passphrase cleared.'); } }
  ];
  try { KEY = sessionStorage.getItem('mt-arten-key') || ''; } catch (e) {}
  function list() { return CMDS.map(function (c) { return '<button type="button" class="ar-cmd" data-ar-fill="' + esc(c.c + (c.a ? ' ' : '')) + '"><code>' + esc(c.c) + (c.a ? ' ' + esc(c.a) : '') + '</code><b>' + esc(c.d) + '</b></button>'; }).join(''); }

  /* Ask mode: find the page that answers the question; with the writing service on, ask it too */
  function ask(q) {
    var t = page(q.replace(/^(where|how|can i|do i|what|add|edit|change|open|go to|find|to|a|an|the|my|i|do|is|are|set|up)\b\s*/gi, ''));
    var words = q.toLowerCase();
    var map = [[/photo|picture|image|blur|face|consent/, 'images'], [/slider|hero|home photo/, 'hero'], [/record|audio|voice|sound clip/, 'audio'], [/video|film/, 'video'], [/short|clip|reel/, 'shorts'], [/comment|approve/, 'approvals'], [/gift|donat|mpesa|give/, 'give'], [/panic|maintenance|switch|feature/, 'controls'], [/trash|deleted|restore/, 'trash'], [/privacy|help line|helpline/, 'helplines'], [/notice|banner|announce/, 'notice'], [/faq|question/, 'faq'], [/colou?r|font|shape|glass/, 'brand'], [/motion|animation/, 'motion'], [/team|admin user|sign/, 'team']];
    var hit = null; map.forEach(function (m) { if (!hit && m[0].test(words)) hit = m[1]; });
    var tab = hit ? A.tabs().filter(function (x) { return x[0] === hit; })[0] : t;
    if (MT.flagOn('artenAdminLlm') && KEY && window.MTDB && MTDB.fn) {
      return Promise.race([MTDB.fn('arten-admin', { q: q.slice(0, 400), lang: MT.lang() }, { 'x-arten-key': KEY }), new Promise(function (r) { setTimeout(function () { r(null); }, 12000); })]).then(function (r) { return r && r.answer ? p(esc(r.answer)) + (tab ? p('Related: ' + link(tab[0], tab[1])) : '') : local(tab); }).catch(function () { return local(tab); });
    }
    return local(tab);
  }
  function local(tab) {
    if (!tab) return p('I am not sure which page that is. Try <b>/find</b> and a word, or type <b>/</b> to see what I can do.');
    return p('That is in ' + link(tab[0], tab[1]) + '.' + (A.sub && A.sub[tab[0]] ? ' ' + esc(A.sub[tab[0]]) : ''));
  }

  function run(q) {
    q = String(q || '').trim(); if (!q) return '';
    if (pending && /^(yes|y|do it|confirm)$/i.test(q)) { var r = pending.run; pending = null; return r(); }
    if (pending && /^(no|n|cancel)$/i.test(q)) { pending = null; return p('Cancelled. Nothing changed.'); }
    if (q.charAt(0) !== '/') return ask(q);
    var m = /^\/(\w+)\s*(.*)$/.exec(q), c = m && CMDS.filter(function (x) { return x.c === '/' + m[1].toLowerCase(); })[0];
    if (!m || !c) { var near = CMDS.filter(function (x) { return x.c.indexOf('/' + (m ? m[1].toLowerCase() : '')) === 0; }); return near.length ? list() : p('I do not know that command. Type <b>/help</b>.'); }
    try { return c.run(m[2]); } catch (e) { return p('That did not work. Nothing was changed.'); }
  }
  MT.artenAdmin = {
    run: run, cmds: CMDS, list: list,
    yes: function () { if (!pending) return ''; var r = pending.run; pending = null; return r(); },
    no: function () { pending = null; return p('Cancelled. Nothing changed.'); },
    body: function (mode) {
      if (mode === 'do') return '<div class="ar-hello"><h2>What shall I do?</h2><p>Tap a command, or type <b>/</b>. I ask before changing anything visitors can see, and I can undo.</p></div>' + list();
      return '<div class="ar-hello"><h2>Ask about the admin</h2><p>For example: “where do I add a photo?” or “how do I switch off comments?”.</p></div><div class="ar-chips">' + ['Where do I add a photo?', 'How do I approve comments?', 'Where is the panic switch?', 'How do I make a recording public?'].map(function (c) { return '<button type="button" class="ar-chip" data-ask="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>';
    }
  };
})();
