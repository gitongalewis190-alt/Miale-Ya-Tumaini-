/* Miale ya Tumaini · admin-modules/arten-feed.js
   Admin > ARTEN > Feed ARTEN. The staff teach the visitor-facing ARTEN answers in the organisation's own words.
   An entry = a question, keywords (English and Kiswahili, comma separated), the answer, an optional "go to this part of the page" link,
   and switches: On/Off, show as a suggested prompt, Live/Draft. Entries are public text, so only confirmed facts belong here.
   "Test as a visitor" runs the real ARTEN on a typed question so gaps are found before visitors find them.
   ARTEN does NOT keep what visitors type, so there is deliberately no list of "unanswered questions".
   Also: the ADMIN ARTEN becomes page aware (prompts for the page you are on, what the page does from the Complete guide, nearest pages
   for a question it cannot place) and answers in a lively, specific way instead of a flat refusal. Commands, confirmations and undo are untouched. */
(function () {
  'use strict';
  var MT = window.MT, A = MT && MT.adm; if (!A || !A.addPage) return;
  var $ = MT.$, $$ = MT.$$, esc = MT.esc, box = A.panelBox;
  A.P2 = A.P2 || {};
  A.P2.artenfeed = '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>';
  var cur = 0;
  var IDEAS = [['What are your opening hours?', 'hours, open, opening, times, masaa, saa'], ['Do you accept donations of food or clothes?', 'clothes, food, items, goods, nguo, chakula'], ['Can I visit the children?', 'visit, tour, see, tembelea'], ['How do you use my gift?', 'use, spend, where does my money go, matumizi']];

  function list() { return MT.clone(MT.get('artenFeed') || []); }
  function cfg() { return MT.get('artenCfg') || { hello: '' }; }
  function html() {
    var l = list(); if (cur >= l.length) cur = Math.max(0, l.length - 1);
    var rows = l.length ? l.map(function (f, i) { return '<button type="button" class="blogrow' + (i === cur ? ' on' : '') + '" data-af-pick="' + i + '"><b>' + esc(f.q || 'New answer') + '</b><small>' + (f.on === false ? 'Off' : f.state === 'draft' ? 'Draft' : 'On') + (f.a ? '' : ' · needs an answer') + '</small></button>'; }).join('') : '<p class="muted">Nothing fed yet. ARTEN already answers from the organisation\'s knowledge file and the FAQ. Add your own answers here.</p>';
    var f = l[cur], ed = '';
    if (f) ed = '<div class="blogEd"><div class="field"><label for="afq">Question, as a visitor would ask it</label><input class="in" id="afq" data-af="q" value="' + esc(f.q || '') + '" maxlength="120"></div>' +
      '<div class="field"><label for="afk">Keywords (English and Kiswahili, separated by commas)</label><input class="in" id="afk" data-af="k" value="' + esc(f.k || '') + '" maxlength="200" placeholder="hours, open, saa, masaa"><small class="muted">Words a visitor might use. More words, better matches.</small></div>' +
      '<div class="field"><label for="afa">Answer</label><textarea id="afa" rows="5" data-af="a" maxlength="700">' + esc(f.a || '') + '</textarea><small class="muted">Short and kind. Only facts the organisation has confirmed. No names, phone numbers of staff or private details.</small></div>' +
      '<div class="field"><label for="afg">Also show a button that goes to</label><select class="in" id="afg" data-af="go"><option value="">Nowhere</option>' + [['programmes', 'Programmes'], ['impact', 'Impact'], ['give', 'Give'], ['visit', 'Visit us'], ['faq', 'Questions'], ['gallery', 'Photos'], ['blog', 'News']].map(function (o) { return '<option value="' + o[0] + '"' + (f.go === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
      '<div class="afsw"><label class="tog"><input type="checkbox" data-af-on' + (f.on === false ? '' : ' checked') + '><span>On</span></label><label class="tog"><input type="checkbox" data-af-chip' + (f.chip ? ' checked' : '') + '><span>Show as a suggested prompt</span></label><label class="tog"><input type="checkbox" data-af-draft' + (f.state === 'draft' ? ' checked' : '') + '><span>Draft (hidden)</span></label></div>' +
      '<div class="row"><button type="button" class="btn btn-sm btn-ghost danger" data-af-del>Delete this answer</button></div></div>';
    var hello = '<div class="field"><label for="afh">Greeting line (optional)</label><textarea id="afh" rows="2" data-afc="hello" maxlength="240" placeholder="Leave empty to use the standard greeting">' + esc(cfg().hello || '') + '</textarea></div>';
    var test = '<div class="aftest"><div class="field" style="margin:0"><label for="aft">Test as a visitor</label><div class="afrow"><input class="in" id="aft" placeholder="Type a question a visitor might ask" maxlength="300"><button type="button" class="btn btn-p btn-sm" data-af-test>Ask</button></div></div><div class="aftest-out" id="afout" aria-live="polite"></div></div>';
    var ideas = '<p class="muted" style="margin:14px 0 6px">Questions visitors often have. Tap one to start an answer, then type the facts.</p><div class="ar-chips">' + IDEAS.map(function (x, i) { return '<button type="button" class="ar-chip" data-af-idea="' + i + '">' + esc(x[0]) + '</button>'; }).join('') + '</div>';
    return box('Feed ARTEN', '<p class="muted">What ARTEN says to visitors. It is already aware of the part of the page the visitor is on, and answers from the knowledge file, the FAQ, your programmes and the answers below. Your answers come first.</p><div class="blogwrap"><div class="bloglist">' + rows + '<button type="button" class="btn btn-p btn-sm" data-af-new>+ New answer</button></div>' + ed + '</div>' + ideas) +
      box('Greeting', hello) + box('Test', test, 'Runs the real ARTEN, in the language you are editing. Nothing is saved or counted.');
  }
  A.addPage('artenfeed', 'Feed ARTEN', A.P2.artenfeed, { sub: 'Teach ARTEN answers in your own words, and test them.', html: html, lang: true });

  function save(fn) { var l = list(); if (!l[cur]) return; fn(l[cur]); MT.setG('artenFeed', l); }
  document.addEventListener('input', function (e) {
    var el = e.target; if (!el.closest || !el.closest('#apanel')) return;
    if (el.dataset.af !== undefined) save(function (f) { f[el.dataset.af] = el.value; });
    else if (el.dataset.afc !== undefined) { var c = MT.clone(cfg()); c[el.dataset.afc] = el.value; MT.setG('artenCfg', c); }
  });
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el.closest || !el.closest('#apanel')) return;
    if (el.dataset.af === 'go') { save(function (f) { if (el.value) f.go = el.value; else delete f.go; }); }
    else if (el.dataset.afOn !== undefined) { save(function (f) { if (el.checked) delete f.on; else f.on = false; }); A.panel('artenfeed'); }
    else if (el.dataset.afChip !== undefined) { save(function (f) { if (el.checked) f.chip = true; else delete f.chip; }); }
    else if (el.dataset.afDraft !== undefined) { save(function (f) { if (el.checked) f.state = 'draft'; else delete f.state; }); A.panel('artenfeed'); }
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-af-pick],[data-af-new],[data-af-del],[data-af-test],[data-af-idea]'); if (!t || !t.closest('#apanel')) return; var d = t.dataset;
    if (d.afPick !== undefined) { cur = +d.afPick; A.panel('artenfeed'); }
    else if (d.afNew !== undefined || d.afIdea !== undefined) { var l = list(), id = d.afIdea !== undefined ? IDEAS[+d.afIdea] : null; l.unshift({ q: id ? id[0] : '', k: id ? id[1] : '', a: '', state: 'draft' }); MT.setG('artenFeed', l); cur = 0; if (MT.logAct) MT.logAct('Started an ARTEN answer'); A.panel('artenfeed'); }
    else if (d.afDel !== undefined) { if (!confirm('Delete this answer?')) return; var l2 = list(); l2.splice(cur, 1); MT.setG('artenFeed', l2); cur = 0; if (MT.logAct) MT.logAct('Deleted an ARTEN answer'); A.panel('artenfeed'); }
    else if (d.afTest !== undefined) {
      var q = $('#aft').value.trim(), out = $('#afout'); if (!q) return; out.innerHTML = '<p class="muted">Looking…</p>';
      var keep = MT.LS.get('mt-arten-q'); MT.LS.set('mt-arten-q', '[]');
      MT.arten.ask(q).then(function (h) { out.innerHTML = '<div class="ar-ans">' + h + '</div>'; MT.LS.set('mt-arten-q', keep || '[]'); });
    }
  });
  var tf = $('#aft'); /* Enter in the test box */
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'aft') { e.preventDefault(); var b = $('[data-af-test]'); b && b.click(); } });

  /* ---------- the admin ARTEN, aware of the page ---------- */
  var AD = MT.artenAdmin; if (!AD) return;
  var PROMPTS = {
    overview: ['What should I do next?', 'What does this page do?', 'Take the tour'],
    images: ['How do I hide a face?', 'How do I publish a photo?', 'How do I make an altered version?'],
    hero: ['How do I make a slider?', 'What does Still motion show?'], audio: ['How do I publish a recording?'], video: ['How do I add a TikTok link?', 'How do I choose the first frame?'], shorts: ['How do clips get comments?'],
    approvals: ['What should I check before approving?', 'How do I approve everything?'], controls: ['What does the panic switch do?', 'How do I show the maintenance page?'],
    blog: ['How do I schedule a post?', 'How do I add a picture to a post?'], people: ['How do I add a person?', 'What if someone forgets their password?'], mypass: ['How do I change my password?'],
    artenfeed: ['How do I add an answer?', 'How do I test it?'], give: ['Where do I put the M-Pesa details?'], faq: ['How does the FAQ reach ARTEN?'], notice: ['How do I schedule a notice?']
  };
  function tab() { return A.cur && A.cur() || 'overview'; }
  function titleOf(t) { return (A.titles && A.titles[t]) || t; }
  function p(t) { return '<p>' + t + '</p>'; }
  function pageHelp(t) {
    var g = MT.guide && MT.guide.find(t), sub = A.sub && A.sub[t];
    if (g) return p('<b>' + esc(g.t) + '</b>. ' + esc(g.a)) + p('<b>How:</b> ' + esc(g.b)) + p('<b>Watch:</b> ' + esc(g.c));
    return p('You are on <b>' + esc(titleOf(t)) + '</b>.' + (sub ? ' ' + esc(sub) : '')) + p('The <a data-ar-go href="#/admin/sysguide">Complete guide</a> covers every page.');
  }
  function near(q) {
    var w = q.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(function (x) { return x.length > 2 && !/^(the|how|can|what|where|does|for|and|you|with|that|this|are|want|need|please)$/.test(x); });
    var sc = (MT.guide ? MT.guide.all : []).map(function (e) { var hay = (e.t + ' ' + e.a + ' ' + e.b).toLowerCase(), s = 0; w.forEach(function (x) { if (hay.indexOf(x) >= 0) s += x.length > 4 ? 2 : 1; }); return [s, e]; }).filter(function (x) { return x[0] > 0; }).sort(function (a, b) { return b[0] - a[0]; }).slice(0, 3);
    return sc.map(function (x) { return x[1]; });
  }
  var origRun = AD.run, origBody = AD.body;
  AD.body = function (mode) {
    if (mode === 'do') return origBody(mode);
    var t = tab(), ps = (PROMPTS[t] || ['What does this page do?', 'Where do I add a photo?', 'Where is the panic switch?']).concat(t === 'overview' ? [] : ['What should I do next?']).slice(0, 5);
    return '<div class="ar-hello"><h2>You are on ' + esc(titleOf(t)) + '</h2><p>Ask me anything about it, or about the rest of the admin. I can also do small tasks: tap <b>Do</b>.</p></div><div class="ar-chips">' + ps.map(function (c) { return '<button type="button" class="ar-chip" data-ask="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>';
  };
  AD.run = function (q) {
    q = String(q || '').trim(); var l = q.toLowerCase();
    if (!q || q.charAt(0) === '/' || /^(yes|y|do it|confirm|no|n|cancel)$/i.test(q)) return origRun(q);
    var t = tab();
    if (/^(hi|hello|hey|habari|jambo)\b/.test(l)) return p('Hello. You are on <b>' + esc(titleOf(t)) + '</b>. What are we working on?') + '<div class="ar-chips">' + (PROMPTS[t] || ['What does this page do?']).slice(0, 3).map(function (c) { return '<button type="button" class="ar-chip" data-ask="' + esc(c) + '">' + esc(c) + '</button>'; }).join('') + '</div>';
    if (/^(thanks|thank you|asante)/.test(l)) return p('Any time. I will be here.');
    if (/what (does|is) (this|the) page|where am i|what is this|explain this|about this page/.test(l)) return pageHelp(t);
    if (/what can you do|what do you do|help me|what are you/.test(l)) return p('Here is what I can do on <b>' + esc(titleOf(t)) + '</b> and everywhere else in the admin:') + '<ul class="ar-list"><li>Explain a page and take you to it.</li><li>Do small tasks, always asking first: approve comments, the panic switch, the notice, feature switches. Everything can be undone with <b>/undo</b>.</li><li>Find anything: <b>/find</b> and a word.</li></ul>' + p('Type <b>/</b> to see every task.');
    if (/take the tour|start the tour|show me around|tour/.test(l) && MT.tour) { MT.tour.start(); return p('Starting the tour. You can skip it at any step.'); }
    if (/what should i do|next task|what next|what now/.test(l)) { var nt = A.nextTask && A.nextTask(); return nt ? p('Next: ' + esc(nt.t || nt.title || '') + ' ' + (nt.tab ? '<a data-ar-go href="#/admin/' + esc(nt.tab) + '">Open it</a>' : '')) : p('Your <a data-ar-go href="#/admin/overview">Overview</a> shows the next task, and <a data-ar-go href="#/admin/setup">Guided setup</a> lists the steps to launch.'); }
    var r = origRun(q);
    var done = function (h) {
      h = String(h || '');
      if (h.indexOf('I am not sure which page that is') < 0) return h;
      var n = near(q);
      return n.length ? p('I could not place that exactly, but these pages are the closest:') + '<ul class="ar-list">' + n.map(function (e) { return '<li><a data-ar-go href="#/admin/' + esc(e.id) + '"><b>' + esc(e.t) + '</b></a>: ' + esc(e.a) + '</li>'; }).join('') + '</ul>' : p('I could not place that one. Try <b>/find</b> and a single word, or open the <a data-ar-go href="#/admin/sysguide">Complete guide</a> and search it.');
    };
    return r && r.then ? r.then(done) : done(r);
  };
})();
