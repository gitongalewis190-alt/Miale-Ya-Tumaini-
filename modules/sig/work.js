/* Miale ya Tumaini · modules/sig/work.js
   Signature design system, P4: programmes (gallery, bento, list), the photo-first programme sheet, and Impact. REDESIGN-PLAN.md 4.6 to 4.8.
   Every photo goes through MT.imgUrl, which applies consent, expiry, the panic switch and the trash. A photo that is not allowed simply is not there,
   and the card falls back to a flat colour block with the programme's icon, so a mixed row still looks deliberate. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT || !MT.renderer) return;
  var esc = MT.esc, $ = MT.$;

  MT.strings({ pc_more: 'Learn more', imp_src: 'Source' }, { pc_more: 'Soma zaidi', imp_src: 'Chanzo' });

  var ARROW = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function variant(id, def) { var v = (MT.design().sections.variant || {})[id]; return v || def; }
  function photo(p) { return p && p.img ? MT.imgUrl(p.img, '') : ''; }

  /* ---------- programmes ---------- */
  MT.renderer('programmes', function (ctx) {
    var P = ctx.P || [], v = variant('programmes', 'gallery'), cap = MT.design().cardCaption === 'photo' ? ' cap-photo' : '';
    if (!P.length) return '';
    var cards = P.map(function (p, i) {
      var u = photo(p), eager = i < 2;
      var ph = u ? '<img src="' + u + '" alt="" width="680" height="960" decoding="async"' + (eager ? '' : ' loading="lazy"') + '>'
        : '<span class="sig-pc-fb" aria-hidden="true">' + MT.svgp(MT.PICO[i % 6]) + '</span>';
      return '<article class="sig-pc click' + (v === 'gallery' ? '' : ' reveal') + ' fb-' + (i % 3) + (u ? ' has-photo' : '') + cap + '" style="--i:' + i + '" tabindex="0" role="button" data-p="' + i + '" data-track="prog" data-d="' + esc(p.t) + '" aria-label="' + esc(p.t) + '">' +
        '<div class="sig-pc-ph">' + ph + '</div><div class="sig-pc-cap"><h3>' + esc(p.t) + '</h3><p>' + esc(p.d) + '</p><span class="more">' + esc(MT.sec('more') || MT.sec('pc_more')) + ARROW + '</span></div></article>';
    }).join('');
    var head = '<div class="sig-head"><h2 class="title reveal">' + esc(MT.sec('prog_t')) + '</h2><p class="intro reveal">' + esc(MT.sec('prog_i')) + '</p></div>';
    if (v === 'gallery') return '<section class="wrap sec sig-prog v-gallery" id="programmes">' + head + '<div class="sig-car reveal"><div class="sig-car-track">' + cards + '</div></div></section>';
    return '<section class="wrap sec sig-prog v-' + (v === 'list' ? 'list' : 'bento') + '" id="programmes">' + head + '<div class="sig-pgrid">' + cards + '</div></section>';
  });
  MT.on('site:rendered', function () { var r = document.querySelector('.sig-prog.v-gallery .sig-car'); if (r && MT.carousel) MT.carousel(r, { label: MT.sec('prog_t') }); });

  /* ---------- the programme sheet: a full-width photo on top ---------- */
  MT.on('dialog:programme', function (e) {
    var d = document.getElementById('dlg'), body = document.getElementById('dlgbody'); if (!d || !body) return;
    var on = MT.design().system === 'signature'; d.classList.toggle('sig-sheet', on); d.classList.toggle('sig-psheet', on);
    if (!on || !e || !e.p) return;
    var u = photo(e.p), old = body.querySelector('.sig-sheet-ph, .sig-grab'); while (old) { old.remove(); old = body.querySelector('.sig-sheet-ph, .sig-grab'); }
    body.insertAdjacentHTML('afterbegin', '<span class="sig-grab" aria-hidden="true"></span>');
    var ico = body.querySelector('.ico');
    if (u) { body.insertAdjacentHTML('afterbegin', '<div class="sig-sheet-ph"><img src="' + u + '" alt="" decoding="async"></div>'); if (ico) ico.remove(); }
    var x = body.querySelector('#dx'); if (x) body.insertBefore(x, body.firstChild);
    body.scrollTop = 0; d.scrollTop = 0;
  });
  /* swipe down to close on a phone */
  (function () {
    var y0 = null, d = null;
    document.addEventListener('touchstart', function (e) { d = document.getElementById('dlg'); if (!d || !d.open || !d.classList.contains('sig-psheet') || d.scrollTop > 2) { y0 = null; return; } y0 = e.touches[0].clientY; }, { passive: true });
    document.addEventListener('touchmove', function (e) { if (y0 === null) return; var dy = e.touches[0].clientY - y0; if (dy > 0) d.style.transform = 'translateY(' + Math.round(dy * .6) + 'px)'; }, { passive: true });
    document.addEventListener('touchend', function (e) { if (y0 === null) return; var dy = e.changedTouches[0].clientY - y0; y0 = null; d.style.transform = ''; if (dy > 110) d.close(); });
  })();

  /* ---------- impact: dark, final values in the markup, no card chrome ---------- */
  MT.renderer('impact', function (ctx, classic) {
    var t = document.createElement('template'); t.innerHTML = classic;
    var cards = [].slice.call(t.content.querySelectorAll('.fig-grid > .card')); if (!cards.length) return classic;
    var stats = cards.map(function (c, i) {
      var f = c.querySelector('.fig'), l = c.querySelector('.fig-label'), s = c.querySelector('.fig-src'), lab = l ? l.firstChild && l.firstChild.textContent : '';
      var n = f.cloneNode(true); n.className = 'sig-stat-n count'; n.setAttribute('aria-label', (f.textContent || '') + ' ' + (lab || ''));
      return '<div class="sig-stat reveal" style="--i:' + i + '">' + n.outerHTML + '<p class="sig-stat-l">' + esc(lab || '') + '</p>' + (s ? '<p class="sig-stat-s">' + esc(s.textContent) + '</p>' : '') + '</div>';
    }).join('');
    return '<section class="sec sig-impact" id="impact"><div class="wrap"><div class="sig-head left"><h2 class="title reveal">' + esc(MT.sec('imp_t')) + '</h2><p class="intro reveal">' + esc(MT.sec('imp_i')) + '</p></div><div class="sig-stats">' + stats + '</div></div></section>';
  });
})();
