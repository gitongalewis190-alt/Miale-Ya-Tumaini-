/* Miale ya Tumaini · admin-modules/review.js
   Compliance and quality pages for the organisation:
   - Consent register: every photo that shows people, with who gave consent, the reference, the expiry date and where it is used. CSV export. Expiring consent is flagged.
   - Data requests: a private log for "show me / delete my data" requests, so each is answered and dated (Kenya Data Protection Act, 2019). Kept on this device only because it holds personal details.
   - Accessibility check: automatic checks on colours and on missing picture descriptions. A helper, not a certificate.
   Nothing here changes what visitors see. */
(function () {
  'use strict';
  var MT = window.MT, A = MT && MT.adm; if (!A || !A.addPage) return;
  var $ = MT.$, esc = MT.esc, box = A.panelBox, DAY = 86400000;
  A.P2 = A.P2 || {};
  A.P2.consentreg = '<path d="M7 3h10l3 3v15H7z"/><path d="m10 13 2 2 4-4M4 7v14h3"/>';
  A.P2.requests = '<path d="M4 5h16v11H8l-4 4z"/><path d="M8 9h8M8 12h5"/>';
  A.P2.a11y = '<circle cx="12" cy="5" r="2"/><path d="M5 9l7 1 7-1M12 10v5l-3 6M12 15l3 6"/>';
  function S() { return MT.S(); }
  function isImg(m) { return m.kind === 'img' || !m.kind; }

  /* ---------- consent register ---------- */
  function people() { return (MT.MEDIA() || []).filter(function (m) { var x = (S().mm || {})[m.id]; return isImg(m) && MT.showsPeople(m) && !(x && x.trashed); }); }
  function where(m) { var s = S(), out = []; Object.keys(s.slots || {}).forEach(function (k) { if (String(s.slots[k]) === String(m.id)) out.push(k); }); if ((s.heroCfg && s.heroCfg.order || []).map(String).indexOf(String(m.id)) >= 0) out.push('home slider'); return out.join(', ') || 'Gallery'; }
  function regRows() {
    return people().map(function (m) {
      var x = ((S().mm || {})[m.id]) || {}, c = x.consent || {}, exp = c.expires ? Date.parse(c.expires) : 0;
      var st = !m.consent ? 'No consent: hidden' : exp && exp < Date.now() ? 'Expired: review' : exp && exp - Date.now() < 30 * DAY ? 'Expires soon' : 'Consent recorded';
      return { m: m, ref: c.ref || '', exp: c.expires || '', at: c.at || 0, st: st, bad: st !== 'Consent recorded', where: where(m), blur: x.blur ? (x.blur.method === 'failed' ? 'Face check failed' : (x.blur.regions && x.blur.regions.length ? x.blur.regions.length + ' face(s) hidden' : 'Checked')) : 'Not checked' };
    });
  }
  function consentHtml() {
    var rows = regRows(), bad = rows.filter(function (r) { return r.bad; }).length;
    return box('Consent register (' + rows.length + ')', '<p class="muted" style="margin:0 0 10px">Every photo that shows people. A photo is only shown to visitors while consent is ticked and has not expired. ' + (bad ? '<b>' + bad + ' need attention.</b>' : 'Everything is in order.') + '</p>' +
      '<p style="margin:0 0 10px"><button type="button" class="btn btn-sm" data-rv-csv="consent">Download as CSV</button> <a class="btn btn-sm btn-ghost" href="#/admin/images">Open the image library</a></p>' +
      (rows.length ? '<div class="hlist">' + rows.map(function (r) { return '<div class="hrow"><div><b>' + esc(r.m.title || r.m.desc || 'Photo') + '</b><small>' + esc(r.st) + (r.ref ? ' · ref ' + esc(r.ref) : '') + (r.exp ? ' · until ' + esc(r.exp) : '') + ' · ' + esc(r.blur) + ' · used on: ' + esc(r.where) + '</small></div><span class="' + (r.bad ? 'warnt' : 'okt') + '">' + (r.bad ? '!' : '✓') + '</span></div>'; }).join('') + '</div>' : '<p class="muted" style="margin:0">No photo of people has been added yet.</p>'));
  }

  /* ---------- data requests (device only) ---------- */
  function reqs() { return MT.jget('mt-datareq', []); }
  function reqHtml() {
    var l = reqs();
    return box('Log a request', '<p class="muted" style="margin:0 0 10px">When someone asks to see or delete what we hold about them, log it here the same day. This log stays on this device because it holds personal details. Reply within the time the law allows. (CONTENT-TODO: the organisation confirms its own process and deadline.)</p>' +
      '<div class="wk-add"><select class="in" id="rqk" aria-label="Kind"><option value="see">Wants to see their data</option><option value="delete">Wants it deleted</option><option value="fix">Wants it corrected</option></select><input class="in" id="rqn" maxlength="80" placeholder="Who, and how they asked (phone, email)" aria-label="Who"><button type="button" class="btn" data-rv-addreq="1">Log it</button></div>') +
      box('Requests (' + l.length + ')', l.length ? '<div class="hlist">' + l.map(function (r, i) { return '<div class="hrow"><div><b>' + esc(({ see: 'See data', delete: 'Delete data', fix: 'Correct data' })[r.k] || r.k) + ' · ' + esc(r.who) + '</b><small>Received ' + new Date(r.t).toLocaleDateString('en-KE') + (r.done ? ' · answered ' + new Date(r.done).toLocaleDateString('en-KE') : ' · open') + '</small></div><div class="item-a"><button type="button" class="btn btn-sm btn-ghost" data-rv-reqdone="' + i + '">' + (r.done ? 'Reopen' : 'Mark answered') + '</button><button type="button" class="ibtn-s danger" data-rv-reqdel="' + i + '" aria-label="Delete this entry">' + A.ic(A.P.x) + '</button></div></div>'; }).join('') + '</div>' : '<p class="muted" style="margin:0">No requests logged.</p>');
  }

  /* ---------- accessibility checks ---------- */
  function hexOf(v) { v = String(v || '').trim(); var m = /^#([0-9a-f]{6})$/i.exec(v); if (m) return parseInt(m[1], 16); m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(v); return m ? parseInt(m[1] + m[1] + m[2] + m[2] + m[3] + m[3], 16) : null; }
  function lum(n) { return [n >> 16, (n >> 8) & 255, n & 255].map(function (c) { c /= 255; return c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4); }).reduce(function (a, c, i) { return a + c * [.2126, .7152, .0722][i]; }, 0); }
  function ratio(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  function a11yHtml() {
    var cs = getComputedStyle(document.documentElement), g = function (n) { return hexOf(cs.getPropertyValue(n)); };
    var pairs = [['Body text on the page', '--ink', '--bg', 4.5], ['Grey text on the page', '--muted', '--bg', 4.5], ['Text on teal buttons', '--blue-ink', '--blue', 4.5], ['Teal on the page', '--blue', '--bg', 3], ['Dark text on gold', '--accent-ink', '--accent', 4.5], ['Text on cards', '--ink', '--surface', 4.5]];
    var rows = pairs.map(function (p) { var a = g(p[1]), b = g(p[2]); if (a === null || b === null) return null; var r = ratio(a, b); return { n: p[0], r: r, ok: r >= p[3], need: p[3] }; }).filter(Boolean);
    var imgs = (MT.MEDIA() || []).filter(function (m) { var x = (S().mm || {})[m.id]; return isImg(m) && !(x && x.trashed); }), noAlt = imgs.filter(function (m) { return !m.desc; });
    var auds = (MT.MEDIA() || []).filter(function (m) { return m.kind === 'audio'; }), noTr = auds.filter(function (m) { return !m.transcript && !m.desc; });
    return box('Colours (' + (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'current') + ' theme)', '<ul class="ar-list">' + rows.map(function (r) { return '<li class="' + (r.ok ? 'okt' : 'warnt') + '">' + (r.ok ? '✓ ' : '! ') + esc(r.n) + ': ' + r.r.toFixed(1) + ':1 <small>(needs ' + r.need + ':1)</small></li>'; }).join('') + '</ul><p class="muted" style="margin:8px 0 0;font-size:.85rem">Change colours in Settings > Identity. Test dark mode too.</p>') +
      box('Picture descriptions', '<p class="muted" style="margin:0 0 8px">People using a screen reader hear this text instead of the picture. ' + (noAlt.length ? '<b>' + noAlt.length + ' of ' + imgs.length + ' pictures have no description.</b>' : 'Every picture has one.') + '</p>' + (noAlt.length ? '<a class="btn btn-sm" href="#/admin/images">Add descriptions in the library</a>' : '')) +
      box('Recordings', '<p class="muted" style="margin:0">' + auds.length + ' recording' + (auds.length === 1 ? '' : 's') + '. ' + (noTr.length ? noTr.length + ' have no written description. A short written summary helps people who cannot listen.' : 'All have a description.') + '</p>') +
      box('What this does not check', '<p class="muted" style="margin:0">It cannot judge keyboard use, screen-reader order or reading level. Visitors can raise text size and contrast under Comfort, and Still motion is always respected. Ask a person who uses assistive technology to try the site before launch.</p>');
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#apanel button'); if (!b) return; var d = b.dataset;
    if (d.rvCsv === 'consent') A.download('miale-consent-register-' + MT.dayKey(Date.now()) + '.csv', A.csv(['photo', 'status', 'consent reference', 'expires', 'face check', 'used on'], regRows().map(function (r) { return [r.m.title || r.m.desc || 'Photo', r.st, r.ref, r.exp, r.blur, r.where]; })), 'text/csv;charset=utf-8');
    else if (d.rvAddreq) { var w = $('#rqn').value.trim(); if (!w) { MT.toast('Say who asked', 'err'); return; } var l = reqs(); l.unshift({ k: $('#rqk').value, who: w, t: Date.now() }); MT.LS.set('mt-datareq', JSON.stringify(l)); MT.logAct('Logged a data request'); A.panel('requests'); }
    else if (d.rvReqdone !== undefined) { var l2 = reqs(), r = l2[+d.rvReqdone]; if (r) { r.done = r.done ? 0 : Date.now(); MT.LS.set('mt-datareq', JSON.stringify(l2)); A.panel('requests'); } }
    else if (d.rvReqdel !== undefined) { if (!confirm('Delete this log entry?')) return; var l3 = reqs(); l3.splice(+d.rvReqdel, 1); MT.LS.set('mt-datareq', JSON.stringify(l3)); A.panel('requests'); }
  });

  A.addPage('consentreg', 'Consent register', A.P2.consentreg, { sub: 'Who agreed to which photo, and until when.', html: consentHtml });
  A.addPage('requests', 'Data requests', A.P2.requests, { sub: 'A private log of requests to see or delete data.', html: reqHtml });
  A.addPage('a11y', 'Accessibility check', A.P2.a11y, { sub: 'Automatic checks for colours and picture descriptions.', html: a11yHtml });
})();
