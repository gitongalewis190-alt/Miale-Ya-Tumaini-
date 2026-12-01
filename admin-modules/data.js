/* Miale ya Tumaini · admin-modules/data.js
   Admin > Settings > Admin > Storage & data. Everything here works on this device's data (browser storage) and says so.
   - storage meter (browser quota via navigator.storage.estimate, plus what the site itself keeps)
   - JSON backup import with validation and a preview before anything changes
   - restore points: named copies of the content, kept in IndexedDB (last 20), beyond the in-memory History
   - retention tool: list and delete old events; one-click redaction of phone numbers (personal data, Kenya Data Protection Act 2019)
   - orphaned media finder: photos and recordings that nothing on the site uses
   - What's new list: written automatically when the Site notice changes (public strip in modules/retain.js)
   - backup reminder in "Needs your attention" when the last export is older than 14 days
   Content is only ever written through MT.setG. Database retention is a proposal at the end of supabase/schema.sql. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT || !MT.adm || !MT.adm.addPage) return;
  var A = MT.adm, $ = MT.$, $$ = MT.$$, esc = MT.esc, box = A.panelBox, get = MT.get;
  var DAY = 86400000, PHONE = /(?:\+?254|0)[\s-]?[17]\d{2}[\s-]?\d{3}[\s-]?\d{3}/g;

  A.P2 = A.P2 || {};
  A.P2.storage = '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>';

  /* ---------- shared helpers (also used by records.js) ---------- */
  A.download = function (name, text, type) {
    var a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], { type: type || 'text/plain' }));
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 2000);
  };
  A.bytes = function (n) { return n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : n < 1073741824 ? (n / 1048576).toFixed(1) + ' MB' : (n / 1073741824).toFixed(2) + ' GB'; };
  function ago(t) { var d = Math.floor((Date.now() - t) / DAY); return d <= 0 ? 'today' : d + ' day' + (d === 1 ? '' : 's') + ' ago'; }
  function when(t) { return new Date(t).toLocaleString('en-KE', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  function ls(k, d) { return MT.jget(k, d); }

  /* ---------- What's new list, from the Site notice history ---------- */
  var rawSetG = MT.setG;
  MT.setG = function (k, v) {
    rawSetG(k, v);
    if (k !== 'notice' || !v || !v.on || !v.text) return;
    var feed = (get('newsfeed') || []).slice(), now = Date.now();
    if (feed[0] && feed[0].text === v.text && feed[0].link === (v.link || '') && feed[0].linkText === (v.linkText || '')) return;
    var entry = { t: now, text: v.text, link: v.link || '', linkText: v.linkText || '' };
    if (feed[0] && now - feed[0].t < 90000) feed[0] = entry; else feed.unshift(entry);
    rawSetG('newsfeed', feed.slice(0, 10));
  };

  /* ---------- restore points (IndexedDB, last 20) ---------- */
  var snapDb;
  function snapOpen() {
    if (snapDb) return Promise.resolve(snapDb);
    return new Promise(function (res, rej) {
      try { var r = indexedDB.open('miale-snapshots', 1); r.onupgradeneeded = function () { r.result.createObjectStore('s', { keyPath: 'id' }); }; r.onsuccess = function () { snapDb = r.result; res(snapDb); }; r.onerror = function () { rej(r.error); }; } catch (e) { rej(e); }
    });
  }
  function snapTx(mode, fn) { return snapOpen().then(function (db) { return new Promise(function (res, rej) { var tx = db.transaction('s', mode), st = tx.objectStore('s'), out = fn(st); tx.oncomplete = function () { res(out && out.result !== undefined ? out.result : undefined); }; tx.onerror = function () { rej(tx.error); }; }); }); }
  function snapList() { return snapTx('readonly', function (st) { return st.getAll(); }).then(function (l) { return (l || []).sort(function (a, b) { return b.t - a.t; }); }); }
  function snapSave(name) {
    var rec = { id: MT.uid ? 's' + MT.uid().toString(36) + Math.random().toString(36).slice(2, 6) : 's' + Date.now(), name: String(name || 'Restore point').slice(0, 60), t: Date.now(), c: JSON.parse(JSON.stringify(MT.S().c)) };
    return snapTx('readwrite', function (st) { return st.put(rec); }).then(snapList).then(function (l) {
      var old = l.slice(20); if (!old.length) return rec;
      return snapTx('readwrite', function (st) { old.forEach(function (o) { st.delete(o.id); }); }).then(function () { return rec; });
    });
  }
  function snapDel(id) { return snapTx('readwrite', function (st) { return st.delete(id); }); }
  /* write a content object back, key by key, through MT.setG (so History and the Activity log record it). Returns the number of keys changed. */
  function applyContent(c) {
    var was = MT.lang(), n = 0;
    ['en', 'sw'].forEach(function (l) {
      if (!c || !c[l] || typeof c[l] !== 'object') return;
      MT.setLang(l);
      Object.keys(c[l]).forEach(function (k) { if (JSON.stringify(MT.S().c[l][k]) !== JSON.stringify(c[l][k])) { MT.setG(k, JSON.parse(JSON.stringify(c[l][k]))); n++; } });
    });
    MT.setLang(was);
    return n;
  }
  A.snapshot = snapSave;

  /* ---------- import validation ---------- */
  function validate(o) {
    var errs = [], warn = [], info = {};
    if (!o || typeof o !== 'object' || Array.isArray(o)) return { errs: ['This is not a Miale export file.'], warn: warn, info: info };
    if (o.site && o.site !== 'Miale ya Tumaini') errs.push('The file says it is from "' + String(o.site).slice(0, 40) + '", not Miale ya Tumaini.');
    if (!o.site) warn.push('The file does not name the site it came from.');
    var c = o.content && o.content.c;
    if (!c || typeof c.en !== 'object' || typeof c.sw !== 'object') errs.push('No English and Kiswahili content found in the file.');
    else {
      info.keys = 0; info.changed = 0; var cur = MT.S().c;
      ['en', 'sw'].forEach(function (l) { Object.keys(c[l]).forEach(function (k) { info.keys++; if (JSON.stringify(cur[l][k]) !== JSON.stringify(c[l][k])) info.changed++; }); });
    }
    var have = {}; ls('mt-comments', []).forEach(function (x) { have[x.id] = 1; });
    info.comments = Array.isArray(o.comments) ? o.comments.filter(function (x) { return x && typeof x === 'object' && typeof x.id === 'string' && typeof x.m === 'string'; }) : [];
    if (Array.isArray(o.comments) && info.comments.length !== o.comments.length) warn.push((o.comments.length - info.comments.length) + ' comment(s) are malformed and will be skipped.');
    info.newComments = info.comments.filter(function (x) { return !have[x.id]; });
    var sig = function (e) { return e.t + '|' + e.k + '|' + e.d; }, haveE = {}; ls('mt-events', []).forEach(function (e) { haveE[sig(e)] = 1; });
    info.events = Array.isArray(o.events) ? o.events.filter(function (e) { return e && typeof e.t === 'number' && typeof e.k === 'string'; }) : [];
    info.newEvents = info.events.filter(function (e) { return !haveE[sig(e)]; });
    var haveV = {}; ls('mt-visit-log', []).forEach(function (v) { haveV[JSON.stringify(v)] = 1; });
    info.visits = Array.isArray(o.visits) ? o.visits.filter(function (v) { return v && (typeof v === 'number' || typeof v.t === 'number'); }) : [];
    info.newVisits = info.visits.filter(function (v) { return !haveV[JSON.stringify(v)]; });
    info.media = Array.isArray(o.media) ? o.media.length : 0;
    if (info.media) warn.push('The file lists ' + info.media + ' photo/recording entries. Their files are not in the backup, so they cannot be restored from it.');
    warn.push('Colours, looks and photo placement are not imported; only the written content is.');
    info.exported = o.exported;
    return { errs: errs, warn: warn, info: info };
  }
  var pending = null;

  /* ---------- storage meter ---------- */
  function lsBytes() { var n = 0; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); n += (k.length + (localStorage.getItem(k) || '').length) * 2; } } catch (e) {} return n; }
  function drawMeter() {
    var host = $('#stoMeter'); if (!host) return;
    var media = MT.MEDIA().reduce(function (a, m) { return a + (m.blob ? m.blob.size : 0); }, 0), mine = lsBytes();
    var rows = '<tr><td>Text, settings and logs (localStorage)</td><td><b>' + A.bytes(mine) + '</b></td></tr><tr><td>Photos and recordings on this device</td><td><b>' + A.bytes(media) + '</b></td></tr>';
    if (!(navigator.storage && navigator.storage.estimate)) { host.innerHTML = '<p class="muted">This browser cannot report its storage quota. The site is using about ' + A.bytes(mine + media) + '.</p><table class="datatable"><tbody>' + rows + '</tbody></table>'; return; }
    navigator.storage.estimate().then(function (e) {
      var pct = e.quota ? Math.min(100, (e.usage || 0) / e.quota * 100) : 0;
      var persisted = navigator.storage.persisted ? navigator.storage.persisted() : Promise.resolve(false);
      persisted.then(function (p) {
        host.innerHTML = '<p style="margin:0"><b>' + A.bytes(e.usage || 0) + '</b> used of about ' + A.bytes(e.quota || 0) + ' the browser allows (' + pct.toFixed(pct < 1 ? 2 : 0) + '%).</p>' +
          '<div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(pct) + '" aria-label="Browser storage used"><i style="width:' + Math.max(1, pct) + '%;' + (pct > 80 ? 'background:#B42318' : '') + '"></i></div>' +
          '<table class="datatable"><tbody>' + rows + '</tbody></table>' +
          (pct > 80 ? '<p class="muted" style="color:#B42318">Storage is nearly full. Export a backup, then delete unused media below.</p>' : '') +
          '<p class="muted">' + (p ? 'The browser has agreed to keep this data.' : 'The browser may clear this data if the device runs short of space.') + '</p>' +
          (p || !navigator.storage.persist ? '' : '<div><button type="button" class="btn btn-sm btn-ghost" id="stoPersist">Ask the browser to keep it</button></div>');
        var b = $('#stoPersist'); if (b) b.onclick = function () { navigator.storage.persist().then(function (ok) { MT.toast(ok ? 'The browser will keep this data' : 'The browser declined', ok ? 'ok' : 'err'); drawMeter(); }); };
      });
    });
  }

  /* ---------- restore points ---------- */
  function drawSnaps() {
    var host = $('#stoSnaps'); if (!host) return;
    snapList().then(function (l) {
      host.innerHTML = l.length ? '<div class="inbox">' + l.map(function (s) {
        var keys = Object.keys(s.c.en || {}).length + Object.keys(s.c.sw || {}).length;
        return '<article class="note-row"><span class="nb">' + A.ic(A.P2.storage) + '</span><div><b>' + esc(s.name) + '</b><small>' + esc(when(s.t)) + ' · ' + keys + ' content blocks</small></div><div class="item-a">' +
          '<button type="button" class="btn btn-sm btn-ghost" data-snap-r="' + esc(s.id) + '">Restore</button><button type="button" class="btn btn-sm btn-danger" data-snap-d="' + esc(s.id) + '" aria-label="Delete ' + esc(s.name) + '">Delete</button></div></article>';
      }).join('') + '</div>' : '<p class="muted" style="margin:0">No restore points yet. Save one before a big change.</p>';
    }, function () { host.innerHTML = '<p class="muted">Restore points need IndexedDB, which this browser has switched off.</p>'; });
  }

  /* ---------- retention ---------- */
  function retDays() { var v = +($('#retDays') || {}).value; return v > 0 ? v : 365; }
  function drawRet() {
    var host = $('#retOut'); if (!host) return;
    var cut = Date.now() - retDays() * DAY, ev = ls('mt-events', []), old = ev.filter(function (e) { return e.t < cut; });
    var withPhone = ev.filter(function (e) { return e.k === 'donate' && PHONE.test(e.d || '') && !(PHONE.lastIndex = 0); }).length;
    var oldPhone = old.filter(function (e) { PHONE.lastIndex = 0; return PHONE.test(e.d || ''); }).length;
    host.innerHTML = '<p style="margin:0"><b>' + old.length + '</b> of ' + ev.length + ' events on this device are older than ' + retDays() + ' days (' + oldPhone + ' with a phone number). ' + withPhone + ' gift report(s) in total contain a phone number.</p>' +
      (old.length ? '<div class="inbox" style="margin-top:10px">' + old.slice(0, 8).map(function (e) { return '<article class="note-row"><span class="nb">' + A.ic(A.P.inbox) + '</span><div><b>' + esc(e.k) + '</b><small>' + esc(String(e.d || '').replace(PHONE, '[phone]')) + '</small></div><time>' + esc(when(e.t)) + '</time></article>'; }).join('') + (old.length > 8 ? '<p class="muted">… and ' + (old.length - 8) + ' more.</p>' : '') + '</div>' : '') +
      '<div class="dlg-acts"><button type="button" class="btn btn-sm btn-danger" data-ret="purge"' + (old.length ? '' : ' disabled') + '>Delete ' + old.length + ' old event' + (old.length === 1 ? '' : 's') + '</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-ret="redact-old"' + (oldPhone ? '' : ' disabled') + '>Remove phone numbers from the old ones</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-ret="redact-all"' + (withPhone ? '' : ' disabled') + '>Remove all phone numbers now</button></div>';
  }
  function retAct(kind) {
    var cut = Date.now() - retDays() * DAY, ev = ls('mt-events', []), n = 0;
    if (kind === 'purge') { var keep = ev.filter(function (e) { return e.t >= cut; }); n = ev.length - keep.length; ev = keep; }
    else ev = ev.map(function (e) {
      if (kind === 'redact-old' && e.t >= cut) return e;
      PHONE.lastIndex = 0; if (!PHONE.test(e.d || '')) return e; n++;
      var c = Object.assign({}, e); c.d = String(e.d).replace(PHONE, '[phone removed]'); return c;
    });
    MT.LS.set('mt-events', JSON.stringify(ev));
    var log = MT.S().log = MT.S().log || []; log.unshift({ t: Date.now(), what: (kind === 'purge' ? 'Deleted ' + n + ' old events' : 'Removed phone numbers from ' + n + ' events') }); log.length = Math.min(log.length, 100); MT.saveS();
    MT.toast(n + (kind === 'purge' ? ' events deleted' : ' phone numbers removed'), 'ok'); drawRet();
  }

  /* ---------- orphaned media ---------- */
  function orphans() {
    var used = JSON.stringify(MT.S());
    return MT.MEDIA().filter(function (m) { return !m.cat && used.indexOf(m.id) < 0; });
  }
  function drawOrph() {
    var host = $('#stoOrph'); if (!host) return;
    var l = orphans(), sz = l.reduce(function (a, m) { return a + (m.blob ? m.blob.size : 0); }, 0);
    host.innerHTML = l.length ? '<p style="margin:0">' + l.length + ' file' + (l.length === 1 ? ' is' : 's are') + ' not used anywhere on the site (about ' + A.bytes(sz) + ').</p><div class="inbox" style="margin-top:10px">' + l.map(function (m) {
      return '<article class="note-row"><span class="nb">' + A.ic(m.kind === 'img' ? A.P.images : A.P.audio) + '</span><div><b>' + esc(m.title || m.id) + '</b><small>' + esc(m.kind) + ' · ' + A.bytes(m.blob ? m.blob.size : 0) + ' · ' + esc(m.date ? when(m.date) : '') + '</small></div><button type="button" class="btn btn-sm btn-danger" data-orph="' + esc(m.id) + '">Delete</button></article>';
    }).join('') + '</div>' : '<p class="muted" style="margin:0">Every photo and recording is in use. Nothing to clean up.</p>';
  }

  /* ---------- the What's new list ---------- */
  function drawNews() {
    var host = $('#stoNews'); if (!host) return;
    var f = get('newsfeed') || [];
    host.innerHTML = f.length ? '<div class="inbox">' + f.map(function (x, i) { return '<article class="note-row"><span class="nb">' + A.ic(A.P2.notice) + '</span><div><b>' + esc(x.text) + '</b><small>' + esc(when(x.t)) + '</small></div><button type="button" class="btn btn-sm btn-ghost" data-news-x="' + i + '">Remove</button></article>'; }).join('') + '</div>' : '<p class="muted" style="margin:0">Empty. Each time you switch the Site notice on with new words, a line is added here and appears under the hero on the site.</p>';
  }

  A.addPage('storage', 'Storage & data', A.P2.storage, {
    sub: 'How much this device holds, restore points, importing a backup, and clearing out old data.',
    html: function () {
      var last = +(MT.LS.get('mt-last-export') || 0);
      return box('Storage', '<div id="stoMeter"><p class="muted">Checking…</p></div>') +
        box('Backup', '<p style="margin:0">' + (last ? 'Last export: ' + esc(when(last)) + ' (' + ago(last) + ').' : 'No export has been made from this device yet.') + '</p><div class="dlg-acts"><button type="button" class="btn btn-sm btn-p" data-export="1">Download export (JSON)</button></div>', 'The export is one JSON file. Importing it again is below.') +
        box('Import a backup', '<div class="field"><label for="impFile">Backup file (.json)</label><input class="in" id="impFile" type="file" accept="application/json,.json"></div><div id="impOut" aria-live="polite"></div>', 'Nothing changes until you press Import. A restore point is saved first.') +
        box('Restore points', '<div class="row2"><div class="field"><label for="snapName">Name</label><input class="in" id="snapName" maxlength="60" placeholder="e.g. Before the new programmes"></div><div class="field" style="align-self:end"><button type="button" class="btn btn-sm btn-p" id="snapSave">Save restore point</button></div></div><div id="stoSnaps"></div>', 'The last 20 are kept on this device. They hold the written content (English and Kiswahili), not photos.') +
        box('Old data and phone numbers', '<p class="muted" style="margin:0 0 8px">Gift reports may include a donor\'s phone number. That is personal data under the Kenya Data Protection Act, 2019: keep it only as long as you need it to confirm the gift. This works on the events stored on this device.</p><div class="field" style="max-width:240px"><label for="retDays">Older than (days)</label><input class="in" id="retDays" type="number" min="1" value="365"></div><div id="retOut"></div>') +
        box('Unused photos and recordings', '<div id="stoOrph"></div>', 'Files with no category and no place on the site. Deleting cannot be undone, so export first.') +
        box('What\'s new list', '<div id="stoNews"></div>', 'Shown under the hero. Remove anything out of date.');
    },
    after: function () {
      drawMeter(); drawSnaps(); drawRet(); drawOrph(); drawNews();
      var root = $('#adminMain') || document;
      var f = $('#impFile');
      if (f) f.onchange = function () {
        var file = f.files && f.files[0], out = $('#impOut'); pending = null; if (!file) { out.innerHTML = ''; return; }
        if (file.size > 25 * 1048576) { out.innerHTML = '<p class="muted" style="color:#B42318">That file is over 25 MB. A Miale export is far smaller.</p>'; return; }
        var r = new FileReader();
        r.onload = function () {
          var o; try { o = JSON.parse(String(r.result)); } catch (e) { out.innerHTML = '<p class="muted" style="color:#B42318">This is not valid JSON, so nothing was read.</p>'; return; }
          var v = validate(o), i = v.info; pending = v.errs.length ? null : o;
          out.innerHTML = (v.errs.length ? '<ul class="imp-err">' + v.errs.map(function (x) { return '<li style="color:#B42318">' + esc(x) + '</li>'; }).join('') + '</ul>' :
            '<table class="datatable"><tbody><tr><td>File exported</td><td><b>' + esc(i.exported ? when(Date.parse(i.exported)) : 'unknown') + '</b></td></tr>' +
            '<tr><td>Content blocks in file</td><td><b>' + i.keys + '</b> (' + i.changed + ' differ from now)</td></tr>' +
            '<tr><td>Comments</td><td><b>' + i.comments.length + '</b> (' + i.newComments.length + ' new)</td></tr><tr><td>Events</td><td><b>' + i.events.length + '</b> (' + i.newEvents.length + ' new)</td></tr><tr><td>Visits</td><td><b>' + i.visits.length + '</b> (' + i.newVisits.length + ' new)</td></tr></tbody></table>' +
            '<label class="tog"><input type="checkbox" id="impC" checked><span>Replace content with the file\'s content (' + i.changed + ' blocks change)</span></label>' +
            '<label class="tog"><input type="checkbox" id="impL" checked><span>Add the new comments, events and visits (nothing is deleted)</span></label>' +
            '<div class="dlg-acts"><button type="button" class="btn btn-sm btn-p" id="impGo">Import</button></div>') +
            (v.warn.length ? '<ul class="muted">' + v.warn.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' : '');
          var go = $('#impGo'); if (go) go.onclick = function () {
            var o2 = pending; if (!o2) return; var inf = validate(o2).info, wantC = $('#impC').checked, wantL = $('#impL').checked;
            snapSave('Before import ' + MT.dayKey(Date.now())).then(function () {
              var n = 0;
              if (wantC) n = applyContent(o2.content.c);
              if (wantL) {
                if (inf.newComments.length) MT.LS.set('mt-comments', JSON.stringify(inf.newComments.concat(ls('mt-comments', [])).slice(0, 300)));
                if (inf.newEvents.length) MT.LS.set('mt-events', JSON.stringify(ls('mt-events', []).concat(inf.newEvents).sort(function (a, b) { return a.t - b.t; }).slice(-4000)));
                if (inf.newVisits.length) MT.LS.set('mt-visit-log', JSON.stringify(ls('mt-visit-log', []).concat(inf.newVisits).slice(-6000)));
              }
              MT.toast('Imported: ' + n + ' content blocks changed', 'ok'); pending = null; A.panel('storage');
            }, function () { MT.toast('Could not save a restore point, so nothing was imported', 'err'); });
          };
        };
        r.readAsText(file);
      };
      var sv = $('#snapSave'); if (sv) sv.onclick = function () { var nm = ($('#snapName').value || '').trim() || 'Restore point ' + MT.dayKey(Date.now()); snapSave(nm).then(function () { MT.toast('Restore point saved', 'ok'); $('#snapName').value = ''; drawSnaps(); }, function () { MT.toast('Could not save (storage unavailable)', 'err'); }); };
      var rd = $('#retDays'); if (rd) rd.oninput = drawRet;
      void root;
    }
  });

  /* clicks inside the page (delegated, so redraws need no rewiring) */
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-snap-r],[data-snap-d],[data-ret],[data-orph],[data-news-x],[data-export]'); if (!t) return;
    if (t.dataset.export) { MT.LS.set('mt-last-export', String(Date.now())); return; }
    if (A.cur() !== 'storage') return;
    if (t.dataset.snapD) snapDel(t.dataset.snapD).then(drawSnaps);
    else if (t.dataset.snapR) {
      if (t.dataset.arm !== '1') { t.dataset.arm = '1'; t.textContent = 'Press again to restore'; setTimeout(function () { if (t.isConnected) { t.dataset.arm = ''; t.textContent = 'Restore'; } }, 4000); return; }
      snapList().then(function (l) {
        var s = l.filter(function (x) { return x.id === t.dataset.snapR; })[0]; if (!s) return;
        snapSave('Before restoring "' + s.name + '"').then(function () { var n = applyContent(s.c); MT.toast('Restored "' + s.name + '" (' + n + ' blocks changed)', 'ok'); A.panel('storage'); });
      });
    }
    else if (t.dataset.ret) {
      if (t.dataset.ret === 'purge' && t.dataset.arm !== '1') { t.dataset.arm = '1'; t.textContent = 'Press again to delete'; setTimeout(function () { if (t.isConnected) drawRet(); }, 4000); return; }
      retAct(t.dataset.ret);
    }
    else if (t.dataset.orph) { MT.mDel(t.dataset.orph).then(function () { return MT.loadMedia(); }).then(function () { MT.toast('Deleted', 'ok'); drawOrph(); drawMeter(); }); }
    else if (t.dataset.newsX !== undefined) { var f = (get('newsfeed') || []).slice(); f.splice(+t.dataset.newsX, 1); MT.setG('newsfeed', f); drawNews(); }
  });

  /* ---------- backup reminder in "Needs your attention" ---------- */
  var attn = A.attention;
  A.attention = function () {
    var h = attn ? attn() : '', last = +(MT.LS.get('mt-last-export') || 0), stale = !last || Date.now() - last > 14 * DAY;
    var row = '<div class="attn-row" data-backup="1"><span class="dot ' + (stale ? '' : 'ok') + '"></span><span>' + esc(last ? (stale ? 'Last backup was ' + ago(last) + '. Make a new one.' : 'Backed up ' + ago(last)) : 'No backup has been exported from this device yet') + '</span>' + (stale ? '<a class="btn btn-sm btn-ghost" href="#/admin/storage">Back up</a>' : '<span class="tag on">Done</span>') + '</div>';
    var i = h.lastIndexOf('</div></section>');
    return i < 0 ? h : h.slice(0, i) + row + h.slice(i);
  };
  A.dataTest = { validate: validate, orphans: orphans };
})();
