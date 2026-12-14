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

  /* system stays 'classic' until Signature is complete (REDESIGN-PLAN.md P9 flips the default). Test with ?design=signature or Admin > Identity > Design. */
  var DEF = {
    system: 'classic',                       /* classic | signature */
    palette: 'porcelain',                    /* porcelain | midnight | mangrove */
    accents: true,                           /* serif accent phrase in headings */
    density: 'balanced',                     /* airy | balanced | compact */
    hero: { style: 'auto', height: 'full', scrim: 38, figs: true },   /* style: auto | cinematic | type | split */
    rays: { on: true, n: 48, color: 'brand' },                        /* color: brand | gold | ink */
    nav: { style: 'island', sectionBar: true, admin: false },         /* style: island | bar */
    ticker: false,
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
    var S = MT.S(), d = merge(DEF, S.look && S.look.design);
    if (urlDesign) d.system = urlDesign;
    return d;
  }
  MT.design = design;

  /* Set one value by dotted path ('hero.style'). `label` is what History and the Activity log call it. */
  function setDesign(path, value, label) {
    var S = MT.S(), next = JSON.parse(JSON.stringify((S.look && S.look.design) || {})), p = String(path).split('.'), o = next;
    for (var i = 0; i < p.length - 1; i++) { if (!o[p[i]] || typeof o[p[i]] !== 'object') o[p[i]] = {}; o = o[p[i]]; }
    o[p[p.length - 1]] = value;
    MT.setLookLogged('design', next, label || ('Design: ' + path));
  }
  MT.setDesign = setDesign;
  MT.keyLabel('look:design', 'Design');

  /* attributes the CSS reads; the structure signature decides whether the page must be rebuilt */
  var lastSig = null;
  MT.on('look:applied', function () {
    var d = design(), h = document.documentElement;
    h.dataset.design = d.system; h.dataset.palette = d.palette; h.dataset.density = d.density;
    h.dataset.nav = d.nav.style; h.dataset.rays = d.rays.on ? 'on' : 'off'; h.dataset.hero = d.hero.style;
    h.dataset.accents = d.accents ? 'on' : 'off';
    var sig = JSON.stringify([d.system, d.sections, d.hero.style, d.hero.height, d.hero.figs, d.rays, d.nav.sectionBar, d.ticker, d.cardCaption]);
    var changed = lastSig !== null && sig !== lastSig; lastSig = sig;
    var site = $('#site');
    if (changed && site && !site.hidden && MT.renderSite) MT.renderSite();
  });
})();
