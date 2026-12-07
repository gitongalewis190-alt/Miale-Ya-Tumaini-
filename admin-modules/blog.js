/* Miale ya Tumaini · admin-modules/blog.js
   Admin > Website > Blog. Write posts for the public "News and stories" section.
   Each post: title, picture from the library, text (blank line = new paragraph, "## " = heading, "- " = list), a short summary,
   date, author, and Live / Draft / Scheduled. Helpers run on the device only: a reading-time and readability check, and a
   summary suggestion taken from the first sentences of the text. Nothing is written for the organisation. */
(function () {
  'use strict';
  var MT = window.MT, A = MT && MT.adm; if (!A || !A.addPage) return;
  var $ = MT.$, $$ = MT.$$, esc = MT.esc, box = A.panelBox;
  A.P2 = A.P2 || {};
  A.P2.blog = '<path d="M5 4h11l3 3v13H5z"/><path d="M8 10h8M8 14h8M8 17h5"/>';
  var cur = 0;

  function list() { return MT.clone(MT.get('blog') || []); }
  function state(p) { return p.state === 'draft' ? 'draft' : p.pub ? 'sched' : 'live'; }
  function stats(t) {
    var w = (String(t || '').trim().match(/\S+/g) || []).length, sents = (String(t || '').match(/[^.!?]+[.!?]+/g) || []), avg = sents.length ? Math.round(w / sents.length) : w;
    var tips = []; if (w && w < 80) tips.push('Short. A few more lines will help readers.'); if (avg > 24) tips.push('Long sentences (about ' + avg + ' words each). Try splitting some.'); if (w > 120 && !/\n\n/.test(t)) tips.push('Add blank lines between paragraphs.');
    if (/\b\+?254\s?\d|\b07\d{8}\b/.test(t)) tips.push('This text looks like it contains a phone number. Do not publish personal numbers.');
    return { w: w, mins: Math.max(1, Math.round(w / 200)), avg: avg, tips: tips };
  }
  function html() {
    var l = list(); if (cur >= l.length) cur = Math.max(0, l.length - 1);
    var rows = l.length ? l.map(function (p, i) {
      var st = state(p); return '<button type="button" class="blogrow' + (i === cur ? ' on' : '') + '" data-blog-pick="' + i + '"><b>' + esc(p.t || 'Untitled post') + '</b><small>' + (st === 'draft' ? 'Draft' : st === 'sched' ? 'Scheduled' : 'Live') + (p.date ? ' · ' + esc(p.date.slice(0, 10)) : '') + '</small></button>'; }).join('') : '<p class="muted">No posts yet. The News section stays hidden on the site until there is a live post.</p>';
    var p = l[cur], ed = '';
    if (p) {
      var imgs = A.lib ? A.lib.imgs().filter(function (m) { return !A.lib.mm(m.id).trashed; }) : [], m = p.img && MT.byId(p.img), st = state(p), s = stats(p.body);
      ed = '<div class="blogEd"><div class="field"><label for="bt">Title</label><input class="in" id="bt" data-blog="t" value="' + esc(p.t || '') + '" maxlength="120"></div>' +
        '<div class="field"><label for="bi">Picture</label><select class="in" id="bi" data-blog="img"><option value="">No picture</option>' + imgs.map(function (x) { return '<option value="' + esc(x.id) + '"' + (String(x.id) === String(p.img) ? ' selected' : '') + '>' + esc((x.title || x.desc || 'Photo').slice(0, 50)) + '</option>'; }).join('') + '</select>' +
        (m && !MT.imgAllowed(m) ? '<small class="warnt">This photo is hidden from visitors until consent is confirmed in the library, so the post shows a plain tile for now.</small>' : '<small class="muted">Pictures come from your library, so consent rules always apply.</small>') + '</div>' +
        '<div class="field"><label for="bb">Text</label><textarea id="bb" rows="12" data-blog="body">' + esc(p.body || '') + '</textarea><small class="muted">Blank line = new paragraph. Start a line with ## for a heading, or - for a list.</small></div>' +
        '<div class="field"><label for="bx">Short summary (shown on the card)</label><textarea id="bx" rows="2" data-blog="ex" maxlength="220">' + esc(p.ex || '') + '</textarea><button type="button" class="btn btn-sm btn-ghost" data-blog-suggest>Suggest a summary from the text</button></div>' +
        '<div class="grid2"><div class="field"><label for="bd">Date</label><input class="in" id="bd" type="date" data-blog="date" value="' + esc((p.date || '').slice(0, 10)) + '"></div><div class="field"><label for="ba">Written by</label><input class="in" id="ba" data-blog="by" value="' + esc(p.by || '') + '" maxlength="60" placeholder="e.g. the team"></div></div>' +
        '<div class="field"><label for="bs">Status</label><select class="in" id="bs" data-blog-state><option value="live"' + (st === 'live' ? ' selected' : '') + '>Live</option><option value="draft"' + (st === 'draft' ? ' selected' : '') + '>Draft (hidden)</option><option value="sched"' + (st === 'sched' ? ' selected' : '') + '>Scheduled</option></select>' +
        '<input class="in" type="datetime-local" data-blog-at value="' + esc(p.pub ? new Date(Date.parse(p.pub) - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 16) : '') + '"' + (st === 'sched' ? '' : ' hidden') + '></div>' +
        '<div class="blogstat"><span><b>' + s.w + '</b> words</span><span><b>' + s.mins + '</b> min read</span>' + s.tips.map(function (t) { return '<span class="tip">' + esc(t) + '</span>'; }).join('') + '</div>' +
        '<div class="row"><button type="button" class="btn btn-sm btn-ghost" data-blog-open>View on the site</button><button type="button" class="btn btn-sm btn-ghost danger" data-blog-del>Delete this post</button></div></div>';
    }
    return box('Blog posts', '<div class="blogwrap"><div class="bloglist">' + rows + '<button type="button" class="btn btn-p btn-sm" data-blog-new>+ New post</button></div>' + ed + '</div>', 'Posts are public once live. Drafts are hidden from the pages, though the content row itself is readable by anyone who knows how, so never put anything private in a draft.');
  }
  function prev() { var l = MT.blogPosts ? MT.blogPosts() : []; return l.length ? '<div class="pv-site"><section class="sec" style="padding:20px 0"><h2 class="title" style="font-size:1.6rem">' + esc(MT.sec('blog_t')) + '</h2>' + MT.blogHtml(l) + '</section></div>' : '<p class="muted" style="margin:0">No live posts yet, so this section is hidden on the site.</p>'; }
  A.addPage('blog', 'Blog', A.P2.blog, { sub: 'Write news and stories. Each post has its own link.', html: html, preview: prev, split: true, lang: true });

  function save(fn, label) { var l = list(); if (!l[cur]) return; fn(l[cur], l); MT.setG('blog', l); }
  document.addEventListener('input', function (e) {
    var el = e.target; if (!el.dataset || el.dataset.blog === undefined || !el.closest('#apanel')) return;
    save(function (p) { var v = el.value; if (el.dataset.blog === 'date') p.date = v ? new Date(v + 'T09:00:00').toISOString() : ''; else p[el.dataset.blog] = v; if (!p.id) p.id = 'p' + Date.now().toString(36); });
    if (el.dataset.blog === 'body') { var s = stats(el.value), st = $('.blogstat'); if (st) st.innerHTML = '<span><b>' + s.w + '</b> words</span><span><b>' + s.mins + '</b> min read</span>' + s.tips.map(function (t) { return '<span class="tip">' + esc(t) + '</span>'; }).join(''); }
    if (A.refreshPreview) A.refreshPreview();
  });
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el.closest || !el.closest('#apanel')) return;
    if (el.dataset.blog === 'img') { save(function (p) { if (el.value) p.img = el.value; else delete p.img; }); if (MT.logAct) MT.logAct('Changed a blog picture'); A.panel('blog'); if (A.refreshPreview) A.refreshPreview(); }
    else if (el.dataset.blogState !== undefined || el.dataset.blogAt !== undefined) {
      var st = $('[data-blog-state]').value, at = $('[data-blog-at]').value;
      if (st === 'sched' && !at && el.dataset.blogState !== undefined) { $('[data-blog-at]').hidden = false; MT.toast('Choose a date and time', 'err'); return; }
      save(function (p) { delete p.state; delete p.pub; if (st === 'draft') p.state = 'draft'; else if (st === 'sched' && at) p.pub = new Date(at).toISOString(); });
      if (MT.logAct) MT.logAct((st === 'live' ? 'Published' : st === 'draft' ? 'Saved as draft' : 'Scheduled') + ' a blog post'); A.panel('blog'); if (A.refreshPreview) A.refreshPreview();
    }
  });
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-blog-pick],[data-blog-new],[data-blog-del],[data-blog-suggest],[data-blog-open]'); if (!t || !t.closest('#apanel')) return; var d = t.dataset;
    if (d.blogPick !== undefined) { cur = +d.blogPick; A.panel('blog'); }
    else if (d.blogNew !== undefined) { var l = list(); l.unshift({ id: 'p' + Date.now().toString(36), t: 'New post', body: '', ex: '', date: new Date().toISOString(), state: 'draft' }); MT.setG('blog', l); cur = 0; if (MT.logAct) MT.logAct('Started a blog post'); A.panel('blog'); }
    else if (d.blogDel !== undefined) { if (!confirm('Delete this post for good?')) return; var l2 = list(); l2.splice(cur, 1); MT.setG('blog', l2); cur = 0; if (MT.logAct) MT.logAct('Deleted a blog post'); A.panel('blog'); }
    else if (d.blogSuggest !== undefined) { var p = list()[cur]; if (!p || !p.body) { MT.toast('Write the text first', 'err'); return; } var sx = MT.blogExcerpt({ body: p.body }, 150); save(function (q) { q.ex = sx; }); A.panel('blog'); MT.toast('Suggested. Edit it if you like.', 'ok'); }
    else if (d.blogOpen !== undefined) { var q = list()[cur]; if (!q) return; if (state(q) !== 'live') { MT.toast('Make it Live first', 'err'); return; } location.hash = '#post-' + (q.id || 'p' + (cur + 1)); }
  });
})();
