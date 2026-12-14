/* Miale ya Tumaini · admin-modules/guide2.js
   The complete guide to the whole system, and a tour you can skip at any moment.
   - Settings > Admin > Complete guide: every area of the admin and the public site in plain words (what it is, how to use it, what to watch),
     searchable, one tap to open the page.
   - The tour: a spotlight walk through the main parts. "Skip the tour" is on every step, Esc also skips, and "Do not show this again" is remembered.
     It is offered once on the Overview as a card that can be dismissed, and can be started again from the guide page or the Ctrl K search.
   - ARTEN (admin) reads this guide to say what the page you are on does. */
(function () {
  'use strict';
  var MT = window.MT, A = MT && MT.adm; if (!A || !A.addPage) return;
  var $ = MT.$, $$ = MT.$$, esc = MT.esc, LS = MT.LS, box = A.panelBox;
  A.P2 = A.P2 || {};
  A.P2.sysguide = '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5z"/><path d="M8 7h8M8 11h6"/>';

  /* tab = the admin page to open. a = what it is, b = how to use it, c = what to watch. Plain words only. */
  var G = [
    ['Start here', [
      { id: 'overview', t: 'Overview', a: 'Your front door: a search bar, the next thing to do, the setup ring and simple counts.', b: 'Start with the "Next task" card. Press Ctrl K (or Cmd K) anywhere to search pages and actions.', c: 'Counts come from this browser until the database is the only source.' },
      { id: 'weekly', t: 'This week', a: 'A Monday briefing from real records, the impact moment, the gift queue and a freshness score.', b: 'Type the impact moment in your own words. Work down the gift queue.', c: 'The impact moment is yours to write. Nothing is invented for you.' },
      { id: 'setup', t: 'Guided setup', a: 'The short path from an empty site to a launch-ready one.', b: 'Do the steps in order. Each opens the page where it is done.', c: 'Anything marked as a placeholder must be confirmed by the organisation before launch.' },
      { id: 'launch', t: 'Launch checklist', a: 'Everything that must be true before the public sees the site.', b: 'Tick items as you confirm them with the organisation.', c: 'Sign-in is switched on as a launch step with its own checklist.' }
    ]],
    ['Website words', [
      { id: 'content', t: 'Page text', a: 'The words on the home page, section titles and footer.', b: 'Edit a field and watch the preview change. It saves as you type.', c: 'Use the language switch to edit Kiswahili separately.' },
      { id: 'programmes', t: 'Programmes', a: 'The programme cards, their full text and their photo.', b: 'Edit the text, then choose a photo from the library under each card.', c: 'A photo of a person stays hidden from visitors until consent is ticked. The card then shows its icon.' },
      { id: 'impact', t: 'Impact figures', a: 'The numbers that count up on the site.', b: 'Digits only in the number box; the label says what it counts.', c: 'Publish only figures from the organisation\'s own records.' },
      { id: 'stories', t: 'Stories', a: 'Testimonials and stories, with the approved visitor comments.', b: 'Mark an item Draft or Scheduled to hide it until you are ready.', c: 'Use a story only with the written consent of the person and their guardian.' },
      { id: 'blog', t: 'Blog', a: 'News and stories as posts, each with its own link.', b: 'New post, write, choose a picture from the library, set Live. "Suggest a summary" makes one from your text.', c: 'The News section stays hidden until one post is Live. Do not put private details in a draft.' },
      { id: 'notice', t: 'Site notice', a: 'One calm banner at the top of the site.', b: 'Type the message, switch it on. Schedule it if it starts later.', c: 'Keep it short. Take it down when it is no longer true.' },
      { id: 'faq', t: 'Questions (FAQ)', a: 'Questions and answers. ARTEN uses them too.', b: 'Add a question and a short answer. It appears on the site and in ARTEN.', c: 'Answers must be facts the organisation has confirmed.' },
      { id: 'helplines', t: 'Help lines', a: 'The numbers shown to anyone who needs help now.', b: 'Tick "verified" only after calling the number yourself.', c: 'Never hide or shrink these. They protect real children and families.' }
    ]],
    ['Photos, sound and film', [
      { id: 'images', t: 'Images', a: 'The photo library, with automatic face protection.', b: 'Drop or take a photo. Faces are found on the device and hidden. Tick consent, then publish. "Altered version" lets you restyle a photo with an AI tool of your choice.', c: 'A photo of a person never shows until consent is ticked and not expired. The original stays private. Check the AI result before you use it.' },
      { id: 'hero', t: 'Home photo or slider', a: 'The first picture on the site, one photo or a slider.', b: 'Pick photos, set the order and seconds for each. Still motion shows only the first.', c: 'Choose a photo where no child\'s face is front-facing.' },
      { id: 'audio', t: 'Audio', a: 'Voice recordings visitors can play.', b: 'Three steps: choose the file, name it, publish.', c: 'Recordings of people need consent like photos do.' },
      { id: 'video', t: 'Videos', a: 'Films (uploaded) and links from YouTube, Vimeo, TikTok, Instagram or Facebook.', b: 'Paste a link, or upload a file and choose the frame to show first. A link loads the other site only after the visitor taps.', c: 'Links show an "Open on ..." line too. Films of people need consent.' },
      { id: 'shorts', t: 'Short clips', a: 'Up and down swipe clips, with likes and approved comments.', b: 'Upload, choose a title, tick consent, publish.', c: 'Comments are approved by a person before anyone sees them.' }
    ]],
    ['Records and people', [
      { id: 'approvals', t: 'Approvals', a: 'Everything waiting for a yes, in one list.', b: 'Approve, hide or delete, one at a time or in bulk.', c: 'Never approve a comment with a phone number or a child\'s name.' },
      { id: 'records', t: 'Gifts and records', a: 'The "I have sent it" gifts people report, to match with M-Pesa.', b: 'Match, mark and export.', c: 'The site never takes money. It only records that someone says they sent it.' },
      { id: 'consentreg', t: 'Consent register', a: 'Every photo or film of a person and the consent behind it.', b: 'Open an item to add the reference and an expiry date.', c: 'Expired consent hides the picture again by itself.' },
      { id: 'team', t: 'Team and roles', a: 'The roster of who does what.', b: 'Add a person and their role.', c: 'Roles are menu conveniences. They are not a lock.' },
      { id: 'people', t: 'People and sign-in', a: 'Optional: ask who is signing in, with a simple password for each person.', b: 'Switch it on, the first person becomes the owner and adds the rest. The Activity log then shows who changed what.', c: 'While the admin is open for testing this shows who, but does not lock anyone out. It is off until you switch it on.' },
      { id: 'mypass', t: 'My password', a: 'Change your own password.', b: 'Type the current one, then a new one twice. The eye shows or hides it.', c: 'If you forget it, the owner resets it for you.' },
      { id: 'activity', t: 'Activity log', a: 'A record of changes, with who made them when People is on.', b: 'Read from the top, newest first.', c: 'Kept on this device; the person-by-person record is kept privately for 180 days.' }
    ]],
    ['Look and feel', [
      { id: 'design', t: 'Design', a: 'The whole look of the site: palette, first view, depth, scrolling effects and navigation.', b: 'Change an option and watch the live preview. Pick Phone, Tablet or Desktop to see each size.', c: 'Scrolling effects never go beyond your Motion setting. Every change can be undone from History.' },
      { id: 'layout', t: 'Page layout', a: 'The order of the home page, which parts show, and each part\'s background.', b: 'Use the arrows to move a part, the Show switch to hide one, and pick a name to see it in the preview.', c: 'First view, Give and Help lines can be moved but are always shown. Photos and videos move together.' },
      { id: 'brand', t: 'Organisation and colours', a: 'Name, logo and colours.', b: 'Pick a palette and preview it. "Reset the appearance" goes back to the default look.', c: 'Surfaces stay solid. The blue stays flat.' },
      { id: 'shapes', t: 'Shapes and glass', a: 'Sixteen corner styles, and glass on or off.', b: 'Choose a shape and see cards, buttons and panels change.', c: 'Glass is optional and can be switched off.' },
      { id: 'motion', t: 'Motion', a: 'Still, Subtle, Rich or Maximum. Visitors can change it for themselves under Comfort.', b: 'Pick the default for everyone.', c: 'Everything works in Still. A device that asks for reduced motion is always treated as Still.' },
      { id: 'sounds', t: 'Sounds and haptics', a: 'Soft sounds made on the device, and short vibrations.', b: 'Choose which events make a sound.', c: 'Nothing plays until the visitor has tapped once.' }
    ]],
    ['Safety and control', [
      { id: 'controls', t: 'Safety and controls', a: 'The panic switch, the maintenance page, feature switches and a health check.', b: 'Panic hides every picture of people at once. Maintenance shows a calm page that keeps the help lines.', c: 'Use the panic switch first, think after.' },
      { id: 'trash', t: 'Trash', a: 'Anything removed can come back for 30 days.', b: 'Restore from the list.', c: 'After 30 days it is gone for good.' },
      { id: 'delivery', t: 'Delivery', a: 'What the database and the server functions are doing.', b: 'Read the status lines.', c: 'The writing services for ARTEN stay off until the organisation sets their keys.' },
      { id: 'data', t: 'Data', a: 'Export or import all of the site\'s content.', b: 'Export before big changes.', c: 'Never put staff phone numbers, emails or passwords in site content. It is public.' }
    ]],
    ['ARTEN, the assistant', [
      { id: 'artenfeed', t: 'Feed ARTEN', a: 'Teach the visitor-facing ARTEN answers of your own, with the words visitors use.', b: 'Add a question, some keywords (include Kiswahili ones), and the answer. Test it as a visitor right there.', c: 'Only facts the organisation has confirmed. ARTEN does not save what visitors type, so there is no list of unanswered questions: use Test to find gaps.' }
    ]]
  ];
  var FLAT = []; G.forEach(function (g) { g[1].forEach(function (e) { e.g = g[0]; FLAT.push(e); }); });
  MT.guide = { all: FLAT, find: function (tab) { return FLAT.filter(function (e) { return e.id === tab; })[0] || null; } };

  function entry(e) {
    var ok = A.titles && A.titles[e.id];
    return '<details class="gd" data-gd="' + esc((e.t + ' ' + e.a + ' ' + e.b + ' ' + e.c).toLowerCase()) + '"><summary><b>' + esc(e.t) + '</b><span>' + esc(e.a) + '</span></summary><div class="gd-b"><p><b>How</b> ' + esc(e.b) + '</p><p class="gd-c"><b>Watch</b> ' + esc(e.c) + '</p>' + (ok ? '<a class="btn btn-sm btn-ghost" href="#/admin/' + esc(e.id) + '">Open ' + esc(e.t) + '</a>' : '') + '</div></details>';
  }
  function html() {
    var done = LS.get('mt-tour2') === 'done';
    return box('Complete guide', '<div class="gd-top"><div class="field" style="margin:0;flex:1;min-width:220px"><label for="gdq">Search the guide</label><input class="in" id="gdq" type="search" placeholder="e.g. consent, blog, password, TikTok" autocomplete="off"></div><button type="button" class="btn btn-p" data-tour2="start">' + (done ? 'Take the tour again' : 'Take the tour') + '</button></div>' +
      '<p class="muted">The whole system in plain words. The tour takes about two minutes and can be skipped at any step.</p><div id="gdlist">' + G.map(function (g) { return '<h4 class="gd-h">' + esc(g[0]) + '</h4>' + g[1].map(entry).join(''); }).join('') + '</div><p class="muted" id="gdnone" hidden>Nothing matches. Try a shorter word, or ask ARTEN (the flower at the corner).</p>') +
      box('On the public site', '<ul class="gd-pub"><li><b>Comfort</b> (the person icon): text size, contrast, motion and language, for each visitor.</li><li><b>Leave quickly</b>: always one tap away; it takes a visitor off the site at once.</li><li><b>Help lines</b>: shown without a search, for anyone who needs help now.</li><li><b>Share</b> (header): a QR code with your logo, a link, WhatsApp and the phone share sheet.</li><li><b>Giving card</b>: shows your own M-Pesa details and records "I have sent it". It never takes money.</li><li><b>ARTEN</b>: answers from your own words only, knows which part of the page the visitor is on, and sends anything about a child in danger to the help lines.</li><li><b>Photos and Videos</b>: their own part of the page, with a jump bar. Nothing plays until a visitor taps.</li></ul>');
  }
  A.addPage('sysguide', 'Complete guide', A.P2.sysguide, { sub: 'The whole system in plain words, with a tour you can skip.', html: html });
  document.addEventListener('input', function (e) {
    if (e.target.id !== 'gdq') return; var q = e.target.value.trim().toLowerCase(), n = 0;
    $$('.gd').forEach(function (d) { var m = !q || d.dataset.gd.indexOf(q) >= 0; d.hidden = !m; if (m) n++; if (q && m) d.open = n <= 3; });
    $$('.gd-h').forEach(function (h) { var s = h.nextElementSibling, any = false; while (s && s.classList.contains('gd')) { if (!s.hidden) any = true; s = s.nextElementSibling; } h.hidden = !any; });
    var none = $('#gdnone'); if (none) none.hidden = n > 0;
  });

  /* ---------- the tour ---------- */
  var STEPS = [
    { t: 'Welcome', b: 'This is the admin for Miale ya Tumaini. Nothing here goes live by accident, and you can undo changes. This tour is two minutes. You can skip it at any moment.', at: null },
    { t: 'The menu', b: 'One level at a time. Tap a group to go in, Back to come out. Pinned and Recent are at the top.', at: '#side' },
    { t: 'Search everything', b: 'Press Ctrl K (Cmd K on a Mac) to search pages and actions without using the menu.', at: '#side' },
    { t: 'Your work area', b: 'Each page edits one thing. On wide screens a live preview sits beside it, so you see the change as visitors will.', at: '#apanel' },
    { t: 'Saved', b: 'Every change saves as you type. The Saved label confirms it and shows the time. Errors say what is wrong, with a short sound and a vibration on phones.', at: '#saved' },
    { t: 'Photos are protected', b: 'In Media > Images, faces are found on this device and hidden, and a photo of a person only shows once consent is ticked.', at: null, go: 'images' },
    { t: 'ARTEN', b: 'The flower at the corner is ARTEN. In the admin it tells you where things are and does small tasks, always asking first. It knows which page you are on.', at: '#advisor' },
    { t: 'Safety first', b: 'Safety and controls holds the panic switch (hides every picture of people at once) and the maintenance page. Use them without hesitation.', at: null, go: 'controls' },
    { t: 'The full guide', b: 'The Complete guide explains every page, and you can search it. You can also start this tour again from there.', at: null, go: 'sysguide' }
  ];
  var ti = 0, tdom = null;
  function endTour(mark) { if (tdom) { tdom.remove(); tdom = null; } $$('.tour2-hl').forEach(function (n) { n.classList.remove('tour2-hl'); }); document.removeEventListener('keydown', onKey, true); if (mark) LS.set('mt-tour2', 'done'); var o = $('#tour2offer'); if (o) o.remove(); }
  function onKey(e) { if (!tdom) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); endTour(!!$('#t2never', tdom) && $('#t2never', tdom).checked); } else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); }
  function paint() {
    var s = STEPS[ti], tg = s.at && $(s.at); $$('.tour2-hl').forEach(function (n) { n.classList.remove('tour2-hl'); });
    var vis = tg && tg.offsetParent !== null && tg.getBoundingClientRect().width > 0; if (vis) { tg.classList.add('tour2-hl'); tg.scrollIntoView({ block: 'nearest' }); }
    var card = $('.t2-card', tdom); card.classList.toggle('center', !vis);
    if (vis) { var r = tg.getBoundingClientRect(), w = Math.min(360, innerWidth - 24), left = r.right + 16 + w < innerWidth ? r.right + 16 : Math.max(12, Math.min(innerWidth - w - 12, r.left)), top = r.right + 16 + w < innerWidth ? Math.max(12, Math.min(r.top, innerHeight - 280)) : Math.min(innerHeight - 280, r.bottom + 12); card.style.left = left + 'px'; card.style.top = top + 'px'; card.style.width = w + 'px'; } else { card.style.left = card.style.top = card.style.width = ''; }
    $('.t2-dots', tdom).innerHTML = STEPS.map(function (x, i) { return '<i class="' + (i === ti ? 'on' : i < ti ? 'past' : '') + '"></i>'; }).join('');
    $('.t2-t', tdom).textContent = s.t; $('.t2-b', tdom).textContent = s.b; $('.t2-n', tdom).textContent = 'Step ' + (ti + 1) + ' of ' + STEPS.length;
    $('[data-t2=back]', tdom).hidden = ti === 0; $('[data-t2=next]', tdom).textContent = ti === STEPS.length - 1 ? 'Finish' : 'Next';
  }
  function step(d) {
    var n = ti + d; if (n < 0) return; if (n >= STEPS.length) { endTour(true); MT.toast('Tour finished', 'ok'); return; }
    ti = n; var s = STEPS[ti]; if (s.go && A.cur() !== s.go) { location.hash = '#/admin/' + s.go; setTimeout(paint, 450); } else paint();
  }
  function start() {
    endTour(false); ti = 0; tdom = document.createElement('div'); tdom.className = 'tour2'; tdom.setAttribute('role', 'dialog'); tdom.setAttribute('aria-modal', 'false'); tdom.setAttribute('aria-label', 'Guided tour');
    tdom.innerHTML = '<div class="t2-card"><div class="t2-top"><span class="t2-n"></span><button type="button" class="t2-skip" data-t2="skip">Skip the tour</button></div><div class="t2-dots" aria-hidden="true"></div><h3 class="t2-t"></h3><p class="t2-b"></p>' +
      '<label class="tog t2-never"><input type="checkbox" id="t2never"><span>Do not show the tour again</span></label><div class="t2-row"><button type="button" class="btn btn-sm btn-ghost" data-t2="back">Back</button><button type="button" class="btn btn-sm btn-p" data-t2="next">Next</button></div></div>';
    document.body.appendChild(tdom); document.addEventListener('keydown', onKey, true); paint(); var nx = $('[data-t2=next]', tdom); nx && nx.focus();
  }
  MT.tour = { start: start, end: endTour };
  addEventListener('resize', function () { if (tdom) paint(); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-t2],[data-tour2]'); if (!b) return;
    if (b.dataset.tour2 === 'start') { start(); return; }
    if (b.dataset.tour2 === 'later') { LS.set('mt-tour2', 'later'); var o = $('#tour2offer'); if (o) o.remove(); return; }
    if (b.dataset.tour2 === 'never') { LS.set('mt-tour2', 'done'); var o2 = $('#tour2offer'); if (o2) o2.remove(); return; }
    var d = b.dataset.t2; if (d === 'skip') endTour(!!$('#t2never') && $('#t2never').checked); else if (d === 'next') step(1); else if (d === 'back') step(-1);
  });

  /* offered once, on the Overview, and never in the way */
  MT.on('admin:panel', function (tab) {
    if (tab !== 'overview' || LS.get('mt-tour2') || $('#tour2offer')) return;
    var p = $('#apanel'); if (!p) return;
    p.insertAdjacentHTML('afterbegin', '<section class="tour2offer" id="tour2offer"><div><b>New here?</b> Take a two-minute tour of the admin. You can skip it at any step.</div><div class="t2o-a"><button type="button" class="btn btn-sm btn-p" data-tour2="start">Start the tour</button><button type="button" class="btn btn-sm btn-ghost" data-tour2="later">Not now</button><button type="button" class="btn btn-sm btn-ghost" data-tour2="never">Do not ask again</button></div></section>');
  });
  if (MT.adm.cmdExtra) { var old = MT.adm.cmdExtra; MT.adm.cmdExtra = function () { return (old.apply(this, arguments) || []).concat([{ label: 'Take the tour', sub: 'Action', go: 'x:tour' }]); }; }
  if (MT.adm.cmdRun) { var oldRun = MT.adm.cmdRun; MT.adm.cmdRun = function (go) { if (go === 'tour') { start(); return true; } return oldRun.apply(this, arguments); }; }
})();
