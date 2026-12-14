/* Miale ya Tumaini · modules/sig/nav.js
   Signature navigation (REDESIGN-PLAN.md 4.1). The header keeps all its original elements (other scripts use them); the look is css/sig-nav.css.
   This file adds: the language, appearance and share rows inside Comfort (and inside the phone menu), the phone menu's footer with the Give button
   and the help lines, focus and Esc handling for the phone menu, and the section bar. Nothing here changes Leave quickly. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var $ = MT.$, $$ = MT.$$, esc = MT.esc;

  MT.strings({
    nv_lang: 'Language', nv_theme: 'Appearance', nv_light: 'Light', nv_dark: 'Dark', nv_auto: 'Auto', nv_share: 'Share this site', nv_bar: 'Sections'
  }, {
    nv_lang: 'Lugha', nv_theme: 'Mwonekano', nv_light: 'Mwanga', nv_dark: 'Giza', nv_auto: 'Otomatiki', nv_share: 'Shiriki tovuti hii', nv_bar: 'Sehemu'
  });

  function sig() { return MT.design().system === 'signature'; }

  /* ---------- language, appearance, share ---------- */
  function seg(name, label, opts, cur) {
    return '<div class="sig-seg" data-ready="no" role="radiogroup" aria-label="' + esc(label) + '">' + opts.map(function (o) {
      return '<label><input type="radio" name="' + name + '" value="' + o[0] + '"' + (o[0] === cur ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>';
    }).join('') + '</div>';
  }
  /* where = 'c' (Comfort) or 'm' (phone menu): radio groups need different names so the two never share a selection */
  MT.comfortTop = function (where) {
    if (!sig()) return '';
    var w = where === 'm' ? 'm' : 'c', lang = MT.getLang(), th = MT.LS.get('mt-theme') || 'system';
    return '<div class="sig-cf-row"><p class="lab">' + esc(MT.sec('nv_lang')) + '</p>' + seg('cf-lang-' + w, MT.sec('nv_lang'), [['en', 'English'], ['sw', 'Kiswahili']], lang) + '</div>' +
      '<div class="sig-cf-row"><p class="lab">' + esc(MT.sec('nv_theme')) + '</p>' + seg('cf-theme-' + w, MT.sec('nv_theme'), [['light', MT.sec('nv_light')], ['dark', MT.sec('nv_dark')], ['system', MT.sec('nv_auto')]], th) + '</div>' +
      (w === 'c' ? '<button type="button" class="sig-cf-share" data-cf-share>' + esc(MT.sec('nv_share')) + '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/></svg></button>' : '');
  };
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t || t.type !== 'radio' || !t.name) return;
    if (/^cf-lang-/.test(t.name)) { MT.setLang(t.value); setTimeout(function () { MT.comfortRefresh && MT.comfortRefresh(); menuFoot(); }, 60); }
    else if (/^cf-theme-/.test(t.name)) { MT.applyTheme(t.value); MT.comfortRefresh && MT.comfortRefresh(); menuFoot(); }
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-cf-share]'); if (!b) return;
    var c = $('#comfort'); if (c) c.hidden = true; var a = $('#a11ybtn'); if (a) a.setAttribute('aria-expanded', 'false');
    var s = $('#shnav'); if (s) s.click();
  });

  /* ---------- phone menu footer: Give, the help lines, language and appearance ---------- */
  function tel(v) { var first = String(v || '').split(/\s+(?:or|au)\s+/i)[0]; return 'tel:' + first.replace(/[^\d]/g, ''); }
  function menuFoot() {
    var nav = $('#nav'); if (!nav) return;
    var old = nav.querySelector('.sig-menu-foot'); if (old) old.remove();
    if (!sig()) return;
    var H = MT.get('help'), lines = (MT.get('helplines') || []).filter(function (l) { return l && l.v; }).slice(0, 3), g = $('#navgive');
    nav.insertAdjacentHTML('beforeend', '<div class="sig-menu-foot"><a class="btn btn-p" href="#give" data-track="donate" data-d="menu">' + esc(g ? g.textContent : MT.sec('nav_give')) + '</a>' +
      (H.on && lines.length ? '<div class="sig-menu-help"><b>' + esc(H.t) + '</b>' + lines.map(function (l) { return '<a href="' + esc(tel(l.v)) + '" data-track="call" data-d="menu ' + esc(l.v) + '"><span>' + esc(l.n) + '</span><b>' + esc(l.v) + '</b></a>'; }).join('') + '</div>' : '') +
      MT.comfortTop('m') + '</div>');
    $$(':scope > a, :scope > button.mg-trig', nav).forEach(function (el, i) { el.style.setProperty('--k', i); });
  }

  /* ---------- phone menu: the page behind is inert while it is open; Esc closes it and returns focus ---------- */
  function watchMenu() {
    var nav = $('#nav'), bg = $('#burger'); if (!nav || !bg || nav.dataset.sigWatch) return; nav.dataset.sigWatch = '1';
    new MutationObserver(function () {
      var open = nav.classList.contains('open');
      ['main', '.foot'].forEach(function (s) { var el = $(s); if (el) { if (open && sig()) el.setAttribute('inert', ''); else el.removeAttribute('inert'); } });
      if (open && sig()) { var f = $('a, button', nav); if (f) f.focus({ preventScroll: true }); }
    }).observe(nav, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && nav.classList.contains('open') && sig()) { bg.click(); bg.focus(); } });
  }

  /* ---------- section bar ---------- */
  var SKIP = { hero: 1, landing: 1, whatsnew: 1, ticker: 1, remind: 1, storiesEmpty: 1, volunteer: 1 };
  var bar = null, items = [];
  function buildBar() {
    var old = $('#sigbar'); if (old) old.remove(); bar = null; items = [];
    var d = MT.design(); if (d.system !== 'signature' || !d.nav.sectionBar) return;
    var lang = MT.getLang(), seen = {};
    $$('#main > [data-part]').forEach(function (el) {
      var id = el.dataset.part; if (SKIP[id] || !el.id || seen[el.id] || el.hidden) return; seen[el.id] = 1;
      var m = MT.sectionMeta(id), lab = m.label && m.label[lang] || id; items.push({ el: el, id: el.id, label: lab });
    });
    items = items.slice(0, 8); if (!items.length) return;
    var B = MT.get('brand'), g = $('#navgive');
    bar = document.createElement('div'); bar.className = 'sig-bar'; bar.id = 'sigbar'; bar.setAttribute('role', 'navigation'); bar.setAttribute('aria-label', MT.sec('nv_bar'));
    bar.innerHTML = '<div class="sig-bar-in"><span class="sig-bar-t">' + esc(B.name) + '</span><div class="sig-bar-l">' + items.map(function (i) { return '<a href="#' + esc(i.id) + '">' + esc(i.label) + '</a>'; }).join('') + '</div>' +
      '<a class="btn btn-p" href="#give" data-track="donate" data-d="bar">' + esc(g ? g.textContent : MT.sec('nav_give')) + '</a></div>';
    var hdr = $('#hdr'); hdr.parentNode.insertBefore(bar, hdr.nextSibling);
  }
  function barTick() {
    if (!bar || !bar.isConnected) return;
    var hero = $('#top'), past = hero ? hero.getBoundingClientRect().bottom < 40 : scrollY > 400, hdr = $('#hdr');
    bar.classList.toggle('on', past);
    document.documentElement.style.setProperty('--sig-bar-h', past ? '44px' : '0px');
    var top = hdr.classList.contains('hide') ? 0 : Math.max(0, Math.round(hdr.getBoundingClientRect().bottom));
    bar.style.setProperty('--sig-bar-top', top + 'px');
    var cur = '', i; for (i = 0; i < items.length; i++) { if (items[i].el.getBoundingClientRect().top <= 140) cur = items[i].id; }
    $$('.sig-bar-l a', bar).forEach(function (a) { if (a.getAttribute('href') === '#' + cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  MT.sig.scroll(barTick);

  MT.on('site:rendered', function () { buildBar(); menuFoot(); watchMenu(); barTick(); });
})();
