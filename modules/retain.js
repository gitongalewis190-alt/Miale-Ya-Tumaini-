/* Miale ya Tumaini · modules/retain.js
   Gentle return-visit features. Everything is stored on the visitor's own device (localStorage); nothing is sent anywhere, nothing is tracked.
   - calm "welcome back" line (second visit onwards, once per session, never a pop-up or an appeal)
   - "continue where you left off": the section the visitor reached last time
   - saved programmes (bookmarks) and per-programme "read" marks
   - related programmes at the end of a programme dialog
   - "give later" reminder: a date kept on the device; shown as a quiet line on the next visit after it is due
   - "What's new" strip fed by the Site notice history (content key newsfeed, written by admin-modules/data.js)
   Not run in the admin or in previews. Every animation is off in Still motion (css/site.css section 15). */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var $ = MT.$, $$ = MT.$$, esc = MT.esc, LS = MT.LS;

  MT.defaults('newsfeed', [], []);
  MT.keyLabel('newsfeed', 'What’s new list');
  MT.strings({
    rt_welcome: 'Welcome back. Take your time.', rt_cont: 'Continue where you left off', rt_close: 'Dismiss', rt_saved: 'Saved programmes',
    rt_save: 'Save', rt_unsave: 'Saved', rt_read: 'Read', rt_savedtag: 'Saved', rt_readn: 'You have read {n} of {m} programmes.', rt_more: 'You may also want to read',
    rt_remind_t: 'Not today?', rt_remind_d: 'We can remind you to give later. The reminder stays on this device. Nothing is sent.',
    rt_r1: 'Tomorrow', rt_r7: 'In a week', rt_r30: 'In a month', rt_rset: 'Reminder set for {d}.', rt_rcancel: 'Cancel reminder',
    rt_due: 'You asked us to remind you about giving. It is here when you are ready.', rt_due_go: 'See how to give',
    rt_new: 'What’s new', rt_none_title: 'this page'
  }, {
    rt_welcome: 'Karibu tena. Chukua muda wako.', rt_cont: 'Endelea ulipoishia', rt_close: 'Funga', rt_saved: 'Programu ulizohifadhi',
    rt_save: 'Hifadhi', rt_unsave: 'Imehifadhiwa', rt_read: 'Imesomwa', rt_savedtag: 'Imehifadhiwa', rt_readn: 'Umesoma programu {n} kati ya {m}.', rt_more: 'Unaweza pia kusoma',
    rt_remind_t: 'Si leo?', rt_remind_d: 'Tunaweza kukukumbusha kutoa baadaye. Ukumbusho unabaki kwenye kifaa hiki. Hakuna kinachotumwa.',
    rt_r1: 'Kesho', rt_r7: 'Baada ya wiki', rt_r30: 'Baada ya mwezi', rt_rset: 'Ukumbusho umewekwa kwa {d}.', rt_rcancel: 'Ghairi ukumbusho',
    rt_due: 'Uliomba tukukumbushe kuhusu kutoa. Iko hapa ukiwa tayari.', rt_due_go: 'Angalia jinsi ya kutoa',
    rt_new: 'Mapya', rt_none_title: 'ukurasa huu'
  });

  var off = MT.IS_PREVIEW || MT.adminOn();
  function j(k, d) { return MT.jget(k, d); }
  function put(k, v) { LS.set(k, JSON.stringify(v)); }
  function T(k, o) { var s = MT.sec(k); if (o) Object.keys(o).forEach(function (x) { s = s.replace('{' + x + '}', o[x]); }); return s; }
  function fmtDate(t) { return new Date(t).toLocaleDateString(MT.lang() === 'sw' ? 'sw-KE' : 'en-KE', { day: 'numeric', month: 'long' }); }
  function nProg() { return (MT.get('programmes') || []).length; }

  /* ---- visit memory (read once at load, before this visit is written) ---- */
  var prev = { visits: +(LS.get('mt-visits') || 0), last: +(LS.get('mt-lastvisit') || 0), pos: j('mt-pos', null) };
  var firstOfSession = false;
  if (!off) {
    try { if (!sessionStorage.getItem('mt-rv')) { sessionStorage.setItem('mt-rv', '1'); firstOfSession = true; LS.set('mt-visits', String(prev.visits + 1)); } } catch (e) {}
    LS.set('mt-lastvisit', String(Date.now()));
  }
  var closed = false; try { closed = sessionStorage.getItem('mt-retain-x') === '1'; } catch (e) {}

  /* ---- scroll memory: the last section reached (saved a moment after the visitor stops scrolling) ---- */
  var secT;
  function whereNow() {
    var ids = ['programmes', 'impact', 'give', 'gallery', 'voices', 'videos', 'stories', 'how', 'visit', 'faq', 'help', 'share'], best = null;
    ids.forEach(function (id) { var el = document.getElementById(id); if (!el) return; var r = el.getBoundingClientRect(); if (r.top < innerHeight * .45 && r.bottom > innerHeight * .2) best = id; });
    return best;
  }
  if (!off) addEventListener('scroll', function () {
    clearTimeout(secT);
    secT = setTimeout(function () { var id = whereNow(); if (id && scrollY > 500) put('mt-pos', { id: id, t: Date.now() }); }, 600);
  }, { passive: true });

  /* ---- saved and read ---- */
  function saved() { return j('mt-saved', []); }
  function readMap() { return j('mt-read', {}); }
  function toggleSave(i) { var s = saved(), k = s.indexOf(i); if (k >= 0) s.splice(k, 1); else s.push(i); put('mt-saved', s); return k < 0; }
  function markRead(i) { var r = readMap(); if (!r[i]) { r[i] = Date.now(); put('mt-read', r); } }
  function readCount() { var r = readMap(); return Object.keys(r).filter(function (k) { return +k < nProg(); }).length; }

  /* ---- the quiet strip ---- */
  var returning = prev.visits >= 1, welcomeOn = firstOfSession, contOn = firstOfSession;
  function remindDue() { var t = +(LS.get('mt-remind') || 0); return t && t <= Date.now() ? t : 0; }
  function stripHtml() {
    var rows = [];
    if (returning && welcomeOn) rows.push('<p class="rt-title">' + esc(T('rt_welcome')) + '</p>');
    var pos = prev.pos, el = pos && document.getElementById(pos.id);
    if (returning && contOn && el) {
      var h = el.querySelector('h2'), name = h ? h.textContent : T('rt_none_title');
      rows.push('<button type="button" class="rt-go" data-rt-go="' + esc(pos.id) + '"><span class="rt-gt"><small>' + esc(T('rt_cont')) + '</small><b>' + esc(name) + '</b></span><span class="rt-ar" aria-hidden="true">' + (MT.I.arrow || '→') + '</span></button>');
    }
    if (remindDue()) rows.push('<p class="rt-line">' + esc(T('rt_due')) + ' <a class="linkbtn" href="#give" data-rt-clear="1">' + esc(T('rt_due_go')) + '</a></p>');
    var s = saved().filter(function (i) { return (MT.get('programmes') || [])[i]; });
    if (s.length) rows.push('<p class="rt-line"><span class="rt-k">' + esc(T('rt_saved')) + ':</span> ' + s.map(function (i) { return '<button type="button" class="linkbtn" data-rt-open="' + i + '">' + esc(MT.get('programmes')[i].t) + '</button>'; }).join(' · ') + '</p>');
    return rows.join('');
  }
  function drawStrip() {
    if (off) return;
    var box = $('#retain');
    if (!box) { box = document.createElement('aside'); box.id = 'retain'; box.className = 'retain'; box.setAttribute('role', 'region'); box.hidden = true; document.body.appendChild(box); }
    box.setAttribute('aria-label', T('rt_welcome'));
    var html = closed ? '' : stripHtml();
    box.innerHTML = html ? html + '<button type="button" class="ibtn rt-x" data-rt-x="1" aria-label="' + esc(T('rt_close')) + '">' + MT.I.close + '</button>' : '';
    box.hidden = !html; box.classList.remove('out');
    /* it leaves by itself after a while, unless the pointer or keyboard is on it */
    clearTimeout(box._t);
    if (html && !box._bound) { box._bound = 1; ['pointerenter', 'focusin'].forEach(function (ev) { box.addEventListener(ev, function () { clearTimeout(box._t); }); }); }
    if (html) box._t = setTimeout(function () { if (box.matches(':hover') || box.contains(document.activeElement)) return; box.classList.add('out'); setTimeout(function () { box.hidden = true; box.classList.remove('out'); }, 320); }, 14000);
  }

  /* ---- marks on the programme cards ---- */
  function markCards() {
    if (off) return;
    var s = saved(), r = readMap();
    $$('.card[data-p]').forEach(function (c) {
      var i = +c.dataset.p, old = c.querySelector('.pmark'); if (old) old.remove();
      var tag = s.indexOf(i) >= 0 ? 'saved' : r[i] ? 'read' : ''; if (!tag) return;
      var m = document.createElement('span'); m.className = 'pmark'; m.dataset.s = tag; m.textContent = tag === 'saved' ? '★ ' + T('rt_savedtag') : '✓ ' + T('rt_read');
      c.appendChild(m);
    });
  }

  /* ---- programme dialog: save button, progress, related ---- */
  var readT;
  MT.on('dialog:programme', function (a) {
    if (off) return;
    var i = a.i, box = $('#dlgbody'); if (!box) return;
    var acts = box.querySelector('.dlg-acts'), on = saved().indexOf(i) >= 0;
    if (acts) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-ghost btn-sm'; b.id = 'dsave'; b.setAttribute('aria-pressed', on);
      b.textContent = on ? '★ ' + T('rt_unsave') : '☆ ' + T('rt_save');
      b.onclick = function () { var now = toggleSave(i); b.setAttribute('aria-pressed', now); b.textContent = now ? '★ ' + T('rt_unsave') : '☆ ' + T('rt_save'); markCards(); drawStrip(); MT.toast(now ? T('rt_unsave') : T('rt_save') + ' ✕', 'ok'); };
      acts.insertBefore(b, acts.firstChild);
    }
    var all = MT.get('programmes') || [], r = readMap(), others = all.map(function (p, k) { return k; }).filter(function (k) { return k !== i; });
    others.sort(function (x, y) { return (r[x] ? 1 : 0) - (r[y] ? 1 : 0); });
    others = others.slice(0, 2);
    var rel = document.createElement('div'); rel.className = 'dlg-rel';
    rel.innerHTML = '<p class="rt-prog">' + esc(T('rt_readn', { n: readCount(), m: all.length })) + '</p>' +
      (others.length ? '<h3>' + esc(T('rt_more')) + '</h3><div class="rel-list">' + others.map(function (k) { return '<button type="button" class="rel-card" data-rt-open="' + k + '"><b>' + esc(all[k].t) + '</b><span>' + esc(all[k].d) + '</span></button>'; }).join('') + '</div>' : '');
    box.appendChild(rel);
    clearTimeout(readT);
    readT = setTimeout(function () { var d = $('#dlg'); if (d && d.open) { markRead(i); markCards(); var p = rel.querySelector('.rt-prog'); if (p) p.textContent = T('rt_readn', { n: readCount(), m: all.length }); } }, 4000);
  });
  $('#dlg') && $('#dlg').addEventListener('close', function () { clearTimeout(readT); });

  /* ---- what's new (from the Site notice history) ---- */
  MT.slot('after:hero', function () {
    var f = (MT.get('newsfeed') || []).slice(0, 3); if (!f.length) return '';
    return '<section class="wrap whatsnew" aria-label="' + esc(T('rt_new')) + '"><h2>' + esc(T('rt_new')) + '</h2><ul>' + f.map(function (x) {
      var link = /^https?:\/\/|^tel:|^mailto:|^#/.test(x.link || '') ? ' <a href="' + esc(x.link) + '"' + (/^https?:/.test(x.link) ? ' target="_blank" rel="noopener"' : '') + '>' + esc(x.linkText || MT.sec('notice_more')) + '</a>' : '';
      return '<li><time datetime="' + new Date(x.t).toISOString() + '">' + esc(fmtDate(x.t)) + '</time> <span>' + esc(x.text) + link + '</span></li>';
    }).join('') + '</ul></section>';
  }, 5, 'whatsnew');

  /* ---- give later ---- */
  function remindHtml() {
    var t = +(LS.get('mt-remind') || 0), fut = t && t > Date.now();
    return '<section class="wrap remind" id="remind" aria-label="' + esc(T('rt_remind_t')) + '"><div class="card"><div><h3>' + esc(T('rt_remind_t')) + '</h3><p class="muted">' + esc(T('rt_remind_d')) + '</p></div>' +
      '<div class="rm-act">' + (fut ? '<p class="rm-set" role="status">' + esc(T('rt_rset', { d: fmtDate(t) })) + '</p><button type="button" class="btn btn-ghost btn-sm" data-rt-rm="0">' + esc(T('rt_rcancel')) + '</button>' :
        [['1', 'rt_r1'], ['7', 'rt_r7'], ['30', 'rt_r30']].map(function (x) { return '<button type="button" class="btn btn-ghost btn-sm" data-rt-rm="' + x[0] + '">' + esc(T(x[1])) + '</button>'; }).join('')) + '</div></div></section>';
  }
  MT.slot('after:give', function () { return off ? '' : remindHtml(); }, 90, 'remind');

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-rt-go],[data-rt-open],[data-rt-x],[data-rt-rm],[data-rt-clear]'); if (!t) return;
    if (t.dataset.rtX) { closed = true; try { sessionStorage.setItem('mt-retain-x', '1'); } catch (x) {} drawStrip(); }
    else if (t.dataset.rtGo) { var el = document.getElementById(t.dataset.rtGo); if (el) el.scrollIntoView({ behavior: document.documentElement.dataset.motion === 'off' ? 'auto' : 'smooth', block: 'start' }); closed = true; drawStrip(); }
    else if (t.dataset.rtOpen !== undefined) { MT.openDlg(+t.dataset.rtOpen); }
    else if (t.dataset.rtClear) { LS.set('mt-remind', ''); drawStrip(); }
    else if (t.dataset.rtRm !== undefined) {
      var n = +t.dataset.rtRm; LS.set('mt-remind', n ? String(Date.now() + n * 86400000) : '');
      var host = t.closest('#remind'); if (host) { var tmp = document.createElement('div'); tmp.innerHTML = remindHtml(); host.replaceWith(tmp.firstChild); var rs = $('#remind .rm-set'); if (rs) { rs.setAttribute('tabindex', '-1'); rs.focus(); } }
    }
  });

  MT.on('site:rendered', function () { markCards(); drawStrip(); });
})();
