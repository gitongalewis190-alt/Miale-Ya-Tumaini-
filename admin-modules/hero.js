/* Miale ya Tumaini · admin-modules/hero.js
   Media > Home photo. The owner chooses: ONE image, or a SLIDER of several with an order and a timing.
   Config lives in S.heroCfg = { mode: 'single'|'slider', order: [ids], ms: 5000, t: { id: seconds } } and is read by app.js (heroCfg, heroFrame, heroSched).
   The first picture loads at once, the others load after it. Still motion shows only the first. The consent rule is applied by MT.imgAllowed. */
(function () {
  'use strict';
  var MT = window.MT, A = MT && MT.adm; if (!A || !A.addPage) return;
  var $ = MT.$, esc = MT.esc, ic = A.ic, S = function () { return MT.S(); };
  var pv = null;

  function cfg() { return MT.heroCfg(); }
  function save(patch) {
    var s = S(), c = cfg(); s.heroCfg = Object.assign({ mode: c.mode, order: c.order, ms: c.ms, t: c.t }, s.heroCfg || {}, patch);
    s.slots.hero = (s.heroCfg.order || [])[0] || s.slots.hero || null;
    MT.saveS(); MT.heroSched(); MT.flash();
  }
  A.hero = {
    /* from the library: make it the single home photo, or add it to the slider */
    add: function (id, asSingle) {
      var c = cfg(), o = c.order.slice();
      if (asSingle) { o = [id].concat(o.filter(function (x) { return String(x) !== String(id); })); save({ order: o, mode: c.mode === 'slider' ? 'slider' : 'single' }); }
      else { if (!o.length && S().slots.hero) o.push(S().slots.hero); if (o.map(String).indexOf(String(id)) < 0) o.push(id); save({ order: o, mode: 'slider' }); }
    }
  };
  function slideRow(id, i, n) {
    var m = MT.byId(id), c = cfg(), ok = m && MT.imgAllowed(m), t = c.t[id] || '';
    return '<article class="hero-row' + (ok ? '' : ' hid') + '"><span class="hero-n">' + (i + 1) + '</span>' + (m ? '<img src="' + esc(MT.urlOf(m)) + '" alt="" loading="lazy" decoding="async">' : '<div class="hero-gone">Missing</div>') +
      '<div class="hero-info"><b>' + esc((m && (m.title || m.desc)) || 'Photo') + '</b>' + (ok ? '<small>Visible to visitors</small>' : '<small class="warn">Hidden from visitors: ' + (m && MT.showsPeople(m) && !m.consent ? 'consent not confirmed' : 'not available') + '</small>') + '</div>' +
      '<label class="hero-sec"><span>Seconds</span><input class="in" type="number" min="2" max="60" step="1" placeholder="' + Math.round(c.ms / 1000) + '" value="' + esc(t) + '" data-hero-t="' + esc(id) + '" aria-label="Seconds on screen for photo ' + (i + 1) + '"></label>' +
      '<div class="item-a"><button type="button" class="ibtn-s" data-hero-mv="' + i + '|-1" aria-label="Move earlier"' + (i === 0 ? ' disabled' : '') + '>' + ic(A.P.up) + '</button><button type="button" class="ibtn-s" data-hero-mv="' + i + '|1" aria-label="Move later"' + (i === n - 1 ? ' disabled' : '') + '>' + ic(A.P.down) + '</button><button type="button" class="ibtn-s danger" data-hero-rm="' + i + '" aria-label="Remove from the home page">' + ic(A.P.x) + '</button></div></article>';
  }
  function html() {
    var c = cfg(), ids = c.order, lib = A.lib ? A.lib.imgs().filter(function (m) { return !(A.lib.mm(m.id).trashed) && ids.map(String).indexOf(String(m.id)) < 0; }) : [];
    return '<section class="panel"><h3>How should the home page photo work?</h3><div class="hero-mode" role="radiogroup" aria-label="Mode">' +
      '<button type="button" role="radio" aria-checked="' + (c.mode !== 'slider') + '" data-hero-mode="single"><b>One photo</b><small>A single picture beside the headline.</small></button>' +
      '<button type="button" role="radio" aria-checked="' + (c.mode === 'slider') + '" data-hero-mode="slider"><b>Slider</b><small>Several pictures that take turns, in the order and timing you set.</small></button></div>' +
      (c.mode === 'slider' ? '<div class="field"><label for="heroms">Default time on each photo <output id="heromso">' + Math.round(c.ms / 1000) + ' s</output></label><input id="heroms" type="range" min="2" max="30" step="1" value="' + Math.round(c.ms / 1000) + '" data-hero-ms="1"></div>' : '') + '</section>' +
      '<section class="panel"><h3>' + (c.mode === 'slider' ? 'Photos, in order' : 'The photo') + '</h3>' +
      (ids.length ? '<div class="hero-list">' + (c.mode === 'slider' ? ids : ids.slice(0, 1)).map(function (id, i, a) { return slideRow(id, i, a.length); }).join('') + '</div>' : '<p class="muted" style="margin:0">No photo chosen. The site shows the name instead.</p>') +
      '<div class="field"><label for="heroadd">' + (c.mode === 'slider' ? 'Add a photo from the library' : 'Choose a different photo') + '</label><select class="in" id="heroadd" data-hero-add="1"><option value="">Choose…</option>' + lib.map(function (m) { return '<option value="' + esc(m.id) + '">' + esc((m.title || m.desc || 'Photo').slice(0, 50)) + '</option>'; }).join('') + '</select></div>' +
      '<p class="muted" style="margin:0">Need a new picture? <a href="#/admin/images">Add it in the image library</a> first. The first photo loads straight away; the others load after it, so the page stays fast. With motion set to Still, visitors see only the first photo.</p></section>';
  }
  function preview() {
    var c = cfg(), ids = (c.mode === 'slider' ? c.order : c.order.slice(0, 1)).filter(function (id) { var m = MT.byId(id); return m && MT.imgAllowed(m); });
    clearInterval(pv);
    if (!ids.length) return '<div class="pv-site"><div class="frame empty r-portrait"><div class="frame-fallback">' + esc(MT.get('brand').name) + '</div></div></div><p class="muted" style="margin:10px 0 0">Nothing visible yet.</p>';
    var out = '<div class="pv-site"><div class="frame r-' + (MT.get('hero').ratio || 'portrait') + '" id="hpv" style="' + MT.focusStyle('hero') + '">' + ids.map(function (id, i) { return '<img class="hs' + (i === 0 ? ' on' : '') + '" src="' + esc(MT.urlOf(MT.byId(id))) + '" alt="" loading="lazy" decoding="async">'; }).join('') + '</div></div><p class="muted" style="margin:10px 0 0" id="hpvl"></p>';
    if (ids.length > 1) setTimeout(function () {
      var k = 0, el = $('#hpv'); if (!el) return;
      (function step() {
        el = $('#hpv'); if (!el) return;
        $('#hpvl').textContent = 'Photo ' + (k + 1) + ' of ' + ids.length + ' · ' + (c.t[ids[k]] || Math.round(c.ms / 1000)) + ' s';
        pv = setTimeout(function () { var im = el.querySelectorAll('.hs'); im[k].classList.remove('on'); k = (k + 1) % im.length; im[k].classList.add('on'); step(); }, (+c.t[ids[k]] || c.ms / 1000) * 1000);
      })();
    }, 30);
    return out;
  }
  A.addPage('hero', 'Home photo & slider', '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>', {
    split: true, sub: 'One photo, or a slider with the order and timing you choose.', html: html, preview: preview,
    after: function () {
      var Pn = $('#apanel'); if (Pn.dataset.heroWired) return; Pn.dataset.heroWired = '1';
      Pn.addEventListener('click', function (e) {
        if (A.cur() !== 'hero') return; var b = e.target.closest('button'); if (!b) return;
        var c = cfg(), o = c.order.slice();
        if (b.dataset.heroMode) { save({ mode: b.dataset.heroMode, order: o.length ? o : [S().slots.hero].filter(Boolean) }); A.panel('hero'); }
        else if (b.dataset.heroMv) { var q = b.dataset.heroMv.split('|'), i = +q[0], j = i + +q[1]; if (j >= 0 && j < o.length) { var t = o[i]; o[i] = o[j]; o[j] = t; save({ order: o }); A.panel('hero'); } }
        else if (b.dataset.heroRm !== undefined) { o.splice(+b.dataset.heroRm, 1); save({ order: o }); MT.logAct && MT.logAct('Changed the home slider'); A.panel('hero'); }
      });
      Pn.addEventListener('change', function (e) {
        if (A.cur() !== 'hero') return; var el = e.target;
        if (el.dataset.heroAdd && el.value) { A.hero.add(el.value, cfg().mode !== 'slider'); MT.logAct && MT.logAct('Changed the home photo'); A.panel('hero'); }
        else if (el.dataset.heroT !== undefined) { var t = Object.assign({}, cfg().t); if (el.value) t[el.dataset.heroT] = Math.max(2, Math.min(60, +el.value)); else delete t[el.dataset.heroT]; save({ t: t }); A.refreshPreview(); }
      });
      Pn.addEventListener('input', function (e) { if (A.cur() === 'hero' && e.target.dataset.heroMs) { $('#heromso').textContent = e.target.value + ' s'; save({ ms: e.target.value * 1000 }); A.refreshPreview(); } });
    }
  });
})();
