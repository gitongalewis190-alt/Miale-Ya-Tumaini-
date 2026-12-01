/* Miale ya Tumaini · admin-modules/records.js
   Admin > Overview > Records. One place to find, track and export what visitors have sent.
   - search and filter across the Inbox events and the comments
   - gift-report workflow: New, Matched, Thanked, each with a private note (kept on this device; database proposal in supabase/schema.sql)
   - CSV export of the Inbox, gift reports (with status and notes), comments and visits. Cells that start with = + - @ are neutralised so a spreadsheet cannot run them.
   Everything here is shown only inside the admin. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT || !MT.adm || !MT.adm.addPage) return;
  var A = MT.adm, $ = MT.$, $$ = MT.$$, esc = MT.esc, box = A.panelBox;
  var STAT = [['new', 'New'], ['matched', 'Matched'], ['thanked', 'Thanked']];
  var state = { q: '', kind: 'all', st: 'all' };

  A.P2 = A.P2 || {};
  A.P2.records = '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>';

  function key(e) { return e.t + '|' + (e.d || ''); }
  function gifts() { return MT.jget('mt-gift-st', {}); }
  function setGift(k, patch) { var g = gifts(); g[k] = Object.assign({ s: 'new', n: '' }, g[k], patch, { u: Date.now() }); MT.LS.set('mt-gift-st', JSON.stringify(g)); }
  function isGift(e) { return e.k === 'donate' && /^Gift sent/.test(e.d || ''); }
  function when(t) { return new Date(t).toLocaleString('en-KE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  function kindOf(e) { return isGift(e) ? 'gift' : e.k; }

  /* ---------- CSV ---------- */
  function cell(v) {
    var s = v === null || v === undefined ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  A.csv = function (head, rows) { return '﻿' + [head].concat(rows).map(function (r) { return r.map(cell).join(','); }).join('\r\n') + '\r\n'; };
  function iso(t) { return t ? new Date(t).toISOString() : ''; }
  var EXPORTS = {
    inbox: ['inbox', ['time', 'kind', 'detail'], function () { return MT.events().filter(function (e) { return ['comment', 'donate', 'social', 'early', 'call'].indexOf(e.k) >= 0; }).map(function (e) { return [iso(e.t), kindOf(e), e.d || '']; }); }],
    gifts: ['gift-reports', ['time', 'detail', 'status', 'note', 'updated'], function () { var g = gifts(); return MT.events().filter(isGift).map(function (e) { var x = g[key(e)] || {}; return [iso(e.t), e.d || '', x.s || 'new', x.n || '', iso(x.u)]; }); }],
    comments: ['comments', ['time', 'name', 'message', 'approved', 'consent'], function () { return MT.comments().map(function (c) { return [iso(c.d), c.n || c.name || '', c.m || c.message || '', c.ok ? 'yes' : 'no', c.consent ? 'yes' : '']; }); }],
    visits: ['visits', ['time', 'device', 'language'], function () { return MT.visits().map(function (v) { return [iso(v.t), v.dev || '', v.lang || '']; }); }]
  };
  function exportCsv(id) {
    var x = EXPORTS[id]; if (!x) return;
    var rows = x[2](); A.download('miale-' + x[0] + '-' + MT.dayKey(Date.now()) + '.csv', A.csv(x[1], rows), 'text/csv;charset=utf-8');
    MT.toast(rows.length + ' row' + (rows.length === 1 ? '' : 's') + ' exported', 'ok');
  }

  /* ---------- list ---------- */
  function rowsFor() {
    var q = state.q.trim().toLowerCase(), g = gifts(), out = [];
    MT.events().forEach(function (e) {
      if (['comment', 'donate', 'social', 'early', 'call'].indexOf(e.k) < 0) return;
      var kd = kindOf(e); if (state.kind !== 'all' && state.kind !== kd) return;
      var st = isGift(e) ? (g[key(e)] || {}).s || 'new' : '';
      if (state.st !== 'all' && st !== state.st) return;
      var note = isGift(e) ? (g[key(e)] || {}).n || '' : '';
      if (q && (kd + ' ' + (e.d || '') + ' ' + note).toLowerCase().indexOf(q) < 0) return;
      out.push({ t: e.t, e: e, kd: kd, st: st, note: note });
    });
    if (state.kind === 'all' || state.kind === 'comments') MT.comments().forEach(function (c) {
      if (state.st !== 'all') return;
      var txt = (c.n || c.name || '') + ' ' + (c.m || c.message || ''); if (q && txt.toLowerCase().indexOf(q) < 0) return;
      out.push({ t: c.d, c: c, kd: 'comments' });
    });
    return out.sort(function (a, b) { return b.t - a.t; });
  }
  function draw() {
    var host = $('#recList'); if (!host) return;
    var l = rowsFor(), shown = l.slice(0, 120);
    $('#recCount').textContent = l.length + ' result' + (l.length === 1 ? '' : 's') + (l.length > shown.length ? ' (first ' + shown.length + ' shown)' : '');
    host.innerHTML = shown.length ? shown.map(function (r) {
      if (r.c) return '<article class="note-row"><span class="nb">' + A.ic(A.P.stories || A.P.inbox) + '</span><div><b>Comment from ' + esc(r.c.n || r.c.name || 'a visitor') + (r.c.ok ? '' : ' (waiting for approval)') + '</b><small>' + esc(r.c.m || r.c.message || '') + '</small></div><time>' + esc(when(r.t)) + '</time></article>';
      var e = r.e;
      if (r.kd === 'gift') {
        var k = key(e), sel = STAT.map(function (s) { return '<option value="' + s[0] + '"' + (r.st === s[0] ? ' selected' : '') + '>' + s[1] + '</option>'; }).join('');
        return '<article class="note-row gift" data-gk="' + esc(k) + '"><span class="nb">' + A.ic(A.P.give) + '</span><div><b>Gift reported</b><small>' + esc(e.d || '') + '</small>' +
          '<div class="gift-ed"><select class="in" data-gs aria-label="Status of this gift">' + sel + '</select><input class="in" data-gn maxlength="200" placeholder="Note (private)" aria-label="Note for this gift" value="' + esc(r.note) + '"></div></div><time>' + esc(when(r.t)) + '</time></article>';
      }
      return '<article class="note-row"><span class="nb">' + A.ic(A.P.inbox) + '</span><div><b>' + esc(r.kd) + '</b><small>' + esc(e.d || '') + '</small></div><time>' + esc(when(r.t)) + '</time></article>';
    }).join('') : '<p class="muted" style="margin:0">Nothing matches. Clear the search or the filters.</p>';
  }

  A.addPage('records', 'Records & export', A.P2.records, {
    sub: 'Search everything visitors have sent, follow each gift report through to a thank-you, and export to a spreadsheet.',
    html: function () {
      var kinds = [['all', 'All'], ['gift', 'Gift reports'], ['comments', 'Comments'], ['donate', 'Giving taps'], ['social', 'Social'], ['early', 'Early visits'], ['call', 'Calls']];
      var g = gifts(), cnt = { new: 0, matched: 0, thanked: 0 };
      MT.events().filter(isGift).forEach(function (e) { cnt[(g[key(e)] || {}).s || 'new']++; });
      return box('Gift reports', '<p style="margin:0"><b>' + cnt.new + '</b> new · <b>' + cnt.matched + '</b> matched · <b>' + cnt.thanked + '</b> thanked.</p>', 'New: someone said they sent a gift. Matched: you found it in M-Pesa. Thanked: you have confirmed it with the donor.') +
        box('Find', '<div class="row2"><div class="field"><label for="recQ">Search</label><input class="in" id="recQ" type="search" placeholder="Words, amount, a name…" autocomplete="off"></div>' +
          '<div class="field"><label for="recK">Show</label><select class="in" id="recK">' + kinds.map(function (k) { return '<option value="' + k[0] + '">' + k[1] + '</option>'; }).join('') + '</select></div></div>' +
          '<div class="field" style="max-width:260px"><label for="recS">Gift status</label><select class="in" id="recS"><option value="all">Any</option>' + STAT.map(function (s) { return '<option value="' + s[0] + '">' + s[1] + '</option>'; }).join('') + '</select></div>' +
          '<p class="muted" id="recCount" aria-live="polite" style="margin:0"></p><div id="recList" class="inbox" style="margin-top:10px"></div>') +
        box('Export to a spreadsheet (CSV)', '<div class="dlg-acts">' + [['inbox', 'Inbox'], ['gifts', 'Gift reports with status'], ['comments', 'Comments'], ['visits', 'Visits']].map(function (x) { return '<button type="button" class="btn btn-sm btn-ghost" data-csv="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>',
          'Opens in Excel or Google Sheets. Gift reports can contain phone numbers: keep the file private and delete it when done.');
    },
    after: function () {
      $('#recQ').oninput = function () { state.q = this.value; draw(); };
      $('#recK').onchange = function () { state.kind = this.value; draw(); };
      $('#recS').onchange = function () { state.st = this.value; draw(); };
      $('#recQ').value = state.q; $('#recK').value = state.kind; $('#recS').value = state.st;
      draw();
    }
  });

  document.addEventListener('change', function (e) {
    var row = e.target.closest && e.target.closest('[data-gk]'); if (!row || A.cur() !== 'records') return;
    if (e.target.matches('[data-gs]')) { setGift(row.dataset.gk, { s: e.target.value }); MT.toast('Marked ' + e.target.value, 'ok'); }
    else if (e.target.matches('[data-gn]')) { setGift(row.dataset.gk, { n: e.target.value.slice(0, 200) }); MT.toast('Note saved', 'ok'); }
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-csv]'); if (b) exportCsv(b.dataset.csv);
  });
  A.recordsTest = { csv: A.csv };
})();
