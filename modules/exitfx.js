/* Miale ya Tumaini · modules/exitfx.js
   The Leave quickly tab squeezes in and out so it never blocks the view, and is NEVER hidden or disabled.
   - It rests as a slim tab at the edge (icon only, still a full-height touch target; one tap still leaves at once).
   - Desktop: it widens to show its label when the pointer comes near it (within about 150px) or it has keyboard focus, and narrows when the pointer leaves.
   - Phone: a timed animation: it shows its label for a few seconds when the page opens, then slims, and widens for a moment every 14 seconds as a reminder
     (not while a pop-up is open).
   - Still motion or a device that asks for reduced motion: it stays slim and changes size instantly, with no timer. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var coarse = matchMedia('(pointer: coarse)').matches, T1, T2;
  function still() { return document.documentElement.dataset.motion === 'off' || document.documentElement.classList.contains('a-rm') || matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function btn() { return document.getElementById('qexit'); }
  function wide(on) { var b = btn(); if (b) b.classList.toggle('wide', !!on); }
  function pulse(ms) { clearTimeout(T2); wide(true); T2 = setTimeout(function () { var b = btn(); if (b && !b.matches(':hover') && !b.contains(document.activeElement)) wide(false); }, ms); }
  function init() {
    var b = btn(); if (!b || b._fx) return; b._fx = 1; b.classList.add('fx');
    if (!still()) pulse(4200);
    b.addEventListener('focus', function () { wide(true); }); b.addEventListener('blur', function () { wide(false); });
    if (!coarse) {
      var raf = 0; document.addEventListener('pointermove', function (e) {
        if (raf) return; raf = requestAnimationFrame(function () {
          raf = 0; var r = b.getBoundingClientRect(); if (!r.width) return;
          var near = e.clientX > r.left - 150 && e.clientY > r.top - 90 && e.clientY < r.bottom + 90;
          if (near !== b.classList.contains('wide') && !b.contains(document.activeElement)) wide(near);
        });
      }, { passive: true });
    } else {
      clearInterval(T1); T1 = setInterval(function () { if (still() || document.hidden || document.querySelector('dialog[open]')) return; pulse(2600); }, 14000);
    }
  }
  MT.on('site:rendered', function () { setTimeout(init, 30); });
})();
