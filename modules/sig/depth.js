/* Miale ya Tumaini · modules/sig/depth.js
   Signature design system: depth and scroll. Three owner options in S.look.design (Design page, P8):
     scroll   off | refined | immersive | extreme   how much the page reacts as you scroll. Never more than the Motion level allows:
              Still = off, Subtle = refined, Rich = up to immersive, Maximum = up to extreme. A device that asks for reduced motion is Still.
     depth    true | false     3D tilt under the pointer, raised icons and figures, photos set into their cards
     entities true | false     floating 3D shapes (pure CSS) in the first view and in Impact. Decorative, hidden from assistive tech.
   Scroll-linked effects are CSS scroll-driven animations (css/sig-depth.css), so they run off the main thread; a browser without them keeps the normal reveal.
   Nothing here loads anything, builds a photo URL or touches consent. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT || !MT.sig) return;
  var root = document.documentElement, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var CAP = { off: 'off', subtle: 'refined', rich: 'immersive', max: 'extreme' }, RANK = { off: 0, refined: 1, immersive: 2, extreme: 3 };

  MT.sig.scrollLevel = function () {
    var d = MT.design(), cap = CAP[root.dataset.motion] || 'immersive', want = RANK[d.scroll] === undefined ? 'immersive' : d.scroll;
    return RANK[want] <= RANK[cap] ? want : cap;
  };
  MT.sig.applyDepth = function (d) {
    var still = root.dataset.motion === 'off';
    root.dataset.scroll = MT.sig.scrollLevel();
    root.dataset.depth = d.depth ? 'on' : 'off';
    root.dataset.entities = d.entities ? 'on' : 'off';
    root.dataset.still = still ? 'on' : 'off';
    if (!still) tiltOn(); buildEnts();
  };

  /* ---------- floating 3D entities (pure CSS shapes) ---------- */
  var SETS = {
    hero: [{ t: 'cube', x: 7, y: 26, s: 68, c: 'blue', sp: 70, rx: 22, ry: 40 }, { t: 'ring', x: 90, y: 20, s: 128, c: 'gold', sp: 40, rx: 14, ry: 26 },
           { t: 'cube', x: 92, y: 70, s: 46, c: 'gold', sp: 100, rx: 30, ry: 50 }, { t: 'slab', x: 5, y: 72, s: 96, c: 'white', sp: 55, rx: 10, ry: 20 }],
    impact: [{ t: 'ring', x: 94, y: 22, s: 150, c: 'blue', sp: 50, rx: 16, ry: 30 }, { t: 'cube', x: 4, y: 74, s: 58, c: 'gold', sp: 80, rx: 26, ry: 44 }]
  };
  function ent(o) {
    var faces = o.t === 'cube' ? '<i class="f1"></i><i class="f2"></i><i class="f3"></i><i class="f4"></i><i class="f5"></i><i class="f6"></i>' : '';
    return '<span class="sig-ent e-' + o.t + ' c-' + o.c + '" style="--x:' + o.x + '%;--y:' + o.y + '%;--s:' + o.s + 'px;--sp:' + o.sp + ';--rx:' + o.rx + ';--ry:' + o.ry + '">' + faces + '</span>';
  }
  function buildEnts() {
    $$('.sig-ents').forEach(function (e) { e.remove(); });
    if (MT.design().system !== 'signature' || !MT.design().entities) return;
    [['.sig-hero.v-type', 'hero'], ['.sig-hero.v-split', 'hero'], ['#impact', 'impact']].forEach(function (p) {
      var h = document.querySelector(p[0]); if (!h) return;
      var d = document.createElement('div'); d.className = 'sig-ents'; d.setAttribute('aria-hidden', 'true'); d.innerHTML = SETS[p[1]].map(ent).join('');
      h.insertBefore(d, h.firstChild); if (getComputedStyle(h).position === 'static') h.style.position = 'relative';
    });
    drift();
  }
  MT.on('site:rendered', buildEnts);

  /* each group's --p runs from -1 (below the screen) to 1 (above it); the shapes read it. Only when scrolling effects are on. */
  function drift() {
    var lv = root.dataset.scroll; if (lv !== 'immersive' && lv !== 'extreme') return;
    var vh = innerHeight;
    $$('.sig-ents').forEach(function (g) {
      var r = g.parentNode.getBoundingClientRect(); if (r.bottom < -200 || r.top > vh + 200) return;
      g.style.setProperty('--p', Math.max(-1.2, Math.min(1.2, ((r.top + r.height / 2) - vh / 2) / vh * -2)).toFixed(3));
    });
  }
  MT.sig.scroll(drift);

  /* ---------- pointer tilt (a fine pointer only; never in Still; off when depth is off) ---------- */
  var TILT = '.land-tile, .sig-hero-pic, #programmes .sig-pc, #programmes .card.click, .fig-grid .card, .sig-tilt', cur = null, raf = 0, bound = false;
  function tiltOn() {
    if (bound || !matchMedia('(pointer: fine)').matches) return; bound = true;
    document.addEventListener('pointermove', function (e) {
      if (root.dataset.depth !== 'on' || root.dataset.still === 'on' || e.pointerType === 'touch') return;
      var el = e.target.closest && e.target.closest(TILT);
      if (cur && cur !== el) settle(cur);
      if (!el) { cur = null; return; }
      cur = el; el.classList.add('is-tilt');
      if (raf) return; raf = requestAnimationFrame(function () {
        raf = 0; if (!cur) return; var r = cur.getBoundingClientRect();
        cur.style.setProperty('--tx', (((e.clientX - r.left) / r.width) * 2 - 1).toFixed(3)); cur.style.setProperty('--ty', (((e.clientY - r.top) / r.height) * 2 - 1).toFixed(3));
      });
    }, { passive: true });
    document.addEventListener('pointerout', function (e) { if (!e.relatedTarget && cur) { settle(cur); cur = null; } });
  }
  function settle(el) { el.classList.remove('is-tilt'); el.style.setProperty('--tx', 0); el.style.setProperty('--ty', 0); }
})();
