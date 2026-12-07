/* Miale ya Tumaini · admin-modules/people.js
   Named people sign-in (OPTIONAL, OFF by default; switch it on under Settings > Admin > People & sign-in).
   - "Who is signing in?": the person taps their own name, then types a simple password (an eye shows or hides it).
   - The first person to register becomes the owner and can add, reset and remove the others. Owner only.
   - The device remembers who signed in (30 days) and every Activity log line then shows who made the change.
   - Everything runs through the security-definer functions in supabase/migrations/2026-12-08_named-people.sql.
     Passwords are bcrypt hashes in a table the public key cannot read. Names are the only thing the gate lists.
   HONEST LIMIT: while app_config.dev_open_admin / config.js devOpenAdmin is on (testing), this tells the team WHO made a change; it is
   not a lock, because the admin is deliberately open. It becomes a second step on top of the main sign-in when that is switched on.
   The dev switch, the main sign-in and its checklist are not touched here. */
(function () {
  'use strict';
  var MT = window.MT, A = MT && MT.adm; if (!A || !A.addPage) return;
  var $ = MT.$, $$ = MT.$$, esc = MT.esc, LS = MT.LS, box = A.panelBox, ic = A.ic;
  var KEY = 'mt-staff', DAYS = 30 * 864e5;
  var EYE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var EYEOFF = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18"/><path d="M10.6 5.1A10.4 10.4 0 0 1 12 5c6.4 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6A17 17 0 0 0 2 12s3.6 7 10 7a10 10 0 0 0 4.4-1"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';
  A.P2 = A.P2 || {};
  A.P2.people = '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.5-3.6 3-5.5 6-5.5s5.5 1.9 6 5.5"/><path d="M16 5.2a3 3 0 0 1 0 5.6M17.5 14.8c2 .6 3.2 2.3 3.5 5.2"/>';
  A.P2.mypass = '<rect x="5" y="11" width="14" height="9" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>';

  function S() { return MT.S(); }
  function on() { return !!(S().flags && S().flags.people === true); }
  function db() { return window.MTDB && MTDB.on ? MTDB : null; }
  function me() { try { var m = JSON.parse(LS.get(KEY) || 'null'); return m && m.token && (!m.exp || m.exp > Date.now()) ? m : null; } catch (e) { return null; } }
  function remember(r, keep) {
    var m = { token: r.token, id: r.id, name: r.name, role: r.role, exp: Date.now() + DAYS };
    if (keep === false) { try { sessionStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {} LS.set(KEY, JSON.stringify(m)); } else LS.set(KEY, JSON.stringify(m));
    return m;
  }
  function forget() { try { sessionStorage.removeItem(KEY); } catch (e) {} try { localStorage.removeItem(KEY); } catch (e) {} }
  function say(e) { var m = String((e && (e.message || e)) || ''); return /locked/.test(m) ? 'Too many tries. Wait 10 minutes, or ask the owner to reset your password.' : /bad_login|bad_old/.test(m) ? (/bad_old/.test(m) ? 'The current password is not right.' : 'That password is not right.') : /name_taken/.test(m) ? 'Someone already has that name.' : /pass_short/.test(m) ? 'Use at least 6 characters.' : /name_short/.test(m) ? 'Type a name (at least 2 letters).' : /owner_only/.test(m) ? 'Only the owner can do that.' : /already_set_up/.test(m) ? 'Someone has already set this up. Reload the page.' : /not_yourself/.test(m) ? 'You cannot remove yourself.' : 'Could not reach the server. Check the connection and try again.'; }

  /* ---------- password rules, deliberately simple ---------- */
  var COMMON = /^(123456|1234567|12345678|password|qwerty|abc123|111111|000000|miale|tumaini|admin|letmein)/i;
  function checks(pw, name) {
    var n = String(name || '').trim().toLowerCase();
    return [
      { ok: pw.length >= 6, must: true, t: 'At least 6 characters' },
      { ok: !!pw && !COMMON.test(pw) && !(n && pw.toLowerCase().indexOf(n) >= 0), must: true, t: 'Not a common word and not your name' },
      { ok: pw.length >= 8, t: '8 or more is better' },
      { ok: /[a-z]/i.test(pw) && /\d/.test(pw), t: 'A mix of letters and numbers' }
    ];
  }
  function strength(pw, name) { var c = checks(pw, name); if (!c[0].ok || !c[1].ok) return pw ? 1 : 0; return 2 + (c[2].ok ? 1 : 0) + (c[3].ok ? 1 : 0); }
  function pwField(id, label, o) {
    o = o || {};
    return '<div class="pfield"><label for="' + id + '">' + esc(label) + '</label><div class="pw"><input class="in" id="' + id + '" type="password" autocomplete="' + (o.cur ? 'current-password' : 'new-password') + '" spellcheck="false" autocapitalize="off"' + (o.live ? ' data-pw-live="' + o.live + '"' : '') + '>' +
      '<button type="button" class="pw-eye" data-pw-eye="' + id + '" aria-label="Show password" aria-pressed="false">' + EYE + '</button></div></div>';
  }
  function meter(id) { return '<div class="pmeter" id="' + id + '-m" aria-live="polite"><div class="bars"><i></i><i></i><i></i><i></i></div><span class="lbl"></span></div><ul class="pchecks" id="' + id + '-c"></ul>'; }
  function paintMeter(id, name) {
    var inp = document.getElementById(id), m = document.getElementById(id + '-m'), c = document.getElementById(id + '-c'); if (!inp || !m || !c) return;
    var pw = inp.value, s = strength(pw, name), ck = checks(pw, name);
    m.dataset.s = s; m.querySelector('.lbl').textContent = !pw ? '' : ['', 'Too weak', 'OK', 'Good', 'Strong'][s];
    c.innerHTML = ck.map(function (x) { return '<li class="' + (x.ok ? 'ok' : x.must ? 'must' : '') + '"><b aria-hidden="true">' + (x.ok ? '✓' : x.must ? '•' : '○') + '</b>' + esc(x.t) + '</li>'; }).join('');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-pw-eye]'); if (!b) return;
    var i = document.getElementById(b.dataset.pwEye); if (!i) return;
    var show = i.type === 'password'; i.type = show ? 'text' : 'password'; b.innerHTML = show ? EYEOFF : EYE; b.setAttribute('aria-pressed', show ? 'true' : 'false'); b.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
  });
  document.addEventListener('input', function (e) { var t = e.target; if (t && t.dataset && t.dataset.pwLive) paintMeter(t.id, (document.getElementById(t.dataset.pwLive) || {}).value); });

  /* ---------- the gate: "Who is signing in?" ---------- */
  var gateOpen = false;
  function gate(done) {
    var d = db(); if (!d || !on()) { done && done(); return; }
    var m = me(); if (!m) { try { var ss = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (ss) { LS.set(KEY, JSON.stringify(ss)); m = ss; } } catch (e) {} }
    var finish = function () { chip(); done && done(); };
    if (m) { d.rpc('staff_me', { p_token: m.token }).then(function (r) { if (r) { m.role = r.role; m.name = r.name; LS.set(KEY, JSON.stringify(m)); finish(); } else { forget(); show(done); } }, function () { finish(); }); return; }
    show(done);
  }
  function show(done) {
    if (gateOpen) return; gateOpen = true;
    var d = db(), g = document.createElement('div'); g.id = 'pgate'; g.className = 'pgate'; g.setAttribute('role', 'dialog'); g.setAttribute('aria-modal', 'true'); g.setAttribute('aria-labelledby', 'pgt');
    document.body.appendChild(g);
    function close(r, keep) { remember(r, keep); g.classList.add('out'); setTimeout(function () { g.remove(); gateOpen = false; chip(); MT.logAct && MT.logAct('Signed in'); done && done(); }, 220); }
    function head(t, s) { return '<div class="pg-brand"><img src="' + esc(MT.imgUrl(S().slots.logo, 'icons/logo.png')) + '" alt=""><span>' + esc(MT.get('brand').name) + '</span></div><h1 id="pgt">' + esc(t) + '</h1><p class="pg-sub">' + esc(s) + '</p>'; }
    function msg(t) { var e = $('#pgm', g); if (e) { e.textContent = t || ''; e.hidden = !t; if (t) { MT.toast && MT.toast(t, 'err'); } } }
    function loading() { g.innerHTML = '<div class="pg-card">' + head('One moment', 'Checking who can sign in…') + '</div>'; }
    function pick(st) {
      if (!st.count) return setup();
      g.innerHTML = '<div class="pg-card">' + head('Who is signing in?', 'Tap your name.') + '<div class="pg-people">' + st.people.map(function (p) {
        return '<button type="button" class="pg-p" data-pg-who="' + esc(p.id) + '" data-n="' + esc(p.name) + '"><span class="av" aria-hidden="true">' + esc(p.name.trim().charAt(0).toUpperCase()) + '</span><span class="nm">' + esc(p.name) + '</span><span class="rl">' + (p.role === 'owner' ? 'Owner' : 'Editor') + '</span></button>'; }).join('') + '</div>' +
        '<p class="pg-fine">Forgot your password? Ask the owner to reset it. The Activity log will show your name next to what you change.</p></div>';
      $$('[data-pg-who]', g).forEach(function (b) { b.onclick = function () { pass(b.dataset.pgWho, b.dataset.n); }; });
      var f = $('[data-pg-who]', g); if (f) f.focus();
    }
    function pass(id, name) {
      g.innerHTML = '<div class="pg-card">' + head('Hello, ' + name, 'Type your password.') + '<form id="pgf" novalidate>' + pwField('pgp', 'Password', { cur: 1 }) +
        '<label class="tog pg-keep"><input type="checkbox" id="pgk" checked><span>Remember me on this device</span></label><p class="err" id="pgm" role="alert" hidden></p>' +
        '<div class="pg-row"><button type="button" class="btn btn-ghost" id="pgb">Not me</button><button type="submit" class="btn btn-p" id="pgs">Sign in</button></div></form></div>';
      var p = $('#pgp', g); p.focus();
      $('#pgb', g).onclick = function () { loading(); d.rpc('staff_state').then(pick, function () { msg(say()); }); };
      $('#pgf', g).onsubmit = function (e) {
        e.preventDefault(); if (!p.value) { msg('Type your password.'); return; }
        $('#pgs', g).disabled = true;
        d.rpc('staff_login', { p_id: id, p_pass: p.value }).then(function (r) {
          $('#pgs', g).disabled = false;
          if (r && r.token) close(r, $('#pgk', g).checked); else { msg(say(r && r.error || 'bad_login')); p.value = ''; p.focus(); }
        }, function (er) { $('#pgs', g).disabled = false; msg(say(er)); });
      };
    }
    function setup() {
      g.innerHTML = '<div class="pg-card">' + head('Welcome. Set up the first person.', 'This person becomes the owner and can add the rest of the team afterwards.') + '<form id="pgf" novalidate>' +
        '<div class="pfield"><label for="pgn">Your name</label><input class="in" id="pgn" autocomplete="given-name" maxlength="40"></div>' + pwField('pgp', 'Choose a password', { live: 'pgn' }) + meter('pgp') + pwField('pgq', 'Type it again') +
        '<p class="err" id="pgm" role="alert" hidden></p><div class="pg-row"><button type="submit" class="btn btn-p" id="pgs">Create and sign in</button></div></form></div>';
      paintMeter('pgp', ''); $('#pgn', g).focus();
      $('#pgf', g).onsubmit = function (e) {
        e.preventDefault(); var n = $('#pgn', g).value.trim(), a = $('#pgp', g).value, b = $('#pgq', g).value, c = checks(a, n);
        if (n.length < 2) { msg('Type your name.'); return; } if (!c[0].ok || !c[1].ok) { msg('Choose a stronger password. See the checks above.'); return; } if (a !== b) { msg('The two passwords are different.'); return; }
        $('#pgs', g).disabled = true;
        d.rpc('staff_register_first', { p_name: n, p_pass: a }).then(function (r) { close(r, true); }, function (er) { $('#pgs', g).disabled = false; msg(say(er)); });
      };
    }
    loading();
    d.rpc('staff_state').then(pick, function () { g.remove(); gateOpen = false; MT.banner && MT.banner({ kind: 'err', title: 'Could not check who can sign in', body: 'The People module is on but the database did not answer. Carrying on without it for now.' }); done && done(); });
  }

  /* ---------- the "signed in as" chip ---------- */
  function chip() {
    var el = $('#pchip'), m = me();
    if (!on() || !m || !db()) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'pchip'; el.className = 'pchip'; var sh = $('#admin'); if (!sh) return; sh.appendChild(el); }
    el.innerHTML = '<span class="av" aria-hidden="true">' + esc(m.name.charAt(0).toUpperCase()) + '</span><span class="who"><small>Signed in as</small><b>' + esc(m.name) + '</b></span><button type="button" class="pc-b" data-pc="switch">Switch</button><button type="button" class="pc-b" data-pc="out">Sign out</button>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-pc]'); if (!b) return;
    var m = me(); if (m && db()) db().rpc('staff_logout', { p_token: m.token }).catch(function () {});
    forget(); var c = $('#pchip'); if (c) c.remove(); MT.logAct && MT.logAct('Signed out');
    gate(function () { A.panel && A.panel(location.hash.split('/')[2] || 'overview'); });
  });

  /* every Activity line is also written to the private staff_activity table, so who-did-what survives clearing the browser */
  var origLog = MT.logAct;
  MT.logAct = function (what) {
    origLog && origLog(what);
    var m = me(); if (m && on() && db() && MT.adminOn()) db().rpc('staff_log', { p_token: m.token, p_what: String(what).slice(0, 300) }).catch(function () {});
  };
  MT.staff = { me: me, on: on, gate: gate, checks: checks, strength: strength };

  /* run the gate whenever the admin opens */
  var enter = MT.enterAdmin;
  MT.enterAdmin = function () { var args = arguments, self = this; enter.apply(self, args); if (on() && db() && !me()) gate(function () { A.panel && A.panel(location.hash.split('/')[2] || 'overview'); }); else chip(); };
  MT.on('flags', function (k) { if (k === 'people') { if (!on()) { var c = $('#pchip'); if (c) c.remove(); } else if (/^#\/admin/.test(location.hash)) gate(function () { A.panel && A.panel('people'); }); } });

  /* ---------- pages ---------- */
  function peopleHtml() {
    var connected = !!db(), m = me();
    var sw = '<div class="pstatus ' + (on() ? 'on' : '') + '"><label class="tog"><input type="checkbox" data-ppl-flag ' + (on() ? 'checked' : '') + (connected ? '' : ' disabled') + '><span>Ask who is signing in</span></label>' +
      '<p class="muted" style="margin:6px 0 0">' + (on() ? 'On. Anyone opening the admin taps their name and types their own password.' : 'Off. Everyone just gets in, as before. Switch it on when your team is ready.') + '</p>' +
      (connected ? '' : '<p class="err">The database is not connected on this device, so this needs a connection.</p>') + '</div>';
    var how = '<ol class="pplsteps"><li><b>Switch it on.</b> The first person to type a name and password becomes the owner.</li><li><b>Add the team.</b> Owners add each person with a simple password. People can change it later under “My password”.</li><li><b>See who did what.</b> Every change in the Activity log carries the name of the person who made it.</li></ol>' +
      '<p class="muted"><b>Honest note:</b> while the admin is deliberately open for testing, this shows <i>who</i> made a change but does not stop anyone. It becomes a real second step once the main sign-in is switched on.</p>';
    var list = '<div id="pplList" class="pplList"><p class="muted">' + (on() && connected ? 'Loading people…' : 'Switch the module on to manage people.') + '</p></div>';
    var add = (m && m.role === 'owner') ? '<form id="pplAdd" class="pplAdd" novalidate><h4>Add a person</h4><div class="pfield"><label for="pan">Name</label><input class="in" id="pan" maxlength="40" autocomplete="off"></div>' + pwField('pap', 'Their password', { live: 'pan' }) + meter('pap') +
      '<div class="pfield"><label for="par">Role</label><select class="in" id="par"><option value="editor">Editor</option><option value="owner">Owner (can add and remove people)</option></select></div><p class="err" id="pplm" role="alert" hidden></p><button class="btn btn-p btn-sm" type="submit">Add person</button></form>' : '';
    var act = (m && m.role === 'owner') ? '<h4 style="margin:18px 0 8px">Recent activity by person</h4><div id="pplAct" class="pplAct"><p class="muted">Loading…</p></div>' : '';
    return box('Named sign-in', sw + how, 'Optional. Off by default.') + box('People', list + add) + (act ? box('Activity by person', act, 'Kept for 180 days in a private table. Only an owner can read it.') : '');
  }
  function fillPeople() {
    var d = db(), m = me(), el = $('#pplList'); if (!d || !on() || !el) return;
    d.rpc('staff_state').then(function (st) {
      el = $('#pplList'); if (!el) return;
      if (!st.count) { el.innerHTML = '<p class="muted">Nobody is registered yet. Open the admin again to set up the first person.</p>'; return; }
      var owner = m && m.role === 'owner';
      el.innerHTML = st.people.map(function (p) {
        return '<div class="pplrow"><span class="av" aria-hidden="true">' + esc(p.name.charAt(0).toUpperCase()) + '</span><span class="nm"><b>' + esc(p.name) + '</b><small>' + (p.role === 'owner' ? 'Owner' : 'Editor') + (m && m.id === p.id ? ' · you' : '') + '</small></span>' +
          (owner && (!m || m.id !== p.id) ? '<button class="btn btn-sm btn-ghost" data-ppl-reset="' + esc(p.id) + '" data-n="' + esc(p.name) + '">Reset password</button><button class="btn btn-sm btn-ghost" data-ppl-del="' + esc(p.id) + '" data-n="' + esc(p.name) + '">Remove</button>' : '') + '</div>'; }).join('');
    }, function () { if (el) el.innerHTML = '<p class="err">Could not load the people list.</p>'; });
    if (m && m.role === 'owner') d.rpc('staff_activity_list', { p_token: m.token }).then(function (rows) {
      var a = $('#pplAct'); if (!a) return;
      a.innerHTML = rows.length ? '<ul class="pplLog">' + rows.slice(0, 60).map(function (r) { return '<li><b>' + esc(r.who) + '</b> ' + esc(r.what) + '<small>' + esc(new Date(r.at).toLocaleString('en-KE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })) + '</small></li>'; }).join('') + '</ul>' : '<p class="muted">Nothing yet.</p>';
    }, function () { var a = $('#pplAct'); if (a) a.innerHTML = '<p class="muted">Not available.</p>'; });
  }
  function mypassHtml() {
    var m = me();
    if (!on() || !m) return box('My password', '<p class="muted">Named sign-in is off, or you are not signed in as a person. Switch it on under <a href="#/admin/people">People & sign-in</a>.</p>');
    return box('My password', '<form id="myPass" class="pgform" novalidate><p class="muted">Signed in as <b>' + esc(m.name) + '</b>. Choose something you will remember and others will not guess.</p>' + pwField('mpo', 'Current password', { cur: 1 }) + pwField('mpn', 'New password', { live: '_me' }) + meter('mpn') + pwField('mpr', 'New password again') +
      '<p class="err" id="mpm" role="alert" hidden></p><button class="btn btn-p btn-sm" type="submit">Change password</button></form>');
  }
  A.addPage('people', 'People & sign-in', A.P2.people, { sub: 'Ask who is signing in, add your team, and see who made each change.', html: peopleHtml });
  A.addPage('mypass', 'My password', A.P2.mypass, { sub: 'Change your own password.', html: mypassHtml });
  MT.on('admin:panel', function (tab) {
    if (tab === 'people') { fillPeople(); paintMeter('pap', ''); }
    if (tab === 'mypass') { paintMeter('mpn', (me() || {}).name); }
    chip();
  });

  document.addEventListener('change', function (e) {
    var el = e.target; if (!el.dataset || el.dataset.pplFlag === undefined) return;
    if (el.checked && !confirm('Ask each person who they are when they open the admin? The first person to sign in becomes the owner.')) { el.checked = false; return; }
    MT.setFlag('people', el.checked ? true : undefined, 'Named sign-in'); MT.toast(el.checked ? 'On' : 'Off', 'ok'); A.panel('people');
  });
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f || !f.id) return;
    var d = db(), m = me(); if (!d || !m) return;
    var err = function (id, t) { var x = document.getElementById(id); if (x) { x.textContent = t; x.hidden = !t; } if (t && MT.toast) MT.toast(t, 'err'); };
    if (f.id === 'pplAdd') {
      e.preventDefault(); var n = $('#pan').value.trim(), p = $('#pap').value, c = checks(p, n);
      if (n.length < 2) return err('pplm', 'Type their name.'); if (!c[0].ok || !c[1].ok) return err('pplm', 'Choose a stronger password. See the checks.');
      d.rpc('staff_add', { p_token: m.token, p_name: n, p_pass: p, p_role: $('#par').value }).then(function () { MT.logAct('Added ' + n + ' to the sign-in list'); MT.toast('Added ' + n, 'ok'); A.panel('people'); }, function (er) { err('pplm', say(er)); });
    } else if (f.id === 'myPass') {
      e.preventDefault(); var o = $('#mpo').value, a = $('#mpn').value, b = $('#mpr').value, ck = checks(a, m.name);
      if (!o) return err('mpm', 'Type your current password.'); if (!ck[0].ok || !ck[1].ok) return err('mpm', 'Choose a stronger password. See the checks.'); if (a !== b) return err('mpm', 'The two new passwords are different.');
      d.rpc('staff_change_pass', { p_token: m.token, p_old: o, p_new: a }).then(function () { MT.logAct('Changed own password'); MT.toast('Password changed', 'ok'); A.panel('mypass'); }, function (er) { err('mpm', say(er)); });
    }
  }, true);
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ppl-reset],[data-ppl-del]'); if (!b) return; var d = db(), m = me(); if (!d || !m) return;
    if (b.dataset.pplDel) { if (!confirm('Remove ' + b.dataset.n + ' from the sign-in list? They will not be able to sign in.')) return; d.rpc('staff_remove', { p_token: m.token, p_id: b.dataset.pplDel }).then(function () { MT.logAct('Removed ' + b.dataset.n + ' from the sign-in list'); MT.toast('Removed', 'ok'); A.panel('people'); }, function (er) { MT.toast(say(er), 'err'); }); }
    else { var np = prompt('New password for ' + b.dataset.n + ' (at least 6 characters). Tell them privately, and ask them to change it under My password.'); if (np === null) return; d.rpc('staff_reset', { p_token: m.token, p_id: b.dataset.pplReset, p_pass: np }).then(function () { MT.logAct('Reset the password for ' + b.dataset.n); MT.toast('Password reset', 'ok'); }, function (er) { MT.toast(say(er), 'err'); }); }
  });
})();
