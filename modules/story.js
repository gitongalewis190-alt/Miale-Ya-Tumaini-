/* Miale ya Tumaini · modules/story.js
   Two things under the hero, both fed by "What we do" (the four pillars) in Admin > Content:
   1. A slow ticker of the pillar names.
   2. Scroll-pinned chapters: one pillar at a time while the visitor scrolls. With motion set to Still (or a device that
      asks for reduced motion) the chapters become a plain grid of cards, so nothing depends on movement. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var $ = MT.$, $$ = MT.$$, esc = MT.esc;

  MT.strings({ ch_label: 'Chapter', ch_of: 'of', ticker_label: 'What we do' }, { ch_label: 'Sura', ch_of: 'ya', ticker_label: 'Tunachofanya' });

  MT.slot('after:hero', function (c) {
    if (!c.PL.length) return '';
    var one = c.PL.map(function (p) { return '<span>' + esc(p.t) + '</span>'; }).join('');
    return '<div class="ticker" aria-label="' + esc(MT.sec('ticker_label')) + '"><div class="trk">' + one + one.replace(/<span>/g, '<span class="d" aria-hidden="true">') + '</div></div>';
  }, 10, 'ticker');

  function pilImg(p) { return p.img && MT.imgUrl(p.img, '') ? '<img class="pil-img" src="' + MT.imgUrl(p.img, '') + '" alt="" loading="lazy">' : ''; }

  MT.slot('after:mission', function (c) {
    var PL = c.PL; if (!PL.length) return '';
    var n = PL.length, first = PL[0];
    var story = '<section class="story" id="story" data-n="' + n + '" aria-label="' + esc(MT.sec('pil_t')) + '" style="--n:' + n + '"><div class="stick"><div class="sc wrap">' +
      '<div class="sn" id="sn" aria-hidden="true">01</div><div id="sbody"><p class="num">' + esc(MT.sec('ch_label')) + ' <span id="sk">1</span> ' + esc(MT.sec('ch_of')) + ' ' + n + '</p>' +
      '<h2 class="title" id="st">' + esc(first.t) + '</h2><p class="intro" id="sd">' + esc(first.d) + '</p><div id="simg">' + pilImg(first) + '</div><div class="sb"><i></i></div></div></div></div></section>';
    var grid = '<section class="wrap sec pilgrid" id="pillars" aria-label="' + esc(MT.sec('pil_t')) + '"><div class="grid g2">' + PL.map(function (p, i) {
      return '<div class="card lift reveal" style="--i:' + i + '">' + (pilImg(p) || '<div class="ico">' + MT.svgp(MT.PICO[i % 6]) + '</div>') + '<h3>' + esc(p.t) + '</h3><p class="muted" style="margin:0">' + esc(p.d) + '</p></div>'; }).join('') + '</div></section>';
    return story + grid;
  }, 10, 'story');

  var CH = -1;
  function update(force) {
    var e = $('#story'); if (!e) return;
    var still = document.documentElement.dataset.motion === 'off';
    e.hidden = still; var g = $('#pillars'); if (g) g.hidden = !still;
    if (still) return;
    var PL = MT.get('pillars'), n = PL.length;
    var r = e.getBoundingClientRect(), span = r.height - innerHeight;
    var p = span > 0 ? Math.max(0, Math.min(1, -r.top / span)) : 0, i = Math.min(n - 1, Math.floor(p * n));
    e.style.setProperty('--sp', p);
    if (i !== CH || force) {
      CH = i;
      $('#sn').textContent = String(i + 1).padStart(2, '0'); $('#sk').textContent = i + 1;
      $('#st').textContent = PL[i].t; $('#sd').textContent = PL[i].d; $('#simg').innerHTML = pilImg(PL[i]);
      var b = $('#sbody'); b.classList.remove('sw'); void b.offsetWidth; b.classList.add('sw');
    }
  }
  var tick = false;
  addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; update(); }); } }, { passive: true });
  MT.on('site:rendered', function () { CH = -1; update(true); });
  new MutationObserver(function () { update(true); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
})();
