/* Miale ya Tumaini · modules/sig/core.js
   Signature design system: state and plumbing. Read REDESIGN-PLAN.md (sections 2 and 3) first.
   - MT.design()               the design settings, saved values merged over DEF (a new field never shows as undefined)
   - MT.setDesign(path, v, label)  the only way to change them: saves, writes History and the Activity log, re-renders when the page structure changed
   - writes <html data-design data-palette data-density data-nav data-rays data-hero> on every MT.applyLook() (event 'look:applied')
   Everything lives in S.look.design, so it rides in the existing content row. Never put a person's name, phone or email in it. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var $ = MT.$;

  /* Signature is the default since P9 (REDESIGN-PLAN.md). ?design=classic or Admin > Identity > Design brings the previous look back. */
  var DEF = {
    system: 'signature',                     /* signature | classic (Classic stays selectable in Admin > Identity > Design) */
    palette: 'porcelain',                    /* porcelain (its dark theme is Midnight) | mangrove */
    accents: true,                           /* serif accent phrase in headings */
    density: 'balanced',                     /* airy | balanced | compact */
    hero: { style: 'auto', height: 'full', scrim: 38, figs: true },   /* style: auto | cinematic | type | split */
    rays: { on: true, n: 48, color: 'brand' },                        /* color: brand | gold | ink */
    nav: { style: 'island', sectionBar: true, admin: false },         /* style: island | bar */
    ticker: false,
    scroll: 'immersive',                     /* off | refined | immersive | extreme: how much the page reacts to scrolling (capped by the Motion level) */
    depth: true,                             /* 3D tilt, raised icons and figures, photos set into cards */
    entities: true,                          /* floating 3D shapes in the first view and Impact */
    sections: { order: [], hide: {}, variant: {}, tone: {} },         /* Website > Page layout */
    cardCaption: 'panel'                     /* panel | photo */
  };
  MT.DESIGN_DEF = DEF;

  function merge(d, v) {
    if (v === undefined || v === null) return JSON.parse(JSON.stringify(d));
    if (Array.isArray(d) || typeof d !== 'object') return v;
    var o = {}; Object.keys(d).forEach(function (k) { o[k] = merge(d[k], v[k]); });
    Object.keys(v).forEach(function (k) { if (!(k in o)) o[k] = v[k]; });      /* keep unknown keys: sections.hide / variant / tone are open maps */
    return o;
  }
  var urlDesign = (/[?&]design=(signature|classic)\b/.exec(location.search) || [])[1] || '';
  function design() {
    var S = MT.S(), st = S.look && S.look.design, d;
    /* A design saved before v2 (earlier testing, Classic as default) never chose the milk-white Signature look on purpose: ignore its system and palette. Any choice made from now on is stamped v:2 and kept. */
    if (st && !st.v) { st = Object.assign({}, st); delete st.system; delete st.palette; }
    d = merge(DEF, st);
    if (urlDesign) d.system = urlDesign;
    return d;
  }
  MT.design = design;

  /* Set one value by dotted path ('hero.style'). `label` is what History and the Activity log call it. */
  function setDesign(path, value, label) {
    var S = MT.S(), next = JSON.parse(JSON.stringify((S.look && S.look.design) || {})), p = String(path).split('.'), o = next;
    for (var i = 0; i < p.length - 1; i++) { if (!o[p[i]] || typeof o[p[i]] !== 'object') o[p[i]] = {}; o = o[p[i]]; }
    o[p[p.length - 1]] = value;
    if (!next.v) { next.v = 2; if (!next.system) next.system = 'signature'; if (!next.palette) next.palette = DEF.palette; }
    MT.setLookLogged('design', next, label || ('Design: ' + path));
  }
  MT.setDesign = setDesign;
  MT.keyLabel('look:design', 'Design');
  MT.strings({ car_prev: 'Previous', car_next: 'Next', car_of: 'of' }, { car_prev: 'Iliyotangulia', car_next: 'Inayofuata', car_of: 'ya' });

  /* attributes the CSS reads; the structure signature decides whether the page must be rebuilt */
  var lastSig = null;
  MT.on('look:applied', function () {
    var d = design(), h = document.documentElement;
    h.dataset.design = d.system; h.dataset.palette = d.palette; h.dataset.density = d.density;
    h.dataset.nav = d.nav.style; h.dataset.rays = d.rays.on ? 'on' : 'off'; h.dataset.hero = d.hero.style;
    h.dataset.accents = d.accents ? 'on' : 'off'; h.dataset.navadmin = d.nav.admin ? 'on' : 'off'; h.dataset.sectionbar = d.nav.sectionBar ? 'on' : 'off';
    if (MT.sig.applyDepth) MT.sig.applyDepth(d);
    var sig = JSON.stringify([d.system, d.sections, d.hero.style, d.hero.height, d.hero.figs, d.entities, d.rays, d.nav.sectionBar, d.ticker, d.cardCaption]);
    if (d.system === 'signature') {                    /* Signature's own defaults apply until the owner picks a shape or a font */
      var L = MT.S().look || {}, hd = $('#hdr');
      if (!L.morph) { h.dataset.morph = 'studio'; if (hd) hd.dataset.morph = 'studio'; }
      if (!L.font) { var f = MT.loadFont('signature'); h.style.setProperty('--fd', f.fd); h.style.setProperty('--fb', f.fb); h.style.setProperty('--fwh', f.fwh); }
    }
    var changed = lastSig !== null && sig !== lastSig; lastSig = sig;
    var site = $('#site');
    if (changed && site && !site.hidden && MT.renderSite) MT.renderSite();
  });

  /* ---------- one scroll listener for the whole Signature layer (passive, rAF-throttled) ---------- */
  var cbs = [], tick = false;
  function onScroll(fn) { cbs.push(fn); try { fn(); } catch (e) {} }
  addEventListener('scroll', function () { if (tick) return; tick = true; requestAnimationFrame(function () { tick = false; cbs.forEach(function (f) { try { f(); } catch (e) {} }); }); }, { passive: true });
  function motion() { return document.documentElement.dataset.motion || 'rich'; }
  MT.sig = { scroll: onScroll, motion: motion };

  /* ---------- tones ---------- */
  var TONE = { hero: 'light', landing: 'light', whatsnew: 'light', ticker: 'light', mission: 'light', story: 'tint', programmes: 'light', impact: 'dark', give: 'tint', faq: 'light', storiesEmpty: 'light',
    remind: 'tint', gallery: 'dark', films: 'dark', videos: 'dark', voices: 'light', stories: 'light', how: 'light', help: 'tint', volunteer: 'brand', blog: 'light', visit: 'tint', share: 'light' };
  MT.sig.TONES = ['light', 'tint', 'dark', 'brand'];
  function partOf(el) { return el.dataset.part || ''; }
  function applyTones() {
    var main = $('#main'); if (!main) return;
    var d = design(), kids = [].slice.call(main.children);
    if (d.system !== 'signature') { kids.forEach(function (el) { el.removeAttribute('data-tone'); }); return; }
    var saved = d.sections.tone || {}, prev = '', prevGroup = '', cur = '', i;
    for (i = 0; i < kids.length; i++) {
      var el = kids[i], id = partOf(el), tone;
      if (id) {
        cur = id; tone = saved[id] || TONE[id] || 'light';
        var g = MT.sectionMeta(id).group || '';
        /* two neighbouring parts never share a non-light tone (the media group is one band, so it may) */
        if (tone !== 'light' && tone === prev && !(g && g === prevGroup)) tone = 'light';
        if (id === 'hero' && el.dataset.hero === 'cinematic' && !saved.hero) tone = 'dark';   /* white type on the photo */
        prev = tone; prevGroup = g;
      } else if (el.matches && el.matches('.mhub, .mhub-band')) {       /* the media hub's bar and bands take the tone of the part they introduce */
        var nx = kids.slice(i + 1).filter(function (k) { return partOf(k); })[0];
        tone = nx ? (saved[partOf(nx)] || TONE[partOf(nx)] || 'light') : prev;
      } else tone = prev || 'light';
      el.dataset.tone = tone;
    }
  }
  MT.on('site:rendered', applyTones);

  /* the phone's status bar follows the tone under the header */
  function themeColor() {
    if (design().system !== 'signature') return;
    var els = [].slice.call(document.querySelectorAll('#main > [data-tone]')), y = 64, cur = null;
    els.forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top <= y && r.bottom > y) cur = el; });
    cur = cur || els[0]; if (!cur) return;
    var c = getComputedStyle(cur).getPropertyValue('--tone-bg').trim(), m = document.querySelector('meta[name=theme-color]');
    if (c && m && m.content !== c) m.content = c;
  }
  onScroll(themeColor); MT.on('site:rendered', themeColor);

  /* ---------- rays: the brand motif ---------- */
  MT.rays = function (host, o) {
    if (!host) return null;
    o = Object.assign({ n: design().rays.n, color: design().rays.color, from: [50, 100], arc: [205, 335], r0: 150, r1: 980, mode: 'draw', spin: false }, o || {});
    var old = host.querySelector(':scope > .sig-rays'); if (old) old.remove();
    var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), cx = o.from[0] * 10, cy = o.from[1] * 10, n = Math.max(1, o.n | 0), i;
    s.setAttribute('class', 'sig-rays rc-' + o.color + (o.mode === 'draw' ? ' draw' : '') + (o.spin ? ' spin' : '')); s.setAttribute('viewBox', '0 0 1000 1000');
    s.setAttribute('preserveAspectRatio', 'xMidYMid slice'); s.setAttribute('aria-hidden', 'true'); s.setAttribute('focusable', 'false');
    s.style.setProperty('--rx', o.from[0] + '%'); s.style.setProperty('--ry', o.from[1] + '%');
    for (i = 0; i < n; i++) {
      var a = (o.arc[0] + (o.arc[1] - o.arc[0]) * (n === 1 ? .5 : i / (n - 1))) * Math.PI / 180, k = [1, .86, .94, .78][i % 4], l = document.createElementNS(NS, 'line');
      l.setAttribute('x1', (cx + Math.cos(a) * o.r0).toFixed(1)); l.setAttribute('y1', (cy + Math.sin(a) * o.r0).toFixed(1));
      l.setAttribute('x2', (cx + Math.cos(a) * (o.r0 + (o.r1 - o.r0) * k)).toFixed(1)); l.setAttribute('y2', (cy + Math.sin(a) * (o.r0 + (o.r1 - o.r0) * k)).toFixed(1));
      l.setAttribute('pathLength', '1'); l.style.setProperty('--i', i); s.appendChild(l);
    }
    host.insertBefore(s, host.firstChild); return s;
  };

  /* ---------- carousel: native scroll snap, buttons, roles, keys ---------- */
  var CHEV = { prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>', next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>' };
  MT.carousel = function (root, o) {
    o = Object.assign({ label: '' }, o || {});
    var track = root && root.querySelector('.sig-car-track'); if (!track || root.dataset.carReady) return null; root.dataset.carReady = '1';
    root.classList.add('sig-car'); root.setAttribute('role', 'region'); root.setAttribute('aria-roledescription', 'carousel'); if (o.label) root.setAttribute('aria-label', o.label);
    var slides = [].slice.call(track.children); track.setAttribute('role', 'group'); track.tabIndex = 0; if (o.label) track.setAttribute('aria-label', o.label);
    slides.forEach(function (s, i) {      /* a slide that already has its own role and name (a programme card is a button) keeps them */
      s.classList.add('sig-car-slide');
      if (!s.getAttribute('role')) { s.setAttribute('role', 'group'); s.setAttribute('aria-roledescription', 'slide'); }
      if (!s.getAttribute('aria-label')) s.setAttribute('aria-label', (i + 1) + ' ' + MT.sec('car_of') + ' ' + slides.length);
    });
    var nav = document.createElement('div'); nav.className = 'sig-car-nav';
    nav.innerHTML = '<button type="button" class="sig-car-btn" data-dir="-1" aria-label="' + MT.esc(MT.sec('car_prev')) + '">' + CHEV.prev + '</button><button type="button" class="sig-car-btn" data-dir="1" aria-label="' + MT.esc(MT.sec('car_next')) + '">' + CHEV.next + '</button>';
    root.appendChild(nav);
    var bp = nav.children[0], bn = nav.children[1], st = null;
    function stepPx() { var a = slides[0], b = slides[1]; return a ? (b ? b.offsetLeft - a.offsetLeft : a.offsetWidth) : 300; }
    function go(dir) { track.scrollBy({ left: dir * stepPx(), behavior: motion() === 'off' ? 'auto' : 'smooth' }); if (MT.sfx) MT.sfx('select'); }
    function update() { var max = track.scrollWidth - track.clientWidth; nav.hidden = max <= 2; bp.disabled = track.scrollLeft <= 2; bn.disabled = track.scrollLeft >= max - 2; }
    nav.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b && !b.disabled) go(+b.dataset.dir); });
    track.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
    track.addEventListener('scroll', function () { clearTimeout(st); update(); st = setTimeout(update, 120); }, { passive: true });
    addEventListener('resize', update); update(); setTimeout(update, 300);
    return { update: update, go: go };
  };

  /* ---------- segmented control: slides its thumb to the checked option ---------- */
  MT.segment = function (el) {
    if (!el) return;
    function place() { var c = el.querySelector('input:checked'), lab = c && c.closest('label'); if (!lab || !lab.offsetWidth) return; el.style.setProperty('--seg-x', lab.offsetLeft + 'px'); el.style.setProperty('--seg-w', lab.offsetWidth + 'px'); el.dataset.ready = 'yes'; }
    el.dataset.ready = 'no'; place(); el.addEventListener('change', place); addEventListener('resize', place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
  };

  /* ---------- sheet: a dialog that is a bottom sheet on phones; swipe the handle down to close ---------- */
  MT.sheet = function (dlg) {
    if (!dlg || dlg.dataset.sheet) return; dlg.dataset.sheet = '1'; dlg.classList.add('sig-sheet');
    var g = dlg.querySelector('.sig-grab'); if (!g) { g = document.createElement('span'); g.className = 'sig-grab'; g.setAttribute('aria-hidden', 'true'); dlg.insertBefore(g, dlg.firstChild); }
    var y0 = null;
    g.addEventListener('pointerdown', function (e) { y0 = e.clientY; g.setPointerCapture(e.pointerId); });
    g.addEventListener('pointermove', function (e) { if (y0 === null) return; var dy = Math.max(0, e.clientY - y0); dlg.style.transform = 'translateY(' + dy + 'px)'; });
    function end(e) { if (y0 === null) return; var dy = e.clientY - y0; y0 = null; dlg.style.transform = ''; if (dy > 90) dlg.close(); }
    g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
  };
})();
