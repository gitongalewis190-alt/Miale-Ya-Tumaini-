/* Miale ya Tumaini · admin-modules/control.js
   Owner control: Safety & controls (panic switch, maintenance page, feature switches, health checks), Trash (everything removed can come back for 30 days),
   Approvals (one inbox for everything waiting for a yes, with bulk actions), and Draft / scheduled publishing for lists (stories, videos, FAQ, notice).
   Everything goes through MT.setFlag / MT.setG so it is saved, shown in History and written to the Activity log (the audit trail).
   Sign-in is NOT touched here. */
(function () {
  'use strict';
  var MT = window.MT, A = MT && MT.adm; if (!A || !A.addPage) return;
  var $ = MT.$, $$ = MT.$$, esc = MT.esc, ic = A.ic, box = A.panelBox, F = A.F;
  var DAY = 86400000, KEEP = 30 * DAY;
  var NEW = '<span class="newtag">New</span>';

  A.P2 = A.P2 || {};
  A.P2.controls = '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>';
  A.P2.trash = '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>';
  A.P2.approvals = '<path d="M4 12l5 5L20 6"/><rect x="3" y="3" width="18" height="18" rx="4" opacity=".35"/>';

  function S() { return MT.S(); }
  /* ---------- comments, in or out of the database ---------- */
  A.comments = {
    list: function () { return (MT.comments() || []).slice(); },
    pending: function () { return A.comments.list().filter(function (c) { return !c.ok; }); },
    set: function (id, ok) {
      var local = !(window.MTDB && MTDB.on);
      if (local) {
        var l = MT.comments().slice(); l = l.map(function (c) { if (String(c.id) === String(id)) c.ok = ok; return c; });
        MT.LS.set('mt-comments', JSON.stringify(l)); return Promise.resolve();
      }
      return MTDB.setCommentApproved(id, ok).then(function () { (window.__MT_ADMIN_COMMENTS || []).forEach(function (c) { if (String(c.id) === String(id)) c.ok = ok; }); });
    }
  };

  /* ---------- trash for list items: remember what is removed before the editor removes it ---------- */
  function purge() {
    var s = S(), n = (s.trash || []).length; if (!n) return;
    s.trash = s.trash.filter(function (t) { return Date.now() - t.t < KEEP; }); if (s.trash.length !== n) MT.saveS();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#apanel [data-rm]'); if (!b) return;
    var p = b.dataset.rm.split('|'), arr = MT.get(p[0]), it = arr && arr[+p[1]]; if (!it) return;
    var s = S(); s.trash = s.trash || []; s.trash.unshift({ t: Date.now(), g: p[0], lang: MT.lang(), at: +p[1], item: MT.clone(it) }); s.trash.length = Math.min(s.trash.length, 100); MT.saveS();
    if (MT.logAct) MT.logAct('Removed an item from ' + MT.keyLabel(p[0]));
  }, true);
  var LABEL = { testimonials: 'Story', videos: 'Video link', faq: 'Question', helplines: 'Help line', programmes: 'Programme', pillars: 'Pillar', figures: 'Figure', how: 'Principle' };
  function itemName(t) { var it = t.item || {}; return String(it.t || it.name || it.q || it.n || it.text || 'Item').slice(0, 60); }

  function trashHtml() {
    purge();
    var lib = A.lib ? A.lib.imgs().filter(function (m) { return A.lib.mm(m.id).trashed; }) : [], mem = (MT.MEDIA() || []).filter(function (m) { var x = (S().mm || {})[m.id]; return x && x.trashed && m.kind && m.kind !== 'img'; });
    var items = S().trash || [], rows = [];
    lib.concat(mem.filter(function (m) { return lib.indexOf(m) < 0; })).forEach(function (m) {
      var x = S().mm[m.id], left = Math.max(0, Math.ceil((x.trashed + KEEP - Date.now()) / DAY));
      rows.push('<div class="hrow"><div><b>' + esc(m.title || m.desc || (m.kind === 'audio' ? 'Recording' : m.kind === 'video' ? 'Video' : 'Photo')) + '</b><small>' + esc(m.kind === 'audio' ? 'Recording' : m.kind === 'video' ? 'Video' : 'Photo') + ' · ' + left + ' days left</small></div><button type="button" class="btn btn-sm btn-ghost" data-ctl-restore-m="' + esc(m.id) + '">Restore</button></div>');
    });
    items.forEach(function (t, i) {
      rows.push('<div class="hrow"><div><b>' + esc(itemName(t)) + '</b><small>' + esc(LABEL[t.g] || MT.keyLabel(t.g)) + ' · ' + (t.lang === 'sw' ? 'Kiswahili · ' : '') + Math.max(0, Math.ceil((t.t + KEEP - Date.now()) / DAY)) + ' days left</small></div><button type="button" class="btn btn-sm btn-ghost" data-ctl-restore-i="' + i + '">Restore</button></div>');
    });
    return box('Trash', '<p class="muted" style="margin:0 0 10px">Anything you remove waits here for 30 days. Restore puts it back where it was. After 30 days it is gone for good.</p>' + (rows.length ? '<div class="hlist">' + rows.join('') + '</div>' : '<p class="muted" style="margin:0">The trash is empty.</p>'));
  }

  /* ---------- Approvals ---------- */
  function approvalsHtml() {
    var cm = A.comments.pending(), mm = S().mm || {}, g = JSON.parse(MT.LS.get('mt-gift-st') || '{}');
    var gifts = MT.events().filter(function (e) { return e.k === 'donate' && /^Gift sent/.test(e.d || ''); }).filter(function (e) { var x = g[e.t + '|' + (e.d || '')]; return !x || x.s === 'new'; });
    var consent = (MT.MEDIA() || []).filter(function (m) { return (m.kind === 'img' || !m.kind) && MT.showsPeople(m) && !m.consent && !(mm[m.id] && mm[m.id].trashed); });
    var drafts = (MT.MEDIA() || []).filter(function (m) { return mm[m.id] && mm[m.id].draft && !mm[m.id].trashed; });
    function sect(t, n, body, help) { return box(t + ' (' + n + ')', body || '<p class="muted" style="margin:0">Nothing waiting.</p>', help); }
    var cmBody = cm.length ? '<div class="ap-bulk"><label class="tog"><input type="checkbox" data-ctl-all="1"><span>Select all</span></label><button type="button" class="btn btn-sm" data-ctl-bulk="ok">Approve selected</button><button type="button" class="btn btn-sm btn-ghost" data-ctl-bulk="del">Delete selected</button></div><div class="hlist">' +
      cm.map(function (c) { return '<div class="hrow"><label class="tog"><input type="checkbox" data-ctl-sel="' + esc(c.id) + '" aria-label="Select"><span></span></label><div style="flex:1;min-width:0"><b>' + esc(c.n || 'Visitor') + (c.sid ? ' · on a clip' : '') + '</b><small>' + esc(String(c.m).slice(0, 220)) + '</small></div><button type="button" class="btn btn-sm" data-ctl-ok="' + esc(c.id) + '">Approve</button></div>'; }).join('') + '</div>' : '';
    return '<p class="muted" style="margin:0 0 4px">Everything that is waiting for a yes from you, in one place. Nothing here is public until you approve it.</p>' +
      sect('Comments', cm.length, cmBody, 'Only approved comments appear on the site.') +
      sect('Gift reports to match', gifts.length, gifts.length ? '<div class="hlist">' + gifts.slice(0, 8).map(function (e) { return '<div class="hrow"><div><b>' + esc(String(e.d).slice(0, 80)) + '</b><small>' + new Date(e.t).toLocaleDateString('en-KE', { day: 'numeric', month: 'short' }) + '</small></div></div>'; }).join('') + '</div><p style="margin:10px 0 0"><a class="btn btn-sm btn-ghost" href="#/admin/records">Match them in Records</a></p>' : '') +
      sect('Photos waiting for consent', consent.length, consent.length ? '<p class="muted" style="margin:0 0 8px">These stay hidden from visitors until consent is ticked.</p><a class="btn btn-sm btn-ghost" href="#/admin/images">Open the image library</a>' : '') +
      sect('Drafts', drafts.length, drafts.length ? '<p class="muted" style="margin:0 0 8px">Saved, not yet published.</p><a class="btn btn-sm btn-ghost" href="#/admin/audio">Open recordings</a>' : '');
  }

  /* ---------- Safety & controls ---------- */
  var FEATS = [['comments', 'Visitor comments', 'The comment form and comments on clips.'], ['giving', 'Giving card', 'The Give section.'], ['films', 'Films', 'The film list.'], ['shorts', 'Short clips', 'The vertical clip feed.'], ['arten', 'ARTEN assistant', 'The question button on the public site.']];
  function health() {
    var s = S(), H = MT.get('help') || {}, out = [], mm = s.mm || {};
    var open = (MT.MEDIA() || []).filter(function (m) { return (m.kind === 'img' || !m.kind) && MT.showsPeople(m) && !m.consent; }).length;
    out.push([H.verified ? 'ok' : 'warn', H.verified ? 'Help lines have been checked by the organisation.' : 'Help lines are not yet marked as checked. Tick “verified” in Website > Help lines.']);
    out.push([open ? 'warn' : 'ok', open ? open + ' photo' + (open > 1 ? 's' : '') + ' of people are hidden because consent is not ticked.' : 'No photo of people is shown without consent.']);
    var unprot = (MT.MEDIA() || []).filter(function (m) { var x = mm[m.id]; return x && x.blur && x.blur.method === 'failed' && !x.blur.override; }).length;
    out.push([unprot ? 'warn' : 'ok', unprot ? unprot + ' photo' + (unprot > 1 ? 's' : '') + ' still need a face check.' : 'Every checked photo has its faces handled.']);
    out.push([s.flags && s.flags.panic ? 'warn' : 'ok', s.flags && s.flags.panic ? 'The panic switch is ON. Photos of people are hidden.' : 'The panic switch is off.']);
    out.push([s.flags && s.flags.maint ? 'warn' : 'ok', s.flags && s.flags.maint ? 'The maintenance page is showing to visitors.' : 'The site is open to visitors.']);
    var n = (MT.jget('mt-adm-lastbackup', 0)); out.push([n && Date.now() - n < 30 * DAY ? 'ok' : 'warn', n ? 'Last backup: ' + new Date(n).toLocaleDateString('en-KE') + '.' : 'No backup downloaded yet. Settings > Data has the button.']);
    return out;
  }
  function controlsHtml() {
    var s = S(), f = s.flags || {}, panic = !!f.panic, maint = !!f.maint;
    var feat = FEATS.map(function (x) { return '<div class="ctl-row"><div><b>' + esc(x[1]) + '</b><small>' + esc(x[2]) + '</small></div><label class="tog"><input type="checkbox" data-ctl-flag="' + x[0] + '"' + (MT.flag(x[0]) ? ' checked' : '') + ' aria-label="' + esc(x[1]) + '"><span>' + (MT.flag(x[0]) ? 'On' : 'Off') + '</span></label></div>'; }).join('');
    return box('Panic switch', '<p class="muted" style="margin:0 0 10px">Hides every photo, film and clip that shows people, at once, for every visitor. Use it if something has gone wrong. Nothing is deleted. Switch it off to bring them back.</p>' +
      '<button type="button" class="btn ' + (panic ? 'btn-b' : 'btn-danger') + '" data-ctl-panic="' + (panic ? 'off' : 'on') + '">' + (panic ? 'Panic is ON. Switch off' : 'Hide all photos of people now') + '</button>', null) +
      box('Maintenance page', '<p class="muted" style="margin:0 0 10px">Shows visitors a calm “back soon” page. The help lines and the team’s phones stay on it. You can always still sign in to this admin.</p>' +
        '<label class="tog"><input type="checkbox" data-ctl-maint="1"' + (maint ? ' checked' : '') + '><span>' + (maint ? 'The maintenance page is showing' : 'Site is open') + '</span></label>' +
        F('maint', 'Heading', MT.get('maint').title, { k: 'title' }) + F('maint', 'Message', MT.get('maint').text, { k: 'text', area: true, rows: 2 }) + F('maint', 'Line above the help numbers', MT.get('maint').help, { k: 'help', area: true, rows: 2 })) +
      box('Switch features on and off', '<p class="muted" style="margin:0 0 6px">An off feature disappears from the public site. Your content stays safe.</p>' + feat +
        '<div class="ctl-row"><div><b>ARTEN writing service</b><small>Lets a server rephrase ARTEN’s answers. Off keeps every answer on the visitor’s own device. Needs the function deployed first (Settings > ARTEN).</small></div><label class="tog"><input type="checkbox" data-ctl-opt="artenLlm"' + (MT.flagOn('artenLlm') ? ' checked' : '') + ' aria-label="ARTEN writing service"><span>' + (MT.flagOn('artenLlm') ? 'On' : 'Off') + '</span></label></div>') +
      box('Health check', '<ul class="ar-list" style="margin:0">' + health().map(function (h) { return '<li class="' + (h[0] === 'ok' ? 'okt' : 'warnt') + '">' + (h[0] === 'ok' ? '✓ ' : '! ') + esc(h[1]) + '</li>'; }).join('') + '</ul>') +
      box('Reset the entire site', '<p class="muted" style="margin:0 0 10px">Puts every word, list, colour, setting and switch back to the original defaults. A backup file downloads first. Uploaded photos, recordings and films, comments and gift records are NOT deleted, but nothing points to them any more until you place them again.</p><div class="field"><label for="rstype">Type RESET to confirm</label><input class="in" id="rstype" autocomplete="off" style="max-width:220px"></div><button type="button" class="btn btn-danger" data-ctl-wipe>Reset everything to default</button>', 'This cannot be undone from the admin. Keep the backup file it downloads.');
  }

  /* ---------- draft / scheduled publishing for list items ---------- */
  function pubRow(g, i, it) {
    var st = it.state === 'draft' ? 'draft' : (it.pub && Date.parse(it.pub) > Date.now() ? 'sched' : 'live'), v = it.pub ? String(it.pub).slice(0, 16) : '';
    return '<div class="pubrow" data-pub-g="' + g + '" data-pub-i="' + (i === null ? '' : i) + '"><label>Publishing <select class="in" data-pub-state="1" aria-label="Publishing state"><option value="live"' + (st === 'live' ? ' selected' : '') + '>Live</option><option value="draft"' + (st === 'draft' ? ' selected' : '') + '>Draft (hidden)</option><option value="sched"' + (st === 'sched' ? ' selected' : '') + '>Schedule</option></select></label>' +
      '<label' + (st === 'sched' ? '' : ' hidden') + ' data-pub-when>Publish on <input class="in" type="datetime-local" value="' + esc(v) + '" data-pub-at="1"></label></div>';
  }
  function decorate(tab) {
    var Pn = $('#apanel'); if (!Pn) return;
    $$('.item', Pn).forEach(function (art) {
      if ($('.pubrow', art)) return; var inp = $('[data-g][data-i]', art); if (!inp) return;
      var g = inp.dataset.g, i = +inp.dataset.i;
      if (g === 'programmes' && !$('.progimg', art)) art.insertAdjacentHTML('beforeend', progImg(i));
      if (['testimonials', 'videos', 'faq'].indexOf(g) < 0) return;
      var it = MT.get(g)[i]; if (it) art.insertAdjacentHTML('beforeend', pubRow(g, i, it));
    });
    if (['brand', 'type', 'shapes', 'motion', 'sounds'].indexOf(tab) >= 0 && !$('.lookreset', Pn)) Pn.insertAdjacentHTML('afterbegin', '<section class="panel lookreset"><h3>Back to the default look</h3><p class="muted" style="margin:0 0 10px">Puts colours, shapes, glass, type, text size, motion and sound back to the original Mangrove look. Your words, photos, recordings, comments and every other setting stay exactly as they are.</p><button type="button" class="btn btn-ghost" data-ctl-resetlook="1">Reset the appearance</button></section>');
    if (tab === 'notice' && !$('.pubrow', Pn)) { var first = $('.panel', Pn); if (first) first.insertAdjacentHTML('beforeend', pubRow('notice', null, MT.get('notice'))); }
  }
  /* a programme can show a photo from the library. The consent rule still applies: a photo of people stays hidden until consent is ticked. */
  function progImg(i) {
    var cur = (MT.get('programmes')[i] || {}).img, imgs = A.lib ? A.lib.imgs().filter(function (m) { return !A.lib.mm(m.id).trashed; }) : [], m = cur && MT.byId(cur);
    var warn = m && !MT.imgAllowed(m) ? '<small class="warnt">This photo is hidden from visitors until consent is confirmed in the library, so the programme shows its icon for now.</small>' : '';
    return '<div class="progimg field"><label>Photo for this programme <select class="in" data-prog-img="' + i + '"><option value="">None (use the icon)</option>' + imgs.map(function (x) { return '<option value="' + esc(x.id) + '"' + (String(x.id) === String(cur) ? ' selected' : '') + '>' + esc((x.title || x.desc || 'Photo').slice(0, 50)) + '</option>'; }).join('') + '</select></label>' + warn + '</div>';
  }
  function savePub(row) {
    var g = row.dataset.pubG, i = row.dataset.pubI === '' ? null : +row.dataset.pubI, st = $('[data-pub-state]', row).value, at = $('[data-pub-at]', row).value;
    var arr = MT.clone(MT.get(g)), it = i === null ? arr : arr[i]; if (!it) return;
    delete it.state; delete it.pub;
    if (st === 'draft') it.state = 'draft'; else if (st === 'sched') { if (!at) { MT.toast('Choose a date and time', 'err'); return; } it.pub = new Date(at).toISOString(); }
    MT.setG(g, arr); $('[data-pub-when]', row).hidden = st !== 'sched';
    if (MT.logAct) MT.logAct((st === 'live' ? 'Published' : st === 'draft' ? 'Saved as draft' : 'Scheduled') + ' an item in ' + MT.keyLabel(g));
    if (A.refreshPreview) A.refreshPreview();
  }

  /* ---------- events ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#apanel button'); if (!b) return; var d = b.dataset;
    if (d.ctlResetlook) {
      if (!confirm('Put colours, shapes, type, motion and sound back to the default look? Your words, photos and everything else stay.')) return;
      var s0 = S(); s0.col = {}; s0.look = {}; MT.saveS(); MT.applyColors(); MT.applyLook(); MT.logAct('Reset the appearance to the default look'); MT.toast('Default look restored', 'ok'); A.panel(A.cur()); if (A.refreshPreview) A.refreshPreview(); return;
    }
    if (d.ctlWipe !== undefined) {
      if (($('#rstype') || {}).value !== 'RESET') { MT.toast('Type RESET first', 'err'); return; }
      try { var bl = new Blob([JSON.stringify(S(), null, 2)], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = 'miale-backup-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove(); } catch (e) {}
      var done = function () { try { localStorage.removeItem('mt-s'); } catch (e) {} MT.toast('Reset to default', 'ok'); setTimeout(function () { location.hash = '#/admin/overview'; location.reload(); }, 700); };
      if (window.MTDB && MTDB.on) MTDB.saveContent({}).then(done, done); else done();
      return;
    }
    if (d.ctlPanic) { var on = d.ctlPanic === 'on'; if (on && !confirm('Hide every photo, film and clip that shows people, for all visitors, right now?')) return; MT.setFlag('panic', on ? true : undefined, 'Panic switch'); MT.toast(on ? 'Photos of people are hidden' : 'Photos are back', 'ok'); A.panel('controls'); }
    else if (d.ctlRestoreI !== undefined) {
      var t = (S().trash || [])[+d.ctlRestoreI]; if (!t) return;
      var was = MT.lang(), arr = MT.clone(MT.getIn(t.lang, t.g) || []); arr.splice(Math.min(t.at, arr.length), 0, t.item);
      if (was !== t.lang) MT.setLang(t.lang); MT.setG(t.g, arr); if (was !== t.lang) MT.setLang(was);
      S().trash.splice(+d.ctlRestoreI, 1); MT.saveS(); MT.logAct('Restored an item to ' + MT.keyLabel(t.g)); MT.toast('Restored', 'ok'); A.panel('trash');
    }
    else if (d.ctlRestoreM) { var x = (S().mm || {})[d.ctlRestoreM]; if (x) { delete x.trashed; MT.saveS(); MT.logAct('Restored from the trash'); MT.toast('Restored', 'ok'); A.panel('trash'); } }
    else if (d.ctlOk) { A.comments.set(d.ctlOk, true).then(function () { MT.logAct('Approved a comment'); MT.toast('Approved. It now shows on the site.', 'ok'); A.panel('approvals'); }, function () { MT.toast('Could not save. Check the connection.', 'err'); }); }
    else if (d.ctlBulk) {
      var ids = $$('#apanel [data-ctl-sel]:checked').map(function (c) { return c.dataset.ctlSel; }); if (!ids.length) { MT.toast('Select some first', 'err'); return; }
      if (d.ctlBulk === 'del' && !confirm('Delete ' + ids.length + ' comment(s) for good?')) return;
      var job = d.ctlBulk === 'ok' ? ids.map(function (id) { return A.comments.set(id, true); }) : ids.map(function (id) { return (window.MTDB && MTDB.on) ? MTDB.deleteComment(id) : Promise.resolve(MT.LS.set('mt-comments', JSON.stringify(MT.comments().filter(function (c) { return String(c.id) !== String(id); })))); });
      Promise.all(job).then(function () { if (d.ctlBulk === 'del') window.__MT_ADMIN_COMMENTS = (window.__MT_ADMIN_COMMENTS || []).filter(function (c) { return ids.indexOf(String(c.id)) < 0; }); MT.logAct((d.ctlBulk === 'ok' ? 'Approved ' : 'Deleted ') + ids.length + ' comments'); MT.toast('Done', 'ok'); A.panel('approvals'); }, function () { MT.toast('Could not save. Check the connection.', 'err'); });
    }
  });
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el.closest || !el.closest('#apanel')) return;
    if (el.dataset.progImg !== undefined) { MT.setItemImg('programmes', +el.dataset.progImg, el.value || null); if (MT.logAct) MT.logAct('Changed a programme photo'); A.panel('programmes'); if (A.refreshPreview) A.refreshPreview(); return; }
    if (el.dataset.ctlFlag) { MT.setFlag(el.dataset.ctlFlag, el.checked ? undefined : false, el.dataset.ctlFlag); MT.toast(el.checked ? 'On' : 'Off', 'ok'); A.panel('controls'); }
    else if (el.dataset.ctlOpt) { MT.setFlag(el.dataset.ctlOpt, el.checked ? true : undefined, 'ARTEN writing service'); A.panel('controls'); }
    else if (el.dataset.ctlMaint) { if (el.checked && !confirm('Show the maintenance page to every visitor?')) { el.checked = false; return; } MT.setFlag('maint', el.checked ? true : undefined, 'Maintenance page'); A.panel('controls'); }
    else if (el.dataset.ctlAll) { $$('#apanel [data-ctl-sel]').forEach(function (c) { c.checked = el.checked; }); }
    else if (el.dataset.pubState !== undefined || el.dataset.pubAt !== undefined) { var row = el.closest('.pubrow'); if (row) savePub(row); }
  });
  MT.on('admin:panel', function (tab) { setTimeout(function () { decorate(tab); }, 0); });

  A.addPage('controls', 'Safety & controls', A.P2.controls, { sub: 'The panic switch, the maintenance page, feature switches and a health check.', html: controlsHtml });
  A.addPage('trash', 'Trash', A.P2.trash, { sub: 'Anything removed can be restored for 30 days.', html: trashHtml });
  A.addPage('approvals', 'Approvals', A.P2.approvals, { sub: 'Everything waiting for a yes from you.', html: approvalsHtml });
  A.control = { health: health, trashCount: function () { return (S().trash || []).length; } };
})();
