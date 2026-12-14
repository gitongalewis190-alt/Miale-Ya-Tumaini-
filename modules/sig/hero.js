/* Miale ya Tumaini · modules/sig/hero.js
   Signature design system, P3: the first view (cinematic, type, split), the slider pause control, the ticker switch, and the mission fill.
   The renderer re-arranges the pieces Classic already built (eyebrow, h1, lead, buttons, figures, frame). It never builds a photo URL itself:
   the frame comes from the Classic markup, which only ever uses MT.imgAllowed (consent, expiry, panic switch). REDESIGN-PLAN.md section 4.2 to 4.5. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT || !MT.renderer) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };

  MT.strings({
    hp_pause: 'Pause photos', hp_play: 'Play photos', hp_scroll: 'Scroll'
  }, {
    hp_pause: 'Simamisha picha', hp_play: 'Cheza picha', hp_scroll: 'Sogeza chini'
  });

  /* which variant: "auto" picks cinematic when there is a photo, type when there is none. A photo style never shows an empty frame. */
  function variant(hasPhoto) {
    var s = MT.design().hero.style;
    if (!hasPhoto) return 'type';
    return s === 'type' ? 'type' : s === 'split' ? 'split' : 'cinematic';
  }

  MT.renderer('hero', function (ctx, classic) {
    var d = MT.design(), t = document.createElement('template'); t.innerHTML = classic;
    var sec = t.content.firstElementChild; if (!sec) return classic;
    var eb = sec.querySelector('.eyebrow'), h1 = sec.querySelector('h1'), lead = sec.querySelector('.lead'), acts = sec.querySelector('.acts'), figs = sec.querySelector('.figs'),
      frame = sec.querySelector('.frame'), hgrid = sec.querySelector('.hgrid');
    if (!h1 || !frame) return classic;
    var has = !frame.classList.contains('empty'), v = variant(has), slides = frame.querySelectorAll('.hs').length > 1;
    var wantFigs = d.hero.figs && (v !== 'cinematic');                       /* figures move to Impact in cinematic */
    var text = (eb ? eb.outerHTML : '') + h1.outerHTML + (lead ? lead.outerHTML : '') + (acts ? acts.outerHTML : '') + (figs && wantFigs ? figs.outerHTML : '');
    var anim = hgrid ? (hgrid.className.match(/anim-\w+/) || ['anim-words'])[0] : 'anim-words';
    var hCls = { full: 'full', tall: 'tall', compact: 'compact' }[d.hero.height] || 'full';
    var pause = slides ? '<button type="button" class="sig-hero-pause" aria-pressed="false" data-pause="0" aria-label="' + MT.esc(MT.sec('hp_pause')) + '"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path class="p-on" d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/><path class="p-off" d="M8 5.5v13l11-6.5z" fill="currentColor"/></svg></button>' : '';
    var open = '<section class="hero sig-hero v-' + v + ' h-' + hCls + (has ? ' has-photo' : '') + (slides ? ' has-slides' : '') + '" id="top" data-hero="' + v + '" style="--scrim:' + (d.hero.scrim / 100) + '">';
    if (v === 'cinematic') {
      frame.classList.remove('r-portrait', 'r-square', 'r-landscape'); frame.classList.add('sig-hero-bg');
      return open + frame.outerHTML + '<div class="sig-hero-scrim" aria-hidden="true"></div><div class="wrap sig-hero-in ' + anim + '">' + text + '</div>' + pause +
        '<a class="sig-hero-down" href="#mission" aria-label="' + MT.esc(MT.sec('hp_scroll')) + '"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 10l6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></a></section>';
    }
    if (v === 'split') {
      return open + '<div class="wrap sig-hero-in sig-hero-split ' + anim + '"><div class="sig-hero-txt">' + text + '</div><div class="sig-hero-pic">' + frame.outerHTML + pause + '</div></div></section>';
    }
    /* type: centred, the rays behind the headline */
    return open + '<div class="sig-hero-rays" aria-hidden="true"></div><div class="wrap sig-hero-in sig-hero-type ' + anim + '">' + text + '</div></section>';
  });

  /* the rays radiate from just above the h1 */
  function rays() {
    var h = $('.sig-hero.v-type .sig-hero-rays'); if (!h || !MT.rays || !MT.design().rays.on) return;
    MT.rays(h, { from: [50, 38], arc: [195, 345], r0: 120, r1: 900 });
  }
  MT.on('site:rendered', rays);

  /* pause and play for the photo slider (WCAG 2.2.2). The slider itself, its timing and the Still rule stay in app.js. */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.sig-hero-pause'); if (!b) return;
    var paused = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', paused ? 'true' : 'false');
    b.setAttribute('aria-label', MT.sec(paused ? 'hp_play' : 'hp_pause'));
    b.closest('.sig-hero').classList.toggle('paused', paused);
    MT.setHeroHold(paused);
    if (MT.sfx) MT.sfx('select');
  });
  MT.on('site:rendered', function () { MT.setHeroHold(false); });

  /* the cinematic photo scales slowly as it leaves (Rich and Max only) */
  MT.sig.scroll(function () {
    var h = $('.sig-hero.v-cinematic'); if (!h) return;
    var mo = document.documentElement.dataset.motion, y = Math.min(scrollY, innerHeight);
    h.style.setProperty('--hs', (mo === 'rich' || mo === 'max') ? (1 + (y / innerHeight) * (mo === 'max' ? .12 : .06)).toFixed(4) : 1);
  });

  /* the ticker is decorative: off in Signature unless the owner turns it on (Design > Hero) */
  MT.renderer('ticker', function (ctx, classic) { return MT.design().ticker ? classic : ''; });
})();
