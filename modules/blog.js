/* Miale ya Tumaini · modules/blog.js
   The blog ("News and stories"). Posts are edited in Admin > Website > Blog and live in the content row under `blog`,
   one list per language. A post can be a draft, or scheduled (the shared draft/schedule rule MT.live). Its picture comes from the
   library through MT.imgUrl, so a photo of a person stays hidden until consent is ticked. Each post has its own link: #post-<id>.
   Nothing is invented: the list starts EMPTY, and the section does not show until there is a live post. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var $ = MT.$, $$ = MT.$$, esc = MT.esc;

  MT.defaults('blog', [], []);
  MT.keyLabel('blog', 'Blog posts');
  MT.strings({ blog_t: 'News and stories', blog_i: 'What is happening at Miale ya Tumaini.', blog_read: 'Read', blog_min: 'min read', blog_share: 'Share this post', blog_back: 'Close', blog_copied: 'Link copied', nav_blog: 'News', blog_none: 'This post is not available.' },
    { blog_t: 'Habari na hadithi', blog_i: 'Yanayoendelea Miale ya Tumaini.', blog_read: 'Soma', blog_min: 'dakika kusoma', blog_share: 'Shiriki chapisho hili', blog_back: 'Funga', blog_copied: 'Kiungo kimenakiliwa', nav_blog: 'Habari', blog_none: 'Chapisho hili halipatikani.' });

  function words(t) { return (String(t || '').trim().match(/\S+/g) || []).length; }
  MT.blogMins = function (p) { return Math.max(1, Math.round(words(p.body) / 200)); };
  MT.blogExcerpt = function (p, n) { if (p.ex && p.ex.trim()) return p.ex.trim(); var t = String(p.body || '').replace(/^#+\s*/gm, '').replace(/\n+/g, ' ').trim(); n = n || 150; if (t.length <= n) return t; var c = t.slice(0, n); return c.slice(0, Math.max(c.lastIndexOf(' '), 60)).replace(/[,;:\-–\s]+$/, '') + '…'; };
  MT.blogId = function (p, i) { return p.id || ('p' + (i + 1)); };
  function when(p) { var d = p.date ? new Date(p.date) : null; return d && !isNaN(d) ? d.toLocaleDateString(MT.lang() === 'sw' ? 'sw-KE' : 'en-KE', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; }
  function posts() { return (MT.get('blog') || []).map(function (p, i) { p._i = i; return p; }).filter(function (p) { return p && p.t && MT.live(p); }).sort(function (a, b) { return (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0); }); }
  MT.blogPosts = posts;

  /* body text: blank line = new paragraph, "## " heading, "- " list. Escaped, never raw HTML. */
  MT.blogBody = function (t) {
    return String(t || '').split(/\n{2,}/).map(function (b) {
      b = b.trim(); if (!b) return '';
      if (/^##\s+/.test(b)) return '<h3>' + esc(b.replace(/^##\s+/, '')) + '</h3>';
      if (/^[-*]\s+/m.test(b) && b.split('\n').every(function (l) { return /^[-*]\s+/.test(l.trim()); })) return '<ul>' + b.split('\n').map(function (l) { return '<li>' + esc(l.trim().replace(/^[-*]\s+/, '')) + '</li>'; }).join('') + '</ul>';
      return '<p>' + esc(b).replace(/\n/g, '<br>') + '</p>';
    }).join('');
  };
  function cardHtml(p) {
    var im = p.img ? MT.imgUrl(p.img, '') : '', id = MT.blogId(p, p._i);
    return '<article class="post reveal"><a class="post-in" href="#post-' + esc(id) + '" data-post="' + esc(id) + '"><div class="post-img">' + (im ? '<img src="' + esc(im) + '" alt="" loading="lazy" decoding="async">' : '<span class="post-mono" aria-hidden="true">' + esc(p.t.charAt(0)) + '</span>') + '</div>' +
      '<div class="post-b"><p class="post-m">' + esc(when(p)) + (when(p) ? ' · ' : '') + MT.blogMins(p) + ' ' + esc(MT.sec('blog_min')) + '</p><h3>' + esc(p.t) + '</h3><p class="muted">' + esc(MT.blogExcerpt(p)) + '</p><span class="post-go">' + esc(MT.sec('blog_read')) + '</span></div></a></article>';
  }
  MT.blogHtml = function (list, all) { return '<div class="posts">' + (list || posts()).slice(0, all ? 99 : 6).map(cardHtml).join('') + '</div>'; };
  MT.slot('after:how', function () {
    var l = posts(); if (!l.length) return '';
    return '<section class="wrap sec" id="blog"><h2 class="title reveal">' + esc(MT.sec('blog_t')) + '</h2><p class="intro reveal">' + esc(MT.sec('blog_i')) + '</p>' + MT.blogHtml(l) + '</section>';
  }, 20, 'blog');

  function openPost(id, push) {
    var p = posts().filter(function (x) { return String(MT.blogId(x, x._i)) === String(id); })[0];
    var d = $('#postDlg'); if (!d) { d = document.createElement('dialog'); d.id = 'postDlg'; d.setAttribute('aria-labelledby', 'postT'); document.body.appendChild(d); d.addEventListener('click', function (e) { if (e.target === d) d.close(); }); d.addEventListener('close', function () { if (/^#post-/.test(location.hash)) history.replaceState(null, '', location.pathname + location.search + '#blog'); }); }
    if (!p) { d.innerHTML = '<div class="dlg"><button class="ibtn x" type="button" data-postx aria-label="' + esc(MT.sec('blog_back')) + '">' + MT.I.close + '</button><p>' + esc(MT.sec('blog_none')) + '</p></div>'; }
    else {
      var im = p.img ? MT.imgUrl(p.img, '') : '';
      d.innerHTML = '<div class="dlg post-dlg"><button class="ibtn x" type="button" data-postx aria-label="' + esc(MT.sec('blog_back')) + '">' + MT.I.close + '</button>' + (im ? '<img class="post-hero" src="' + esc(im) + '" alt="">' : '') +
        '<p class="post-m">' + esc(when(p)) + (p.by ? ' · ' + esc(p.by) : '') + ' · ' + MT.blogMins(p) + ' ' + esc(MT.sec('blog_min')) + '</p><h2 id="postT">' + esc(p.t) + '</h2><div class="post-body">' + MT.blogBody(p.body || p.ex) + '</div>' +
        '<div class="row"><button class="btn btn-ghost btn-sm" type="button" data-postshare="' + esc(MT.blogId(p, p._i)) + '">' + esc(MT.sec('blog_share')) + '</button></div></div>';
      if (push !== false) history.replaceState(null, '', location.pathname + location.search + '#post-' + id);
      MT.track && MT.track('play', 'post: ' + p.t);
    }
    if (!d.open) d.showModal();
  }
  MT.openPost = openPost;
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-post]'); if (a) { e.preventDefault(); openPost(a.dataset.post); return; }
    if (e.target.closest && e.target.closest('[data-postx]')) { var d = $('#postDlg'); if (d) d.close(); return; }
    var s = e.target.closest && e.target.closest('[data-postshare]');
    if (s) { var u = location.href.split('#')[0] + '#post-' + s.dataset.postshare, p = posts().filter(function (x) { return String(MT.blogId(x, x._i)) === s.dataset.postshare; })[0] || {}; if (navigator.share) navigator.share({ title: p.t || document.title, url: u }).catch(function () {}); else MT.copy ? MT.copy(u, MT.sec('blog_copied')) : null; }
  });
  function deep() { var m = /^#post-(.+)$/.exec(location.hash); if (m && posts().length) openPost(decodeURIComponent(m[1]), false); }
  addEventListener('hashchange', deep); MT.on('site:rendered', function () { setTimeout(deep, 50); });
  MT.on('site:rendered', function () {
    var l = posts(), el = $('#ld-blog');
    if (!el) { el = document.createElement('script'); el.type = 'application/ld+json'; el.id = 'ld-blog'; document.head.appendChild(el); }
    el.textContent = l.length ? JSON.stringify({ '@context': 'https://schema.org', '@type': 'Blog', name: MT.sec('blog_t'), blogPost: l.slice(0, 20).map(function (p) { return { '@type': 'BlogPosting', headline: p.t, datePublished: p.date || undefined, description: MT.blogExcerpt(p) }; }) }) : '';
  });
})();
