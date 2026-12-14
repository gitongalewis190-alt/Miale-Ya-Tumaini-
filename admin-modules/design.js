/* Miale ya Tumaini · admin-modules/design.js
   Identity > Design: every Signature option in one page, with a live preview beside it (the real site in a frame, at phone, tablet or desktop width).
   Every change goes through MT.setDesign, so it saves, shows "Saved", writes History and Activity, and can be undone.
   The page never edits colours, shapes, type or motion: those keep their own pages, and this page links to them. REDESIGN-PLAN.md 5.1. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT || !MT.adm || !MT.adm.addPage) return;
  var A = MT.adm, $ = MT.$, $$ = MT.$$, esc = MT.esc, box = A.panelBox;
  var ICON = '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4M3 9h18"/>';

  var STR_SW = { 'Design': 'Muundo' };
  function d() { return MT.design(); }
  function seg(path, opts, cur, label) {
    return '<div class="seg" role="group" aria-label="' + esc(label) + '"><span class="th"></span>' + opts.map(function (o) {
      return '<button type="button" data-ds="' + path + '" data-v="' + esc(String(o[0])) + '" aria-pressed="' + (String(cur) === String(o[0])) + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>';
  }
  function row(title, hint, ctl) { return '<div class="dsrow"><div><b>' + esc(title) + '</b>' + (hint ? '<p class="muted" style="margin:2px 0 0;font-size:.85rem">' + esc(hint) + '</p>' : '') + '</div><div>' + ctl + '</div></div>'; }
  function onoff(path, cur, label) { return seg(path, [['true', 'On'], ['false', 'Off']], cur ? 'true' : 'false', label); }

  /* contrast of white text on a black scrim over a photo of a given grey; the readout the owner sees */
  function lum(v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }
  function scrimRatio(alpha, grey) { var bg = grey * (1 - alpha), L = lum(bg); return 1.05 / (L + .05); }

  function html() {
    var D = d(), cap = { off: 'Still', subtle: 'Subtle', rich: 'Rich', max: 'Maximum' }[(MT.look().motion) || 'rich'] || 'Rich';
    var mid = scrimRatio(D.hero.scrim / 100, 128), bright = scrimRatio(D.hero.scrim / 100, 255);
    var lvl = MT.sig && MT.sig.scrollLevel ? MT.sig.scrollLevel() : D.scroll;
    var sys = box('Look', row('Design', 'Signature is the new look. Classic is the previous look and stays available.', seg('system', [['signature', 'Signature'], ['classic', 'Classic']], D.system, 'Design')) +
      row('Palette', 'Porcelain is milk white with a dark Midnight theme. Mangrove is the original green.', seg('palette', [['porcelain', 'Porcelain'], ['mangrove', 'Mangrove']], D.palette, 'Palette')) +
      row('Editorial accents', 'A serif accent phrase in headings.', onoff('accents', D.accents, 'Accents')) +
      row('Density', 'How much air sits between things.', seg('density', [['airy', 'Airy'], ['balanced', 'Balanced'], ['compact', 'Compact']], D.density, 'Density')) +
      '<p class="muted" style="margin:10px 0 0">Colours, shapes, type and motion stay on their own pages: <a href="#/admin/brand">Brand and colours</a>, <a href="#/admin/shapes">Shapes and glass</a>, <a href="#/admin/type">Typography</a>, <a href="#/admin/motion">Motion</a>.</p>');
    var hero = box('First view', row('Style', 'Auto uses a full photo when you have one, and type with rays when you do not.', seg('hero.style', [['auto', 'Auto'], ['cinematic', 'Photo'], ['type', 'Type'], ['split', 'Split']], D.hero.style, 'Hero style')) +
      row('Height', 'Of the photo style.', seg('hero.height', [['full', 'Full'], ['tall', 'Tall'], ['compact', 'Compact']], D.hero.height, 'Hero height')) +
      row('Photo darkening', 'Keeps the words readable on a photo. ' + D.hero.scrim + '%', '<input type="range" min="0" max="60" step="2" value="' + D.hero.scrim + '" data-ds-range="hero.scrim" aria-label="Photo darkening">') +
      '<p class="' + (mid >= 4.5 ? 'ok' : 'err') + '" style="margin:6px 0 0;font-weight:600">Text contrast on a mid-grey photo: ' + mid.toFixed(1) + ':1 ' + (mid >= 4.5 ? '✓' : '. Raise the darkening.') + '</p>' +
      (bright < 4.5 ? '<p class="muted" style="margin:4px 0 0">On a very bright photo it is ' + bright.toFixed(1) + ':1. Prefer darker photos, or raise the darkening.</p>' : '') +
      row('Figures in the first view', 'Three small numbers under the buttons (not shown with a full photo).', onoff('hero.figs', D.hero.figs, 'Hero figures')));
    var look3 = box('Depth and movement', row('Scrolling effects', 'Off, Refined, Immersive or Extreme. Never more than your Motion setting allows (now ' + cap + ', so the site is using ' + lvl + ').', seg('scroll', [['off', 'Off'], ['refined', 'Refined'], ['immersive', 'Immersive'], ['extreme', 'Extreme']], D.scroll, 'Scrolling effects')) +
      row('3D depth', 'Tilt under the pointer, raised icons and numerals, photos set into cards.', onoff('depth', D.depth, '3D depth')) +
      row('Floating 3D shapes', 'Cubes and rings in the first view and in Impact. Hidden on phones.', onoff('entities', D.entities, 'Floating shapes')) +
      row('Rays motif', 'Lines that radiate behind the headline.', onoff('rays.on', D.rays.on, 'Rays')) +
      row('Rays density', '', seg('rays.n', [[24, 'Light'], [48, 'Normal'], [72, 'Dense']], D.rays.n, 'Rays density')) +
      row('Rays colour', '', seg('rays.color', [['brand', 'Brand'], ['gold', 'Gold'], ['ink', 'Ink']], D.rays.color, 'Rays colour')));
    var nav = box('Navigation', row('Style', 'A floating island, or a full-width bar.', seg('nav.style', [['island', 'Island'], ['bar', 'Bar']], D.nav.style, 'Navigation style')) +
      row('Section bar', 'Shows where you are on the page, after the first screen.', onoff('nav.sectionBar', D.nav.sectionBar, 'Section bar')) +
      row('Admin link in the header', 'The Admin link in the footer always stays.', onoff('nav.admin', D.nav.admin, 'Admin link')) +
      row('Ticker', 'A slow line of what you do under the first view.', onoff('ticker', D.ticker, 'Ticker')) +
      row('Programme cards', 'Gallery slides sideways, Bento is a grid, List is plain rows.', seg('sections.variant.programmes', [['gallery', 'Gallery'], ['bento', 'Bento'], ['list', 'List']], (D.sections.variant || {}).programmes || 'gallery', 'Programme cards')) +
      row('Card captions', 'Words under the photo, or over it.', seg('cardCaption', [['panel', 'Under'], ['photo', 'Over']], D.cardCaption, 'Card captions')));
    var reset = box('Start again', '<p class="muted" style="margin:0 0 10px">Puts every option on this page back to the Signature defaults. A restore point is saved first. Your words, photos and other settings are not touched.</p><button type="button" class="btn btn-ghost" data-ds-reset="1">Reset to Signature defaults</button>');
    return sys + hero + look3 + nav + reset;
  }

  /* ---------- the live preview: the real site in a frame ---------- */
  var DEV = 'desktop', lastY = 0;
  var DW = { phone: 390, tablet: 768, desktop: 1280 };
  function preview(hash) {
    var tabs = '<div class="seg" role="group" aria-label="Device"><span class="th"></span>' + [['phone', 'Phone'], ['tablet', 'Tablet'], ['desktop', 'Desktop']].map(function (x) { return '<button type="button" data-dsdev="' + x[0] + '" aria-pressed="' + (DEV === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
    return '<div class="dspv" data-hash="' + esc(hash || '') + '">' + tabs + '<div class="dsstage"><iframe id="dsf" title="Site preview" tabindex="-1"></iframe></div></div>';
  }
  function fit() {
    var st = $('.dsstage'), f = $('#dsf'); if (!st || !f) return;
    var W = DW[DEV], w = st.clientWidth || 400, k = Math.min(1, w / W), H = 560;
    f.style.width = W + 'px'; f.style.height = Math.round(H / k) + 'px'; f.style.transform = 'scale(' + k + ')'; st.style.height = H + 'px';
  }
  function load() {
    var f = $('#dsf'); if (!f) return;
    var h = ($('.dspv') || {}).dataset ? $('.dspv').dataset.hash : '';
    f.onload = function () { try { var w = f.contentWindow; if (h) { var e = w.document.getElementById(h); if (e) e.scrollIntoView({ behavior: 'instant', block: 'start' }); } else if (lastY) w.scrollTo(0, lastY); } catch (e) {} };
    if (window.__MT_SELF) f.srcdoc = window.__MT_SELF.replace('<head>', '<head><script>window.MT_PREVIEW_MODE=1<\/script>'); else f.src = 'index.html?preview=1#/';
    fit();
  }
  MT.adm.dsPreviewLoad = load; MT.adm.dsPreview = preview;
  var timer = null;
  function refresh() { clearTimeout(timer); timer = setTimeout(function () { var f = $('#dsf'); try { lastY = f && f.contentWindow ? f.contentWindow.scrollY : 0; } catch (e) {} load(); }, 450); }
  MT.adm.dsRefresh = refresh;
  addEventListener('resize', fit);

  function val(v) { return v === 'true' ? true : v === 'false' ? false : /^\d+$/.test(v) ? +v : v; }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ds]');
    if (b && $('#pvBody') && A.cur() === 'design') {
      var path = b.dataset.ds; MT.setDesign(path, val(b.dataset.v), 'Design: ' + path.replace(/\./g, ' ') + ' = ' + b.dataset.v); A.panel('design'); MT.flash && MT.flash(); MT.placeSeg(); return;
    }
    var dv = e.target.closest && e.target.closest('[data-dsdev]');
    if (dv) { DEV = dv.dataset.dsdev; $$('[data-dsdev]').forEach(function (x) { x.setAttribute('aria-pressed', x === dv); }); MT.placeSeg(); fit(); return; }
    if (e.target.closest && e.target.closest('[data-ds-reset]')) {
      if (!confirm('Put every Design option back to the Signature defaults? A restore point is saved first.')) return;
      var go = function () { MT.setLookLogged('design', Object.assign({}, JSON.parse(JSON.stringify(MT.DESIGN_DEF)), { system: 'signature', v: 2 }), 'Design: reset to Signature defaults'); A.panel('design'); MT.flash && MT.flash(); MT.toast('Design reset', 'ok'); };
      if (A.snapshot) { try { A.snapshot('Before Design reset').then(go, go); } catch (er) { go(); } } else go();
    }
  });
  document.addEventListener('input', function (e) {
    var r = e.target.closest && e.target.closest('[data-ds-range]'); if (!r || A.cur() !== 'design') return;
    MT.setDesign(r.dataset.dsRange, +r.value, 'Design: ' + r.dataset.dsRange.replace(/\./g, ' ') + ' = ' + r.value); refresh();
    var p = r.closest('.dsrow'); if (p) { var m = p.querySelector('.muted'); if (m) m.textContent = 'Keeps the words readable on a photo. ' + r.value + '%'; }
  });
  MT.on('look:applied', function () { if (A.cur && A.cur() === 'design') refresh(); });

  A.addPage('design', 'Design', ICON, {
    split: true, sub: 'The whole look of the site, with a live preview. Every change saves at once and can be undone from History.',
    html: html, preview: function () { return preview(''); }, after: function () { MT.placeSeg(); load(); setTimeout(MT.placeSeg, 350); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { MT.placeSeg(); }); }
  });
})();
