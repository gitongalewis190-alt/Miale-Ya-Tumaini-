/* Miale ya Tumaini · admin-modules/home.js
   The admin's front door and ways of finding things:
   - Overview gets a big search bar, the next-task card and a setup progress ring on top
   - Guided setup page: the order to do things in, with each step ticked from real data
   - Command palette extras (Ctrl K): switches and actions, not just pages
   - Simple / Advanced view and role views (a convenience on this device: they hide pages from the menu, they are NOT access control. Real roles arrive with sign-in)
   - Help bubbles (?) on pages that need one
   - Admin in Kiswahili: the menu and the common labels are translated word for word from a dictionary. Anything not in the dictionary stays in English. Needs a Kiswahili speaker's review.
   Sign-in is not touched. */
(function () {
  'use strict';
  var MT = window.MT, A = MT && MT.adm; if (!A || !A.addPage) return;
  var $ = MT.$, $$ = MT.$$, esc = MT.esc, box = A.panelBox;
  A.P2 = A.P2 || {};
  A.P2.setup = '<path d="M5 12l4 4 10-10"/><circle cx="12" cy="12" r="10" opacity=".35"/>';
  function S() { return MT.S(); }

  /* ---------- setup steps, ticked from real data ---------- */
  function steps() {
    var s = S(), g = MT.get, mm = s.mm || {}, imgs = (MT.MEDIA() || []).filter(function (m) { return m.kind === 'img' || !m.kind; });
    var okImg = imgs.some(function (m) { return MT.imgAllowed(m); }), H = g('help') || {}, GV = g('give') || {};
    var hero = (MT.heroCfg().order || []).length || s.slots && s.slots.hero;
    return [
      { id: 'brand', t: 'Check the name and the way to reach you', d: 'Organisation name, phone numbers and email.', page: 'contact', done: !!lastEdit('contact') || !!lastEdit('brand') },
      { id: 'photo', t: 'Add your first photo', d: 'Faces are hidden for you automatically. You confirm consent.', page: 'images', done: okImg },
      { id: 'hero', t: 'Choose the home page photo', d: 'One photo, or a slider.', page: 'hero', done: !!hero },
      { id: 'give', t: 'Add your M-Pesa details', d: 'The giving card shows them. The site does not take money.', page: 'give', done: !!(GV.mpesa || GV.link || GV.account) },
      { id: 'help', t: 'Check the help-line numbers', d: 'Tick “verified” once you have called them.', page: 'helplines', done: !!H.verified },
      { id: 'figures', t: 'Confirm the impact figures', d: 'Only numbers from your own records.', page: 'impact', done: !!lastEdit('figures') },
      { id: 'story', t: 'Write or record a first story', d: 'A written story, or a recording from Media > Audio.', page: 'stories', done: !!lastEdit('testimonials') || (MT.MEDIA() || []).some(function (m) { return m.kind === 'audio'; }) },
      { id: 'launch', t: 'Go through the Launch checklist', d: 'The last look before visitors arrive.', page: 'launch', done: false }
    ];
  }
  function lastEdit(key) { var lab = MT.keyLabel(key); return (S().log || []).some(function (l) { return l.what && l.what.indexOf(lab) >= 0; }); }
  function ring(n, of, size) {
    size = size || 64; var r = size / 2 - 6, c = 2 * Math.PI * r, f = of ? n / of : 0;
    return '<svg class="home-ring" width="' + size + '" height="' + size + '" viewBox="0 0 ' + size + ' ' + size + '" role="img" aria-label="' + n + ' of ' + of + ' steps done"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="var(--line-strong)" stroke-width="6"/><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="var(--blue)" stroke-width="6" stroke-linecap="round" stroke-dasharray="' + (c * f).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/><text x="50%" y="50%" text-anchor="middle" dy=".35em" font-weight="800" font-size="' + size * .27 + '" fill="currentColor">' + n + '/' + of + '</text></svg>';
  }
  function setupHtml() {
    var st = steps(), n = st.filter(function (x) { return x.done; }).length, next = st.filter(function (x) { return !x.done; })[0];
    return '<section class="panel home-head">' + ring(n, st.length, 84) + '<div><h3 style="margin:0">' + (next ? 'Next: ' + esc(next.t) : 'Everything on the list is done') + '</h3><p class="muted" style="margin:4px 0 0">' + (next ? esc(next.d) : 'Keep the site fresh from “This week”.') + '</p>' + (next ? '<p style="margin:10px 0 0"><a class="btn" href="#/admin/' + next.page + '">Do this now</a></p>' : '') + '</div></section>' +
      box('Your setup path', '<ol class="home-steps">' + st.map(function (x, i) { return '<li class="' + (x.done ? 'done' : '') + '"><span class="home-n">' + (x.done ? '✓' : i + 1) + '</span><div><b>' + esc(x.t) + '</b><small>' + esc(x.d) + '</small></div><a class="btn btn-sm ' + (x.done ? 'btn-ghost' : '') + '" href="#/admin/' + x.page + '">' + (x.done ? 'Open' : 'Start') + '</a></li>'; }).join('') + '</ol>', 'Ticks come from what you have actually done. The last step is yours to confirm.');
  }

  /* ---------- Overview header: search, next task, ring ---------- */
  function overviewTop() {
    var st = steps(), n = st.filter(function (x) { return x.done; }).length, t = A.nextTask ? A.nextTask() : null, f = S().flags || {};
    var alerts = (f.panic ? '<a class="home-alert" href="#/admin/controls">Panic switch is ON: photos of people are hidden</a>' : '') + (f.maint ? '<a class="home-alert" href="#/admin/controls">The maintenance page is showing to visitors</a>' : '');
    return '<section class="panel home-top">' + alerts +
      '<form class="home-search" role="search" data-home-search="1"><label class="sr-only" for="homeq">Search the admin</label><input class="in" id="homeq" type="search" placeholder="Search pages and actions" autocomplete="off"><button type="submit" class="btn">Search</button></form>' +
      '<div class="home-cards"><a class="home-card" href="#/admin/' + (t ? t[1] : 'weekly') + '"><small>Your next task</small><b>' + esc(t ? t[0] : 'You are all caught up') + '</b></a>' +
      '<a class="home-card" href="#/admin/setup">' + ring(n, st.length, 56) + '<span><small>Setup</small><b>' + (n === st.length ? 'Complete' : (st.length - n) + ' steps to go') + '</b></span></a>' +
      '<a class="home-card" href="#/admin/weekly"><small>This week</small><b>Monday briefing and gift queue</b></a></div></section>';
  }

  /* ---------- palette extras ---------- */
  A.cmdExtra = function () {
    var f = S().flags || {};
    return [
      { label: f.panic ? 'Panic switch: switch OFF' : 'Panic switch: hide photos of people', sub: 'Action', go: 'x:panic' },
      { label: f.maint ? 'Maintenance page: switch OFF' : 'Maintenance page: switch ON', sub: 'Action', go: 'x:maint' },
      { label: 'Go to my next task', sub: 'Action', go: 'x:next' },
      { label: mode() === 'simple' ? 'Show every page (Advanced view)' : 'Show fewer pages (Simple view)', sub: 'Action', go: 'x:mode' },
      { label: lang() === 'sw' ? 'Admin in English' : 'Admin kwa Kiswahili', sub: 'Action', go: 'x:lang' },
      { label: 'Reset the appearance to the default look', sub: 'Action', go: 'x:resetlook' },
      { label: 'Ask ARTEN', sub: 'Action', go: 'x:arten' }
    ];
  };
  A.cmdRun = function (k) {
    var f = S().flags || {};
    if (k === 'panic') { if (!f.panic && !confirm('Hide every photo, film and clip that shows people, for all visitors?')) return; MT.setFlag('panic', f.panic ? undefined : true, 'Panic switch'); MT.toast(f.panic ? 'Photos are back' : 'Photos of people are hidden', 'ok'); }
    else if (k === 'maint') { if (!f.maint && !confirm('Show the maintenance page to every visitor?')) return; MT.setFlag('maint', f.maint ? undefined : true, 'Maintenance page'); MT.toast(f.maint ? 'Site is open' : 'Maintenance page is showing', 'ok'); }
    else if (k === 'next') { var t = A.nextTask(); location.hash = '#/admin/' + (t ? t[1] : 'weekly'); }
    else if (k === 'mode') { setMode(mode() === 'simple' ? 'advanced' : 'simple'); }
    else if (k === 'lang') { setLang(lang() === 'sw' ? 'en' : 'sw'); }
    else if (k === 'resetlook') { var s0 = S(); if (!confirm('Put colours, shapes, type, motion and sound back to the default look? Your words, photos and everything else stay.')) return; s0.col = {}; s0.look = {}; MT.saveS(); MT.applyColors(); MT.applyLook(); MT.logAct('Reset the appearance to the default look'); MT.toast('Default look restored', 'ok'); A.panel(A.cur()); }
    else if (k === 'arten') { var b = $('#advisor'); if (b) b.click(); }
  };
  document.addEventListener('submit', function (e) {
    var f = e.target.closest && e.target.closest('[data-home-search]'); if (!f) return; e.preventDefault();
    A.openPalette(); setTimeout(function () { var q = $('#cmdkq'); if (q) { q.value = $('#homeq').value; q.dispatchEvent(new Event('input')); } }, 60);
  });

  /* ---------- simple / advanced, and role views (device convenience) ---------- */
  var ADV = ['storage', 'data', 'activity', 'appearance', 'team', 'records', 'consentreg', 'requests', 'a11y', 'delivery', 'report', 'calendar', 'type', 'shapes', 'sounds', 'motion', 'language', 'trash'];
  var ROLES = { all: { n: 'Everything', pages: null }, editor: { n: 'Editor (words and photos)', pages: ['overview', 'weekly', 'setup', 'content', 'programmes', 'impact', 'stories', 'notice', 'faq', 'images', 'hero', 'audio', 'video', 'shorts', 'approvals', 'trash', 'guide', 'calendar'] }, comms: { n: 'Communications', pages: ['overview', 'weekly', 'setup', 'notice', 'stories', 'images', 'hero', 'audio', 'video', 'shorts', 'approvals', 'calendar', 'report', 'inbox', 'guide'] }, finance: { n: 'Gifts and records', pages: ['overview', 'weekly', 'inbox', 'records', 'give', 'report', 'consentreg', 'requests', 'guide'] } };
  function mode() { return MT.LS.get('mt-adm-mode') || 'advanced'; }
  function role() { var r = MT.LS.get('mt-adm-role') || 'all'; return ROLES[r] ? r : 'all'; }
  function setMode(m) { MT.LS.set('mt-adm-mode', m); if (A.renderNav) A.renderNav(); MT.toast(m === 'simple' ? 'Simple view: fewer pages in the menu' : 'Advanced view: every page', 'ok'); A.panel(A.cur()); }
  A.navVisible = function (id) {
    if (A.cur() === id) return true;
    var r = ROLES[role()]; if (r.pages && r.pages.indexOf(id) < 0) return false;
    if (mode() === 'simple' && ADV.indexOf(id) >= 0) return false;
    return true;
  };

  /* ---------- Kiswahili for the admin ---------- */
  var SW = { 'Statistics': 'Takwimu', 'Help & shortcuts': 'Msaada na njia za mkato', 'Records & reports': 'Rekodi na ripoti', 'Stories & comments': 'Hadithi na maoni', 'Overview': 'Muhtasari', 'Inbox': 'Kikasha', 'Records': 'Rekodi', 'Website': 'Tovuti', 'Media': 'Vyombo vya habari', 'Settings': 'Mipangilio', 'Guide': 'Mwongozo', 'Content': 'Maudhui', 'Programmes': 'Programu', 'Impact': 'Athari', 'Stories': 'Hadithi', 'Site notice': 'Tangazo la tovuti', 'Questions (FAQ)': 'Maswali (FAQ)', 'Help lines': 'Nambari za msaada', 'Images': 'Picha', 'Home photo & slider': 'Picha ya mwanzo', 'Audio': 'Sauti', 'Video': 'Video', 'Short clips': 'Klipu fupi', 'Identity': 'Utambulisho', 'Experience': 'Uzoefu', 'Business': 'Biashara', 'Admin': 'Usimamizi', 'Colours': 'Rangi', 'Give': 'Changia', 'Contact': 'Mawasiliano', 'Language': 'Lugha', 'Team': 'Timu', 'Activity': 'Shughuli', 'Launch': 'Uzinduzi', 'Back': 'Rudi', 'Pinned': 'Zilizobandikwa', 'Recent': 'Za hivi karibuni', 'Sections': 'Sehemu', 'History': 'Historia', 'Pin': 'Bandika', 'Pinned ': 'Imebandikwa', 'Save': 'Hifadhi', 'Saved': 'Imehifadhiwa', 'Cancel': 'Ghairi', 'Delete': 'Futa', 'Remove': 'Ondoa', 'Add': 'Ongeza', 'Edit': 'Hariri', 'Close': 'Funga', 'Restore': 'Rejesha', 'Approve': 'Idhinisha', 'Open': 'Fungua', 'Start': 'Anza', 'Preview': 'Hakiki', 'Search': 'Tafuta', 'Trash': 'Tupio', 'Approvals': 'Idhini', 'Safety & controls': 'Usalama na udhibiti', 'This week': 'Wiki hii', 'Content calendar': 'Kalenda ya maudhui', 'Monthly report': 'Ripoti ya mwezi', 'Message delivery': 'Utumaji wa ujumbe', 'Consent register': 'Rejista ya idhini', 'Data requests': 'Maombi ya data', 'Accessibility check': 'Ukaguzi wa ufikivu', 'Guided setup': 'Mwongozo wa kuanza', 'Your next task': 'Kazi yako inayofuata', 'Setup': 'Maandalizi', 'Panic switch': 'Kitufe cha dharura', 'Maintenance page': 'Ukurasa wa matengenezo', 'Health check': 'Ukaguzi wa afya', 'Your Monday briefing': 'Muhtasari wako wa Jumatatu', 'What to do next': 'Cha kufanya baadaye', 'Gift queue': 'Foleni ya michango', 'Wins': 'Mafanikio', 'Coming up': 'Yanayokuja', 'Photos, in order': 'Picha, kwa mpangilio', 'Visits': 'Ziara', 'Comments': 'Maoni', 'Search pages and actions': 'Tafuta kurasa na vitendo', 'Nothing waiting.': 'Hakuna kinachosubiri.', 'The trash is empty.': 'Tupio ni tupu.', 'Select all': 'Chagua zote', 'Approve selected': 'Idhinisha zilizochaguliwa', 'Delete selected': 'Futa zilizochaguliwa', 'All sections': 'Sehemu zote', 'Admin ': 'Usimamizi', 'Design': 'Muundo', 'Page layout': 'Mpangilio wa kurasa', 'Pages and layout': 'Kurasa na mpangilio' };
  function lang() { return MT.LS.get('mt-adm-lang') === 'sw' ? 'sw' : 'en'; }
  function setLang(l) { MT.LS.set('mt-adm-lang', l); if (A.renderNav) A.renderNav(); A.panel(A.cur()); translate(); MT.toast(l === 'sw' ? 'Usimamizi kwa Kiswahili (sehemu)' : 'Admin in English', 'ok'); }
  function translate() {
    var root = $('#ashell'); if (!root || lang() !== 'sw') return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, nodes = [];
    while ((n = w.nextNode())) { var p = n.parentNode && n.parentNode.nodeName; if (p === 'SCRIPT' || p === 'STYLE' || p === 'TEXTAREA') continue; nodes.push(n); }
    nodes.forEach(function (t) { var raw = t.nodeValue, k = raw.trim(); if (k && SW[k] && !(t.parentNode && t.parentNode.closest && t.parentNode.closest('input,textarea'))) t.nodeValue = raw.replace(k, SW[k]); });
    $$('#ashell [placeholder]').forEach(function (i) { var k = i.getAttribute('placeholder'); if (SW[k]) i.setAttribute('placeholder', SW[k]); });
  }
  var trT; function later() { clearTimeout(trT); trT = setTimeout(translate, 60); }

  /* ---------- help bubbles ---------- */
  var HELP = {
    images: 'Add a photo. We hide faces for you. Check the picture, then confirm consent. Until consent is ticked, visitors do not see photos of people.',
    hero: 'Choose one home photo, or several that take turns. Still motion shows only the first.',
    audio: 'Record or upload, then pick a speaker photo and publish. A recording stays a draft until you switch it on.',
    video: 'Paste a YouTube or Vimeo link, or upload a short video. Add a cover picture so the page stays fast.',
    shorts: 'Short vertical clips visitors can scroll. Comments wait for your approval.',
    controls: 'The panic switch hides photos of people at once. The maintenance page shows “back soon” with the help lines.',
    approvals: 'Everything that waits for your yes. Comments are never public until you approve them.',
    weekly: 'Your Monday briefing: numbers are counted from the site, not estimated. Write one true moment each week.',
    give: 'The site does not take money. Visitors see your M-Pesa details and can tell you they have sent a gift.',
    helplines: 'These numbers protect children. Call each one, then tick “verified”.',
    consentreg: 'Every photo of people with the consent reference and the date it ends. Export it any time.',
    delivery: 'Sending is not connected yet. This page prepares the settings.'
  };
  function bubble(tab) {
    var Pn = $('#apanel'); if (!Pn || !HELP[tab] || $('.hb', Pn)) return;
    Pn.insertAdjacentHTML('afterbegin', '<div class="hb"><button type="button" class="hb-b" aria-expanded="false" aria-controls="hbt" data-hb="1"><span aria-hidden="true">?</span><span class="sr-only">What is this page for?</span></button><p id="hbt" class="hb-t" hidden>' + esc(HELP[tab]) + '</p></div>');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-hb]'); if (b) { var t = $('#hbt'), o = t.hidden; t.hidden = !o; b.setAttribute('aria-expanded', String(o)); return; }
    var m = e.target.closest && e.target.closest('[data-home-mode]'); if (m) setMode(m.dataset.homeMode);
  });
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el.closest || !el.closest('#apanel')) return;
    if (el.dataset.homeRole) { MT.LS.set('mt-adm-role', el.value); if (A.renderNav) A.renderNav(); MT.toast('View changed on this device', 'ok'); }
    else if (el.dataset.homeLang) setLang(el.value);
  });

  /* ---------- viewing options box on the Overview page ---------- */
  function viewBox() {
    return '<section class="panel"><h3>How you see the admin</h3><p class="muted" style="margin:0 0 10px">These choices are for this device only. They change what the menu shows. They do not lock anything.</p><div class="wk-add">' +
      '<label>View <select class="in" data-home-role="1">' + Object.keys(ROLES).map(function (k) { return '<option value="' + k + '"' + (role() === k ? ' selected' : '') + '>' + esc(ROLES[k].n) + '</option>'; }).join('') + '</select></label>' +
      '<label>Pages <select class="in" data-home-mode-sel="1" aria-label="Pages"><option value="advanced"' + (mode() === 'advanced' ? ' selected' : '') + '>Advanced: every page</option><option value="simple"' + (mode() === 'simple' ? ' selected' : '') + '>Simple: fewer pages</option></select></label>' +
      '<label>Language <select class="in" data-home-lang="1"><option value="en"' + (lang() === 'en' ? ' selected' : '') + '>English</option><option value="sw"' + (lang() === 'sw' ? ' selected' : '') + '>Kiswahili (partly translated)</option></select></label></div></section>';
  }
  document.addEventListener('change', function (e) { var el = e.target; if (el.dataset && el.dataset.homeModeSel) setMode(el.value); });

  MT.on('admin:panel', function (tab) {
    setTimeout(function () {
      var Pn = $('#apanel'); if (!Pn) return;
      if (tab === 'overview' && !$('.home-top', Pn)) { Pn.insertAdjacentHTML('afterbegin', overviewTop()); Pn.insertAdjacentHTML('beforeend', viewBox()); }
      bubble(tab); translate();
    }, 0);
  });
  MT.on('admin:ready', later);
  if (window.MutationObserver) new MutationObserver(function () { if (lang() === 'sw') later(); }).observe(document.body, { childList: true, subtree: true });

  A.addPage('setup', 'Guided setup', A.P2.setup, { sub: 'The order to do things in, ticked from what you have done.', html: setupHtml });
  A.home = { steps: steps };
})();
