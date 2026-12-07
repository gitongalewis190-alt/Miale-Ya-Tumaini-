/* Miale ya Tumaini · modules/v14.js
   1. Graceful exits: pop-ups slide away before the next one arrives, admin pages and the public/admin switch slide off, instead of vanishing.
      Everything here is skipped when motion is Still (data-motion=off) or the device asks for reduced motion.
   2. A distinct "Photos" and "Videos" part of the public site, arranged in one order with a small jump bar.
   3. "Open on TikTok / Instagram / Facebook" short-video cards: the page is loaded only after a tap.
   4. A Share button in the header (always one tap away). */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var $ = MT.$, $$ = MT.$$, esc = MT.esc;

  MT.strings({
    hub_photos: 'Photos', hub_videos: 'Videos', hub_jump: 'Photos and videos', hub_films: 'Films', hub_clips: 'Short videos', hub_links: 'From social media',
    hub_photos_s: 'Moments from our work, shown with permission.', hub_videos_s: 'Watch our work. Everything starts only when you tap play.',
    soc_open: 'Open on', soc_tap: 'Tap to watch here. The other website loads only after you tap.', sh_nav: 'Share this site'
  }, {
    hub_photos: 'Picha', hub_videos: 'Video', hub_jump: 'Picha na video', hub_films: 'Filamu', hub_clips: 'Video fupi', hub_links: 'Kutoka mitandao ya kijamii',
    hub_photos_s: 'Matukio ya kazi yetu, yanayoonyeshwa kwa idhini.', hub_videos_s: 'Tazama kazi yetu. Kila kitu huanza tu unapobonyeza cheza.',
    soc_open: 'Fungua kwenye', soc_tap: 'Bonyeza kutazama hapa. Tovuti nyingine hupakiwa tu baada ya kubonyeza.', sh_nav: 'Shiriki tovuti hii'
  });

  function still() { return document.documentElement.dataset.motion === 'off' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) || document.documentElement.classList.contains('a-rm'); }

  /* ---------- 1. exits ---------- */
  var DUR = 240;
  function ghostOf(src, kind) {
    if (!src || still() || src.querySelectorAll('*').length > 6000) return;
    var r = src.getBoundingClientRect(), g = document.createElement('div');
    g.className = 'xghost ' + kind; g.setAttribute('aria-hidden', 'true'); g.inert = true;
    var c = src.cloneNode(true); c.removeAttribute('id'); c.hidden = false;
    $$('[id]', c).forEach(function (n) { n.removeAttribute('id'); }); $$('[name]', c).forEach(function (n) { n.removeAttribute('name'); }); $$('script,iframe,video,audio', c).forEach(function (n) { n.remove(); });
    c.style.cssText = 'margin:0;width:' + r.width + 'px;pointer-events:none';
    if (kind === 'view') { g.style.cssText = 'position:fixed;inset:0;overflow:hidden;z-index:9000;background:var(--bg)'; c.style.transform = 'translateY(' + (-scrollY) + 'px)'; }
    else { g.style.cssText = 'position:fixed;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;overflow:hidden;z-index:80;background:var(--bg)'; }
    g.appendChild(c); document.body.appendChild(g);
    g.addEventListener('animationend', function () { g.remove(); }); setTimeout(function () { g.remove(); }, DUR + 200);
  }
  MT.xit = function (kind, was) {
    try {
      if (kind === 'panel') ghostOf($('#apanel'), 'panel');
      else if (kind === 'view') ghostOf(was === 'admin' ? $('#admin') : $('#site'), 'view');
    } catch (e) {}
  };

  /* pop-ups: close with a slide, and a pop-up that replaces another waits for it to leave */
  var close0 = HTMLDialogElement.prototype.close, show0 = HTMLDialogElement.prototype.showModal;
  HTMLDialogElement.prototype.close = function (rv) {
    var d = this;
    if (!d.open || d.classList.contains('closing') || still() || document.hidden) return close0.call(d, rv);
    d.classList.add('closing');
    var done = function () { if (!d.classList.contains('closing')) return; d.classList.remove('closing'); close0.call(d, rv); };
    d._xt = setTimeout(done, DUR); d._xd = done;
  };
  HTMLDialogElement.prototype.showModal = function () {
    var d = this;
    if (d.classList.contains('closing')) { clearTimeout(d._xt); d.classList.remove('closing'); close0.call(d); }
    return show0.call(d);
  };
  /* Escape also slides it away */
  document.addEventListener('cancel', function (e) { var d = e.target; if (d && d.tagName === 'DIALOG' && !still()) { e.preventDefault(); d.close(); } }, true);

  /* ---------- 2. Photos and Videos, in order ---------- */
  function hub() {
    var main = $('#main'); if (!main || $('#mhub')) return;
    var gal = $('#gallery'); var films = $('#films'), shorts = $('#shorts'), links = $('#videos');
    var vids = [films, shorts, links].filter(Boolean);
    if (!gal && !vids.length) return;
    /* order: Photos, then Videos (films, clips, links), then the voices that follow */
    var anchor = gal || vids[0], after = gal || null;
    var pTitle = MT.sec('hub_photos'), vTitle = MT.sec('hub_videos');
    var bar = document.createElement('nav'); bar.className = 'wrap mhub'; bar.id = 'mhub'; bar.setAttribute('aria-label', MT.sec('hub_jump'));
    var items = [];
    if (gal) items.push(['gallery', MT.sec('hub_photos')]); if (films) items.push(['films', MT.sec('hub_films')]); if (shorts) items.push(['shorts', MT.sec('hub_clips')]); if (links) items.push(['videos', MT.sec('hub_links')]);
    bar.innerHTML = '<div class="mhub-in"><span class="mhub-k">' + esc(MT.sec('hub_jump')) + '</span><div class="mhub-c">' + items.map(function (i) { return '<a class="mhub-a" href="#' + i[0] + '" data-hub="' + i[0] + '">' + esc(i[1]) + '</a>'; }).join('') + '</div></div>';
    if (items.length > 1) main.insertBefore(bar, anchor); else bar.remove();
    function band(id, t, s) { var b = document.createElement('div'); b.className = 'wrap mhub-band'; b.id = id; b.innerHTML = '<span class="mhub-bt">' + esc(t) + '</span><span class="mhub-bs">' + esc(s) + '</span>'; return b; }
    if (gal) main.insertBefore(band('mhub-photos', pTitle, MT.sec('hub_photos_s')), gal);
    if (vids.length) {
      var first = vids[0], vb = band('mhub-videos', vTitle, MT.sec('hub_videos_s'));
      /* move the three video sections together, right after the photos, in a fixed order */
      var ref = gal ? gal.nextSibling : first; main.insertBefore(vb, ref);
      var order = [films, shorts, links].filter(Boolean), at = vb.nextSibling;
      order.forEach(function (s) { main.insertBefore(s, at); at = s.nextSibling; });
      order.forEach(function (s) { s.classList.add('mhub-sec'); });
    }
    if (gal) gal.classList.add('mhub-sec');
    /* mark the section in view */
    var sec = items.map(function (i) { return document.getElementById(i[0]); }).filter(Boolean);
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) { es.forEach(function (en) { if (en.isIntersecting) $$('.mhub-a', bar).forEach(function (a) { a.classList.toggle('on', a.dataset.hub === en.target.id); }); }); }, { rootMargin: '-40% 0px -50% 0px' });
      sec.forEach(function (s) { io.observe(s); });
    }
  }

  /* ---------- 3. tap to load a short video from another site ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.video.social .vposter'); if (!b) return;
    var box = b.closest('.video'); if (!box || !box.dataset.vsrc) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var f = document.createElement('iframe'); f.src = box.dataset.vsrc; f.title = box.dataset.vt || ''; f.loading = 'eager'; f.referrerPolicy = 'strict-origin-when-cross-origin';
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.allowFullscreen = true; box.innerHTML = ''; box.appendChild(f); box.classList.add('loaded');
    MT.track && MT.track('play', 'social video: ' + (box.dataset.vt || ''));
  }, true);

  /* ---------- 4. share button in the header ---------- */
  function shareBtn() {
    var tools = $('.tools'); if (!tools) return; var b = $('#shnav');
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.id = 'shnav'; b.className = 'ibtn'; b.setAttribute('data-share', '');
      b.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="18" cy="5" r="2.6"/><circle cx="6" cy="12" r="2.6"/><circle cx="18" cy="19" r="2.6"/><path d="M8.3 10.8l7.4-4.4M8.3 13.2l7.4 4.4"/></svg>';
      tools.insertBefore(b, tools.firstChild);
    }
    var t = MT.sec('sh_nav'); b.setAttribute('aria-label', t); b.title = t;
  }

  MT.on('site:rendered', function () { hub(); shareBtn(); });
})();
