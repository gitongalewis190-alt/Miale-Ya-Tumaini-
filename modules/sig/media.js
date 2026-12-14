/* Miale ya Tumaini · modules/sig/media.js
   Signature design system, P5: stories as a quote carousel, lightbox swipe, voice players. REDESIGN-PLAN.md 4.9, 4.10, 4.16.
   The photo list, the films, the clips and the audio all keep their Classic markup and logic (consent, tap-to-load, the "Open on ..." links);
   this module only wraps and adds gestures. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var $ = MT.$, $$ = MT.$$;

  function isSig() { return MT.design && MT.design().system === 'signature'; }

  /* stories: one quote per slide in a carousel */
  function stories() {
    if (!isSig()) return;
    var rail = $('#stories .rail'); if (!rail || rail.parentNode.classList.contains('sig-car')) return;
    $$('.tcard', rail).forEach(function (c) { c.classList.remove('reveal'); });
    var wrap = document.createElement('div'); wrap.className = 'sig-car reveal'; rail.parentNode.insertBefore(wrap, rail); wrap.appendChild(rail);
    rail.classList.add('sig-car-track'); if (MT.carousel) MT.carousel(wrap, { label: MT.sec('tes_t') });
  }
  MT.on('site:rendered', stories);

  /* lightbox: swipe left or right to move between photos (the arrows and keys already exist in polish.js) */
  var x0 = null;
  document.addEventListener('touchstart', function (e) { var lb = $('#lb'); x0 = lb && lb.open && lb.contains(e.target) ? e.touches[0].clientX : null; }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) < 50) return; var b = $(dx < 0 ? '#lbnext' : '#lbprev'); if (b && !b.hidden) b.click();
  });
})();
