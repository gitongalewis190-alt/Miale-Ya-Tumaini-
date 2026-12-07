/* Miale ya Tumaini · admin-modules/weekly.js
   The weekly-return system for staff: a reason to open the admin every Monday.
   Pages: This week (Monday briefing, impact moment, gift queue, freshness score, wins, seasonal prompts), Calendar, Monthly report, Message delivery.
   Rules kept: no invented figures (every number is counted from the site's own records), the impact moment is typed by staff, message wording is a PLACEHOLDER for the organisation
   to approve (CONTENT-TODO.md), and live sending by email (Brevo) or WhatsApp/SMS (Twilio) is NOT CONNECTED. This page builds the settings and shows previews only.
   Staff phone numbers and emails are kept on this device, never in the public content row. API keys never live in the site: they belong in Supabase function secrets.
   Stored in S: impactMoment, cal (calendar entries), channels (switches only). */
(function () {
  'use strict';
  var MT = window.MT, A = MT && MT.adm; if (!A || !A.addPage) return;
  var $ = MT.$, $$ = MT.$$, esc = MT.esc, box = A.panelBox;
  var DAY = 86400000;
  A.P2 = A.P2 || {};
  A.P2.weekly = '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4M8 14h3"/>';
  A.P2.calendar = '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 2v4M16 2v4M8 13h2M12 13h2M8 17h2"/>';
  A.P2.report = '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>';
  A.P2.delivery = '<path d="M3 6h18v12H3z"/><path d="m3 7 9 6 9-6"/>';

  function S() { return MT.S(); }
  function startOfDay(t) { var d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); }
  function weekStart(t) { var d = new Date(startOfDay(t)), k = (d.getDay() + 6) % 7; return d.getTime() - k * DAY; }
  function fmt(t) { return new Date(t).toLocaleDateString('en-KE', { day: 'numeric', month: 'short' }); }

  /* ---------- counting. Only what the site really recorded. ---------- */
  function between(list, a, b) { return list.filter(function (x) { return x.t >= a && x.t < b; }); }
  function counts(a, b) {
    var ev = between(MT.events(), a, b), vs = between(MT.visits(), a, b), cm = (MT.comments() || []).filter(function (c) { return c.d >= a && c.d < b; });
    function k(n) { return ev.filter(function (e) { return e.k === n; }).length; }
    var gifts = ev.filter(function (e) { return e.k === 'donate' && /^Gift sent/.test(e.d || ''); }).length;
    var media = (MT.MEDIA() || []).filter(function (m) { return m.date >= a && m.date < b; });
    return { visits: vs.length, gifts: gifts, give: k('donate'), calls: k('call'), comments: cm.length, plays: k('play'), shares: k('social'), photos: media.filter(function (m) { return m.kind === 'img' || !m.kind; }).length, audio: media.filter(function (m) { return m.kind === 'audio'; }).length };
  }
  function arrow(n, o) { return n > o ? '<span class="okt">▲ ' + (n - o) + '</span>' : n < o ? '<span class="warnt">▼ ' + (o - n) + '</span>' : '<span class="muted">same</span>'; }

  /* ---------- freshness: when did each important part of the site last change? (from the Activity log) ---------- */
  var TRACK = [['figures', 'Impact figures'], ['programmes', 'Programmes'], ['testimonials', 'Stories'], ['faq', 'Questions'], ['helplines', 'Help lines'], ['give', 'Giving details'], ['contact', 'Contact'], ['hero', 'Home page words']];
  function lastEdit(key) {
    var lab = MT.keyLabel(key), best = 0;
    (S().log || []).forEach(function (l) { if (l.what && l.what.indexOf(lab) >= 0 && l.t > best) best = l.t; });
    return best;
  }
  function freshness() {
    var rows = TRACK.map(function (t) { var e = lastEdit(t[0]), age = e ? (Date.now() - e) / DAY : null; return { k: t[0], n: t[1], age: age, ok: age !== null && age <= 90 }; });
    var photos = (MT.MEDIA() || []).filter(function (m) { return (m.kind === 'img' || !m.kind) && Date.now() - m.date < 90 * DAY; }).length;
    rows.push({ k: 'images', n: 'Photos (a new one in the last 90 days)', age: photos ? 0 : null, ok: photos > 0 });
    var ok = rows.filter(function (r) { return r.ok; }).length;
    return { score: Math.round(ok / rows.length * 100), rows: rows };
  }

  /* ---------- seasonal prompts: general calendar moments, to be checked by the organisation ---------- */
  var SEASON = [
    { m: 2, d: 8, t: 'International Women’s Day (8 March)', idea: 'A short story about the parents’ Empowerment Training, with consent.' },
    { m: 5, d: 16, t: 'Day of the African Child (16 June)', idea: 'A notice or a story about the children you serve.' },
    { m: 10, d: 20, t: 'World Children’s Day (20 November)', idea: 'Thank supporters and share one moment from the year.' },
    { m: 11, d: 1, t: 'Giving season (December)', idea: 'Check that the Give section and the M-Pesa details are right before supporters arrive.' },
    { m: 3, d: 1, t: 'April school holidays', idea: 'Tell families what Holiday programme activities are planned. (Check the dates with the school calendar.)' },
    { m: 7, d: 1, t: 'August school holidays', idea: 'The same: share the holiday activities. (Check the dates.)' },
    { m: 11, d: 10, t: 'December school holidays', idea: 'Share the holiday activities and thank the team. (Check the dates.)' }
  ];
  function nextSeason() {
    var now = new Date(), out = SEASON.map(function (s) { var y = now.getFullYear(), t = new Date(y, s.m, s.d).getTime(); if (t < startOfDay(Date.now()) - 7 * DAY) t = new Date(y + 1, s.m, s.d).getTime(); return { t: t, title: s.t, idea: s.idea }; });
    return out.sort(function (a, b) { return a.t - b.t; }).filter(function (x) { return x.t - Date.now() < 60 * DAY; });
  }

  /* ---------- next best task ---------- */
  function tasks() {
    var out = [], pend = A.comments ? A.comments.pending().length : 0;
    if (pend) out.push(['Approve ' + pend + ' comment' + (pend > 1 ? 's' : ''), 'approvals']);
    var gifts = MT.events().filter(function (e) { return e.k === 'donate' && /^Gift sent/.test(e.d || ''); }), st = MT.jget('mt-gift-st', {});
    var newG = gifts.filter(function (e) { var x = st[e.t + '|' + (e.d || '')]; return !x || x.s === 'new'; }).length;
    if (newG) out.push(['Match ' + newG + ' gift report' + (newG > 1 ? 's' : ''), 'records']);
    var H = MT.get('help') || {}; if (!H.verified) out.push(['Check the help-line numbers and tick “verified”', 'helplines']);
    var m = S().impactMoment; if (!m || !m.text || Date.now() - (m.t || 0) > 7 * DAY) out.push(['Write this week’s impact moment', 'weekly']);
    var f = freshness().rows.filter(function (r) { return !r.ok; })[0]; if (f && f.k !== 'images') out.push(['Look over “' + f.n + '” (not changed in 90 days)', f.k === 'testimonials' ? 'stories' : f.k === 'figures' ? 'impact' : f.k === 'hero' ? 'content' : f.k]);
    return out;
  }
  A.nextTask = function () { return tasks()[0] || null; };
  A.tasks = tasks;

  /* ---------- the Monday briefing text (for the screen, and for a message once sending is connected) ---------- */
  function briefing() {
    var w0 = weekStart(Date.now()) - 7 * DAY, w1 = w0 + 7 * DAY, p0 = w0 - 7 * DAY, a = counts(w0, w1), b = counts(p0, w0), pend = A.comments ? A.comments.pending().length : 0;
    var lines = ['Week of ' + fmt(w0) + ' to ' + fmt(w1 - DAY) + '.', a.visits + ' visits to the site (' + b.visits + ' the week before).', a.gifts + ' gift report' + (a.gifts === 1 ? '' : 's') + ' from visitors, to match with M-Pesa.', a.comments + ' new comment' + (a.comments === 1 ? '' : 's') + ', ' + pend + ' waiting for approval.'];
    var im = S().impactMoment; if (im && im.text) lines.push('Moment of the week: ' + im.text);
    return { a: a, b: b, lines: lines, w0: w0, w1: w1 };
  }

  function weeklyHtml() {
    var B = briefing(), fr = freshness(), im = S().impactMoment || { text: '', ok: false }, seasons = nextSeason(), ts = tasks();
    var gifts = MT.events().filter(function (e) { return e.k === 'donate' && /^Gift sent/.test(e.d || ''); }), st = MT.jget('mt-gift-st', {});
    var queue = gifts.filter(function (e) { var x = st[e.t + '|' + (e.d || '')]; return !x || x.s !== 'thanked'; }).slice(0, 6);
    var wins = [];
    if (B.a.visits > B.b.visits) wins.push('More visits than the week before.'); if (B.a.gifts) wins.push(B.a.gifts + ' people said they had sent a gift.'); if (B.a.comments) wins.push(B.a.comments + ' visitor' + (B.a.comments > 1 ? 's' : '') + ' wrote to you.'); if (B.a.plays) wins.push('Recordings and films were played ' + B.a.plays + ' times.'); if (B.a.photos + B.a.audio) wins.push('You added ' + (B.a.photos + B.a.audio) + ' new photo or recording.');
    var big = '<div class="wk-top">' + [['Visits', B.a.visits, B.b.visits], ['Gift reports', B.a.gifts, B.b.gifts], ['Comments', B.a.comments, B.b.comments], ['Calls tapped', B.a.calls, B.b.calls]].map(function (x) { return '<div class="wk-stat"><b>' + x[1] + '</b><span>' + x[0] + '</span>' + arrow(x[1], x[2]) + '</div>'; }).join('') + '</div>';
    return box('Your Monday briefing', '<p class="muted" style="margin:0 0 10px">Last week, counted from what the site recorded. Nothing here is estimated. When the database is not connected, only this device’s own taps are counted.</p>' + big +
      '<ul class="ar-list">' + B.lines.map(function (l) { return '<li>' + esc(l) + '</li>'; }).join('') + '</ul>' +
      '<p style="margin:12px 0 0"><button type="button" class="btn btn-sm btn-ghost" data-wk-copy="1">Copy as a message</button> <a class="btn btn-sm btn-ghost" href="#/admin/delivery">Send it automatically (not connected)</a></p>') +
      box('What to do next', ts.length ? '<ul class="ar-list">' + ts.slice(0, 5).map(function (t, i) { return '<li><a class="btn btn-sm' + (i ? ' btn-ghost' : '') + '" href="#/admin/' + t[1] + '">' + esc(t[0]) + '</a></li>'; }).join('') + '</ul>' : '<p class="muted" style="margin:0">You are all caught up.</p>') +
      box('Impact moment of the week', '<p class="muted" style="margin:0 0 8px">One true, small moment from this week, in your own words. No names or details that could identify a child. It is kept for your report and is not shown on the site unless you copy it somewhere.</p><textarea class="in" rows="3" maxlength="400" data-wk-moment="1" placeholder="For example: “The Holiday group finished their drawing project today.”">' + esc(im.text || '') + '</textarea><p class="muted" style="margin:6px 0 0;font-size:.85rem" id="wkmo">' + (im.t ? 'Saved ' + new Date(im.t).toLocaleString('en-KE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '') + '</p>') +
      box('Gift queue', queue.length ? '<div class="hlist">' + queue.map(function (e) { var x = st[e.t + '|' + (e.d || '')] || { s: 'new' }; return '<div class="hrow"><div><b>' + esc(String(e.d).slice(0, 70)) + '</b><small>' + fmt(e.t) + ' · ' + esc(x.s) + '</small></div></div>'; }).join('') + '</div><p style="margin:10px 0 0"><a class="btn btn-sm" href="#/admin/records">Match and thank in Records</a> <button type="button" class="btn btn-sm btn-ghost" data-wk-thanks="1">Copy a thank-you note</button></p>' : '<p class="muted" style="margin:0">No gift is waiting for a thank-you.</p>', 'A gift report means a visitor tapped “I have sent it”. Match it with your M-Pesa statement before you thank.') +
      box('Freshness score: ' + fr.score + '%', '<p class="muted" style="margin:0 0 8px">How much of the important content you have looked at in the last 90 days. A stale site makes visitors doubt it.</p><div class="wk-bar" role="img" aria-label="' + fr.score + ' percent"><i style="width:' + fr.score + '%"></i></div><ul class="ar-list" style="margin-top:10px">' + fr.rows.map(function (r) { return '<li class="' + (r.ok ? 'okt' : 'warnt') + '">' + (r.ok ? '✓ ' : '! ') + esc(r.n) + (r.age !== null && r.k !== 'images' ? ' <small>· ' + Math.round(r.age) + ' days ago</small>' : r.ok ? '' : ' <small>· not edited yet</small>') + '</li>'; }).join('') + '</ul>') +
      box('Wins', wins.length ? '<ul class="ar-list">' + wins.map(function (w) { return '<li class="okt">★ ' + esc(w) + '</li>'; }).join('') + '</ul>' : '<p class="muted" style="margin:0">Wins appear here as the week fills up.</p>') +
      box('Coming up', seasons.length ? '<ul class="ar-list">' + seasons.map(function (s) { return '<li><b>' + esc(s.title) + '</b> <small>· ' + fmt(s.t) + '</small><br>' + esc(s.idea) + ' <button type="button" class="btn btn-sm btn-ghost" data-wk-addcal="' + s.t + '|' + esc(s.title) + '">Add to calendar</button></li>'; }).join('') + '</ul>' : '<p class="muted" style="margin:0">Nothing in the next two months.</p>', 'These are general reminders for you to check, not facts about the organisation.');
  }

  /* ---------- calendar ---------- */
  function sched() {
    var out = [];
    [['testimonials', 'Story'], ['videos', 'Video link'], ['faq', 'Question']].forEach(function (g) { (MT.get(g[0]) || []).forEach(function (it) { if (it.pub && Date.parse(it.pub) > Date.now()) out.push({ t: Date.parse(it.pub), title: g[1] + ': ' + String(it.name || it.t || it.q || '').slice(0, 40), auto: 1 }); }); });
    var n = MT.get('notice'); if (n && n.pub && Date.parse(n.pub) > Date.now()) out.push({ t: Date.parse(n.pub), title: 'Site notice goes live', auto: 1 });
    var mm = S().mm || {}; Object.keys(mm).forEach(function (id) { var x = mm[id]; if (x.pub && Date.parse(x.pub) > Date.now()) out.push({ t: Date.parse(x.pub), title: 'Recording or clip goes live', auto: 1 }); });
    return out;
  }
  function calHtml() {
    var cal = (S().cal || []).map(function (c, i) { return { t: Date.parse(c.date), title: c.title, i: i, done: c.done }; }).concat(sched()).sort(function (a, b) { return a.t - b.t; });
    var rows = cal.map(function (c) { return '<div class="hrow"><div><b' + (c.done ? ' style="text-decoration:line-through"' : '') + '>' + esc(c.title) + '</b><small>' + new Date(c.t).toLocaleDateString('en-KE', { weekday: 'short', day: 'numeric', month: 'short' }) + (c.auto ? ' · scheduled in the admin' : '') + '</small></div>' + (c.auto ? '' : '<div class="item-a"><button type="button" class="btn btn-sm btn-ghost" data-wk-done="' + c.i + '">' + (c.done ? 'Undo' : 'Done') + '</button><button type="button" class="ibtn-s danger" data-wk-delcal="' + c.i + '" aria-label="Remove">' + A.ic(A.P.x) + '</button></div>') + '</div>'; }).join('');
    return box('Add to the calendar', '<div class="wk-add"><input class="in" id="wkd" type="date" aria-label="Date"><input class="in" id="wkt" maxlength="80" placeholder="What is planned?" aria-label="What is planned"><button type="button" class="btn" data-wk-addnow="1">Add</button></div>') +
      box('Plan', rows ? '<div class="hlist">' + rows + '</div>' : '<p class="muted" style="margin:0">Nothing planned yet. Items you schedule in the admin appear here by themselves.</p>');
  }

  /* ---------- monthly report ---------- */
  var repM = null;
  function monthRange(off) { var d = new Date(); d = new Date(d.getFullYear(), d.getMonth() + off, 1); return [d.getTime(), new Date(d.getFullYear(), d.getMonth() + 1, 1).getTime(), d]; }
  function reportData() {
    var r = monthRange(repM === null ? -1 : repM), c = counts(r[0], r[1]), im = S().impactMoment;
    return { r: r, c: c, label: r[2].toLocaleDateString('en-KE', { month: 'long', year: 'numeric' }), moment: im && im.text ? im.text : '' };
  }
  function reportHtml() {
    var R = reportData(), brand = MT.get('brand').name;
    var tbl = [['Visits to the site', R.c.visits], ['Gift reports from visitors', R.c.gifts], ['Calls tapped', R.c.calls], ['Comments received', R.c.comments], ['Recordings and films played', R.c.plays], ['Photos added', R.c.photos], ['Recordings added', R.c.audio]];
    return box('Pick the month', '<div class="wk-add"><select class="in" data-wk-month="1" aria-label="Month">' + [-1, 0, -2, -3, -4, -5].map(function (o) { var d = monthRange(o)[2]; return '<option value="' + o + '"' + ((repM === null ? -1 : repM) === o ? ' selected' : '') + '>' + esc(d.toLocaleDateString('en-KE', { month: 'long', year: 'numeric' })) + '</option>'; }).join('') + '</select><button type="button" class="btn btn-sm" data-wk-print="1">Print or save as PDF</button><button type="button" class="btn btn-sm btn-ghost" data-wk-csv="1">Download CSV</button></div>') +
      '<section class="panel wk-report" id="wkreport"><h3>' + esc(brand) + ': report for ' + esc(R.label) + '</h3><p class="muted">Counted from what the site recorded. Gift reports are visitors’ own reports and must be matched with your M-Pesa statement. Nothing here is estimated.</p><table class="wk-tbl"><tbody>' + tbl.map(function (x) { return '<tr><th scope="row">' + esc(x[0]) + '</th><td>' + x[1] + '</td></tr>'; }).join('') + '</tbody></table>' + (R.moment ? '<h4>Moment of the week</h4><p>' + esc(R.moment) + '</p>' : '') + '<p class="muted" style="font-size:.85rem">Prepared ' + new Date().toLocaleDateString('en-KE') + '.</p></section>';
  }

  /* ---------- message delivery: settings and previews only ---------- */
  var WORD = 'Habari, this is your Miale ya Tumaini weekly note. (PLACEHOLDER wording: the organisation must approve it before anything is sent.)';
  function deliveryHtml() {
    var ch = S().channels || {}, rec = MT.jget('mt-staff-rec', { email: '', wa: '', sms: '' }), B = briefing();
    function row(k, name, what, extra) { return '<div class="ctl-row"><div><b>' + esc(name) + '</b><small>' + esc(what) + '</small></div><label class="tog"><input type="checkbox" data-wk-ch="' + k + '"' + (ch[k] ? ' checked' : '') + ' aria-label="' + esc(name) + '"><span>' + (ch[k] ? 'Wanted' : 'Off') + '</span></label></div>' + (extra || ''); }
    return '<div class="lib-alert"><p><b>Status: not yet connected.</b> Nothing is sent from the site. These settings and previews are ready for when the organisation supplies the Brevo and Twilio accounts. No key is ever stored in the site: it goes into the Supabase function secrets.</p></div>' +
      box('What to send, and to whom (staff only)', row('briefing', 'Monday briefing to staff', 'The summary above, every Monday morning.') + row('gift', 'A nudge when a gift report arrives', 'So thanks go out the same day.') + row('report', 'Monthly report', 'The first day of each month.') +
        '<div class="field"><label for="wkem">Staff email (kept on this device only)</label><input class="in" id="wkem" type="email" data-wk-rec="email" value="' + esc(rec.email) + '"></div><div class="field"><label for="wkwa">Staff WhatsApp or phone (kept on this device only)</label><input class="in" id="wkwa" type="tel" data-wk-rec="wa" value="' + esc(rec.wa) + '"></div><p class="muted" style="margin:0;font-size:.85rem">Staff contacts are not saved in the public content. When sending is connected they move to a private, admin-only table (supabase/migrations).</p>') +
      box('Preview of the message', '<pre class="wk-pre">' + esc(WORD + '\n\n' + B.lines.join('\n')) + '</pre><p class="muted" style="margin:0;font-size:.85rem">Wording is a placeholder. Edit it with the organisation before connecting.</p>') +
      box('What the organisation needs to provide', '<ul class="ar-list"><li>A Brevo account and sender address (email).</li><li>A Twilio account and a WhatsApp or SMS sender (WhatsApp needs approved message templates).</li><li>Approval of the exact message wording.</li><li>The staff who should receive each message.</li></ul><p class="muted" style="margin:8px 0 0;font-size:.85rem">Then deploy <code>supabase/functions/notify</code> and set its secrets. See DATA.md.</p>');
  }

  function copy(text, ok) { (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { MT.toast(ok || 'Copied', 'ok'); }, function () { MT.toast('Could not copy. Select the text and copy it.', 'err'); }); }
  var momT;
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#apanel button'); if (!b) return; var d = b.dataset, s = S();
    if (d.wkCopy) copy(WORD + '\n\n' + briefing().lines.join('\n'), 'Message copied');
    else if (d.wkThanks) copy('Asante sana for your gift to Miale ya Tumaini. (PLACEHOLDER: the organisation approves the exact thank-you wording.)', 'Note copied');
    else if (d.wkAddcal) { var q = d.wkAddcal.split('|'); s.cal = s.cal || []; s.cal.push({ date: new Date(+q[0]).toISOString().slice(0, 10), title: q.slice(1).join('|') }); MT.saveS(); MT.toast('Added to the calendar', 'ok'); }
    else if (d.wkAddnow) { var dt = $('#wkd').value, t = $('#wkt').value.trim(); if (!dt || !t) { MT.toast('Add a date and a note', 'err'); return; } s.cal = s.cal || []; s.cal.push({ date: dt, title: t }); MT.saveS(); MT.logAct('Added to the calendar'); A.panel('calendar'); }
    else if (d.wkDone !== undefined) { var c = (s.cal || [])[+d.wkDone]; if (c) { c.done = !c.done; MT.saveS(); A.panel('calendar'); } }
    else if (d.wkDelcal !== undefined) { (s.cal || []).splice(+d.wkDelcal, 1); MT.saveS(); A.panel('calendar'); }
    else if (d.wkPrint) { document.body.classList.add('print-report'); window.print(); setTimeout(function () { document.body.classList.remove('print-report'); }, 500); }
    else if (d.wkCsv) { var R = reportData(); A.download('miale-report-' + R.r[2].toISOString().slice(0, 7) + '.csv', A.csv(['measure', 'value'], [['Visits', R.c.visits], ['Gift reports', R.c.gifts], ['Calls tapped', R.c.calls], ['Comments', R.c.comments], ['Plays', R.c.plays], ['Photos added', R.c.photos], ['Recordings added', R.c.audio]]), 'text/csv;charset=utf-8'); }
  });
  document.addEventListener('input', function (e) {
    var el = e.target; if (!el.dataset || !el.closest || !el.closest('#apanel')) return;
    if (el.dataset.wkMoment) { clearTimeout(momT); momT = setTimeout(function () { var s = S(); s.impactMoment = { text: el.value.trim().slice(0, 400), t: Date.now() }; MT.saveS(); MT.flash(); var o = $('#wkmo'); if (o) o.textContent = 'Saved ' + new Date().toLocaleTimeString('en-KE', { hour: '2-digit', minute: '2-digit' }); }, 500); }
    else if (el.dataset.wkRec) { var r = MT.jget('mt-staff-rec', { email: '', wa: '', sms: '' }); r[el.dataset.wkRec] = el.value.trim(); MT.LS.set('mt-staff-rec', JSON.stringify(r)); }
  });
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el.dataset || !el.closest || !el.closest('#apanel')) return;
    if (el.dataset.wkCh) { var s = S(); s.channels = s.channels || {}; s.channels[el.dataset.wkCh] = el.checked; MT.saveS(); MT.logAct('Message delivery wish: ' + el.dataset.wkCh + (el.checked ? ' wanted' : ' off') + ' (not connected)'); A.panel('delivery'); }
    else if (el.dataset.wkMonth) { repM = +el.value; A.panel('report'); }
  });

  A.addPage('weekly', 'This week', A.P2.weekly, { sub: 'Your Monday briefing, gift queue and what to do next.', html: weeklyHtml });
  A.addPage('calendar', 'Content calendar', A.P2.calendar, { sub: 'What is planned, and what the site will publish by itself.', html: calHtml });
  A.addPage('report', 'Monthly report', A.P2.report, { sub: 'A printable summary counted from the site’s own records.', html: reportHtml });
  A.addPage('delivery', 'Message delivery', A.P2.delivery, { sub: 'Email and WhatsApp settings. Not yet connected.', html: deliveryHtml });
  A.weekly = { briefing: briefing, freshness: freshness };
})();
