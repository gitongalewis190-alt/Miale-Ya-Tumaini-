/* Miale ya Tumaini · admin-modules/shell.js
   The admin's navigation and chrome:
   - a drill-down sidebar (one level at a time, with a Back button), so nobody faces 25 links at once
   - breadcrumbs above every page, with the path you are on
   - Pinned pages and Recent pages at the top level
   - History: every edit this session, with Restore
   - keyboard: P opens the preview, Esc goes back one menu level (Ctrl K is in admin.js)
   To add a page to the menu, register it in pages.js and add its id to TREE below. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT || !MT.adm) return;
  var A = MT.adm, $ = MT.$, $$ = MT.$$, esc = MT.esc, ic = A.ic, P = A.P;
  var P2 = A.P2 || {};

  var ICON = Object.assign({ g_website: P.content, g_media: P.images, g_settings: P.shapes, g_identity: P.brand, g_experience: P.motion, g_business: P.give, g_admin: P.appearance, g_records: P.content }, P2);
  var TREE = [
    { id: 'overview', page: 1 }, { id: 'weekly', page: 1 }, { id: 'inbox', page: 1 }, { id: 'approvals', page: 1 },
    { id: 'g-website', t: 'Website', i: 'g_website', s: 'Everything visitors read on the site.', kids: [{ id: 'content', page: 1 }, { id: 'programmes', page: 1 }, { id: 'impact', page: 1 }, { id: 'stories', page: 1 }, { id: 'helplines', page: 1 },
      { id: 'g-pages', t: 'Pages and layout', i: 'g_website', s: 'Order of the home page, news, notice and questions.', kids: [{ id: 'layout', page: 1 }, { id: 'blog', page: 1 }, { id: 'notice', page: 1 }, { id: 'faq', page: 1 }] }] },
    { id: 'g-media', t: 'Media', i: 'g_media', s: 'Photos, recordings and films.', kids: [{ id: 'images', page: 1 }, { id: 'hero', page: 1 }, { id: 'audio', page: 1 }, { id: 'video', page: 1 }, { id: 'shorts', page: 1 }] },
    { id: 'g-records', t: 'Records & reports', i: 'g_records', s: 'Gifts, reports, consent and requests.', kids: [{ id: 'records', page: 1 }, { id: 'report', page: 1 }, { id: 'calendar', page: 1 }, { id: 'consentreg', page: 1 }, { id: 'requests', page: 1 }, { id: 'a11y', page: 1 }] },
    { id: 'g-settings', t: 'Settings', i: 'g_settings', s: 'How the site looks, feels and works.', kids: [
      { id: 'g-identity', t: 'Identity', i: 'g_identity', s: 'Look, colours, type and shapes.', kids: [{ id: 'design', page: 1 }, { id: 'brand', page: 1 }, { id: 'type', page: 1 }, { id: 'shapes', page: 1 }] },
      { id: 'g-experience', t: 'Experience', i: 'g_experience', s: 'Movement, sound and language.', kids: [{ id: 'motion', page: 1 }, { id: 'sounds', page: 1 }, { id: 'language', page: 1 }] },
      { id: 'g-business', t: 'Business', i: 'g_business', s: 'Donations and ways to reach you.', kids: [{ id: 'give', page: 1 }, { id: 'contact', page: 1 }] },
      { id: 'g-admin', t: 'Admin', i: 'g_admin', s: 'This admin, your team and your data.', kids: [{ id: 'setup', page: 1 }, { id: 'controls', page: 1 }, { id: 'trash', page: 1 }, { id: 'delivery', page: 1 }, { id: 'appearance', page: 1 }, { id: 'data', page: 1 }, { id: 'storage', page: 1 }, { id: 'team', page: 1 }, { id: 'people', page: 1 }, { id: 'mypass', page: 1 }, { id: 'artenfeed', page: 1 }, { id: 'activity', page: 1 }, { id: 'launch', page: 1 }] }
    ] },
    { id: 'sysguide', page: 1 }, { id: 'guide', page: 1 }
  ];
  var ICONOF = {}; A.tabs().forEach(function (t) { ICONOF[t[0]] = t[2]; });

  function pathTo(id, list, trail) {
    list = list || TREE; trail = trail || [];
    for (var k = 0; k < list.length; k++) {
      var n = list[k]; if (n.id === id) return trail.concat([n]);
      if (n.kids) { var r = pathTo(id, n.kids, trail.concat([n])); if (r) return r; }
    }
    return null;
  }
  function leaves(n) { return n.kids ? n.kids.reduce(function (a, k) { return a.concat(leaves(k)); }, []) : [n.id]; }
  function vis(n) { return !A.navVisible || leaves(n).some(function (id) { return A.navVisible(id); }); }
  function nodeAt(path) { var list = TREE, n = null; path.forEach(function (id) { n = list.filter(function (x) { return x.id === id; })[0]; list = n.kids || []; }); return n; }
  function pins() { return MT.jget('mt-adm-pins', ['content', 'images']).filter(function (x) { return A.titles[x]; }); }
  function recents() { return MT.jget('mt-adm-recent', []).filter(function (x) { return A.titles[x]; }); }
  function remember(tab) { var r = [tab].concat(recents().filter(function (x) { return x !== tab; })).slice(0, 6); MT.LS.set('mt-adm-recent', JSON.stringify(r)); }

  var navPath = [], dir = 'in', cur = 'overview';

  function badge() { var b = window.__MT_BADGE; return b ? '<span class="badge">' + b + '</span>' : ''; }
  function itemHtml(n) {
    if (n.page) {
      var on = cur === n.id;
      return '<a class="nitem" data-tab="' + n.id + '" href="#/admin/' + n.id + '"' + (on ? ' aria-current="page"' : '') + '>' + ic(ICONOF[n.id] || P.overview) + '<span class="lbl">' + esc(A.titles[n.id]) + '</span>' + (n.id === 'inbox' ? '<b class="badge" id="inboxBadge" hidden></b>' : '') + (['notice', 'faq', 'helplines', 'team', 'activity', 'launch', 'guide', 'weekly', 'approvals', 'controls', 'trash', 'setup', 'shorts', 'hero', 'report', 'calendar', 'consentreg', 'requests', 'a11y', 'delivery'].indexOf(n.id) >= 0 ? '<span class="newtag">New</span>' : '') + '</a>';
    }
    var inside = leaves(n).indexOf(cur) >= 0;
    return '<button type="button" class="nitem' + (inside ? ' open-path' : '') + '" data-open="' + n.id + '">' + ic(ICON[n.i] || P.overview) + '<span class="lbl">' + esc(n.t) + '</span><span class="cnt">' + leaves(n).filter(function (id) { return !A.navVisible || A.navVisible(id); }).length + '</span>' + ic('<path d="m9 6 6 6-6 6"/>').replace('<svg ', '<svg class="chev" ') + '</button>';
  }
  function render() {
    var v = $('#navview'); if (!v) return;
    var node = navPath.length ? nodeAt(navPath) : null, list = node ? node.kids : TREE, h = '';
    if (node) {
      var parent = navPath.length > 1 ? nodeAt(navPath.slice(0, -1)) : null;
      h += '<div class="lvl-h"><button type="button" class="backbtn" data-back="1">' + ic('<path d="m15 6-6 6 6 6"/>') + esc(parent ? parent.t : 'All sections') + '</button><h2>' + esc(node.t) + '</h2><p>' + esc(node.s) + '</p></div>';
    } else h += '<div class="grp">Sections</div>';
    h += list.filter(function (n) { return !A.navVisible || leaves(n).some(function (id) { return A.navVisible(id); }); }).map(itemHtml).join('');
    if (!node) {
      var pn = pins();
      if (pn.length) h += '<div class="grp">Pinned</div>' + pn.map(function (id) { return '<a class="nitem" data-tab="' + id + '" href="#/admin/' + id + '"' + (cur === id ? ' aria-current="page"' : '') + '>' + ic(P.eye.replace(/.*/, '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>')).replace('<svg ', '<svg style="color:var(--accent)" ') + '<span class="lbl">' + esc(A.titles[id]) + '</span></a>'; }).join('');
      var rc = recents().filter(function (x) { return pn.indexOf(x) < 0 && x !== cur; }).slice(0, 3);
      if (rc.length) h += '<div class="grp">Recent</div>' + rc.map(function (id) { return '<a class="nitem" data-tab="' + id + '" href="#/admin/' + id + '">' + ic(ICONOF[id] || P.overview) + '<span class="lbl">' + esc(A.titles[id]) + '</span></a>'; }).join('');
    }
    v.innerHTML = '<div class="lvl' + (dir === 'back' ? ' back' : '') + '">' + h + '</div>';
    if (MT.updateBadge) MT.updateBadge();
  }

  A.crumbs = function (tab) {
    var tr = pathTo(tab) || [], h = '<nav class="crumbs" aria-label="Where you are"><button type="button" data-crumb="root">Admin</button>';
    tr.forEach(function (n, i) { h += '<span class="sep" aria-hidden="true">/</span>'; h += i === tr.length - 1 ? '<span aria-current="page"><b>' + esc(A.titles[n.id] || n.t) + '</b></span>' : '<button type="button" data-crumb="' + n.id + '">' + esc(n.t) + '</button>'; });
    return h + '</nav>';
  };
  A.tools = function (tab) {
    var pinned = pins().indexOf(tab) >= 0;
    return '<button type="button" class="btn btn-sm btn-ghost" data-hist="1">' + ic('<path d="M12 7v5l3 2M3 12a9 9 0 1 0 3-6.7M3 4v4h4"/>') + ' History</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-pin="1" aria-pressed="' + pinned + '">' + ic('<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>') + (pinned ? ' Pinned' : ' Pin') + '</button>';
  };
  A.onPanel = function (tab) {
    cur = tab; navPath = (pathTo(tab) || []).slice(0, -1).map(function (n) { return n.id; }); dir = 'in'; remember(tab); render();
    var pb = $('#pinbtn'); if (pb) pb.remove();
  };

  /* history */
  function snip(from, to) {
    function flat(o, p, out) { if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { flat(o[k], p ? p + '.' + k : k, out); }); else out[p] = o; return out; }
    var a = flat(from, '', {}), b = flat(to, '', {}), k = Object.keys(b).concat(Object.keys(a)).filter(function (x, i, l) { return l.indexOf(x) === i && a[x] !== b[x]; })[0];
    var v = k !== undefined ? a[k] : (typeof from === 'string' ? from : '');
    return v === undefined || v === '' || v === null ? 'was empty' : 'was “' + String(v).slice(0, 60) + '”';
  }
  function histDlg() {
    var d = $('#histdlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'histdlg'; d.setAttribute('aria-labelledby', 'histt'); document.body.appendChild(d); d.addEventListener('click', function (e) { if (e.target === d) d.close(); }); }
    var H = MT.history();
    d.innerHTML = '<div class="dlg"><button type="button" class="ibtn x" data-hx aria-label="Close">' + ic(P.x) + '</button><h2 id="histt" style="font-size:1.5rem">History <span class="newtag">New</span></h2><p class="muted" style="margin:0">Every edit this session, newest first. Restore puts the earlier text back. Photos, audio and colours are not listed here.</p>' +
      (H.length ? '<div class="hlist">' + H.slice(0, 30).map(function (h, i) { return '<div class="hrow"><div><b>' + esc(h.label) + '</b><small>' + esc(new Date(h.t).toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' })) + ' · ' + esc(snip(h.from, h.to)) + '</small></div><button type="button" class="btn btn-sm btn-ghost" data-restore="' + i + '">Restore</button></div>'; }).join('') + '</div>' : '<p class="muted">Nothing changed yet.</p>') + '</div>';
    d.showModal();
  }
  A.openHistory = histDlg;

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-open],[data-back],[data-crumb],[data-hist],[data-pin],[data-hx],[data-restore]'); if (!t) return;
    if (t.dataset.open) { navPath = (pathTo(t.dataset.open) || []).map(function (n) { return n.id; }); dir = 'in'; render(); var v = $('#navview'); if (v) v.scrollTop = 0; return; }
    if (t.dataset.back) { navPath = navPath.slice(0, -1); dir = 'back'; render(); return; }
    if (t.dataset.crumb) { navPath = t.dataset.crumb === 'root' ? [] : (pathTo(t.dataset.crumb) || []).map(function (n) { return n.id; }); dir = t.dataset.crumb === 'root' ? 'back' : 'in'; render(); A.setDrawer(true); return; }
    if (t.dataset.hist) { histDlg(); return; }
    if (t.hasAttribute('data-hx')) { $('#histdlg').close(); return; }
    if (t.dataset.restore !== undefined) { if (MT.restoreHist(+t.dataset.restore)) { $('#histdlg').close(); A.panel(A.cur()); MT.toast('Restored', 'ok'); } return; }
    if (t.dataset.pin) { var p = pins(), i = p.indexOf(cur); if (i >= 0) p.splice(i, 1); else p.push(cur); MT.LS.set('mt-adm-pins', JSON.stringify(p)); render(); A.panel(cur); MT.toast(i >= 0 ? 'Unpinned' : 'Pinned to the menu', 'ok'); }
  });
  document.addEventListener('keydown', function (e) {
    var adm = $('#ashell'); if (!adm || adm.hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    var tag = (e.target.tagName || '').toLowerCase(); if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (document.querySelector('dialog[open]')) return;
    if (e.key === 'p' || e.key === 'P') { e.preventDefault(); A.openPreview('desktop'); }
    if (e.key === 'Escape' && navPath.length) { navPath = navPath.slice(0, -1); dir = 'back'; render(); }
  });
  MT.adm.renderNav = render;
  MT.on('admin:ready', render);
})();
