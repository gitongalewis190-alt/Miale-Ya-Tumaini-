/* Miale ya Tumaini · modules/arten-host.js
   Mounts the owner's ARTEN shell (assets/arten/arten-shell.js) ONCE and gives it content.
   Public pages: answers only (modules/arten-public.js). Admin pages: Ask and Do with slash commands (admin-modules/arten.js).
   The shell owns position, triggers and animation and is not edited. The host maps the site's tokens (css/arten-host.css), supplies --brand-deep, tells the shell about dark mode
   (html[data-mode]) and Still motion (html.a-rm), and decides when the button may show. Loaded last. Not mounted inside previews. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT || !window.ArtenShell || MT.IS_PREVIEW) return;
  var esc = MT.esc, inst = null, ctxNow = '', lastSig = '';

  function inAdmin() { return /^#\/admin/.test(location.hash) && MT.adminOn(); }
  function ctx() { return inAdmin() ? 'admin' : 'public'; }

  /* ---------- theme glue ---------- */
  function hex(v) { v = String(v || '').trim(); var m = /^#([0-9a-f]{6})$/i.exec(v); if (m) return v.toLowerCase(); m = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(v); return m ? '#' + m[1] + m[1] + m[2] + m[2] + m[3] + m[3] : null; }
  function deep(h) { var n = parseInt(h.slice(1), 16), k = .55; return '#' + [n >> 16, (n >> 8) & 255, n & 255].map(function (c) { return ('0' + Math.round(c * k).toString(16)).slice(-2); }).join(''); }
  function sync() {
    var r = document.documentElement, cs = getComputedStyle(r), b = hex(cs.getPropertyValue('--blue'));
    if (b) { var d = deep(b); if (r.style.getPropertyValue('--brand-deep') !== d) r.style.setProperty('--brand-deep', d); }
    var t = r.dataset.theme, dark = t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches), m = dark ? 'dark' : 'light';
    if (r.dataset.mode !== m) r.dataset.mode = m;
    var still = MT.reduce && MT.reduce() || r.dataset.motion === 'off';
    if (r.classList.contains('a-rm') !== !!still) r.classList.toggle('a-rm', !!still);
    r.dataset.artenCtx = ctx();
    var sig = [b, m, still, cs.getPropertyValue('--surface')].join('|');
    if (inst && sig !== lastSig) { lastSig = sig; inst.theme(); }
  }
  function label(k) { return MT.sec(k); }

  function boot() {
    sync();
    inst = ArtenShell.mount({
      name: 'ARTEN', iconSrc: 'assets/arten/flower.jpg',
      askLabel: label('arten_ask'), closeLabel: label('arten_close'), placeholder: label('arten_ph'), sendLabel: label('arten_send'), thinkingLabel: label('arten_think'),
      modes: [{ id: 'ask', label: 'Ask' }, { id: 'do', label: 'Do' }], composerModes: ['ask', 'do'], defaultMode: 'ask',
      nudgeWord: MT.lang() === 'sw' ? 'ULIZA' : 'ASK',
      ready: function () { var a = inAdmin(); return a || MT.flag('arten'); },
      blocked: function () { return false; },
      hideBodyClasses: ['is-maint'],
      subline: function () { return ctx() === 'admin' ? 'Admin helper' : label('arten_sub'); },
      pill: function () { return ctx() === 'admin' ? '<span class="ar-role">Admin</span> Changes ask first and can be undone' : '<span class="ar-role">' + esc(MT.lang() === 'sw' ? 'Majibu tu' : 'Answers only') + '</span>'; },
      renderBody: function (mode) { return ctx() === 'admin' ? MT.artenAdmin.body(mode) : MT.arten.body(); },
      onSubmit: function (q) { return ctx() === 'admin' ? MT.artenAdmin.run(q) : MT.arten.ask(q); },
      onOpen: function (api) {
        var root = api.el(); if (!root) return; root.dataset.ctx = ctx();
        var ta = root.querySelector('#arQ'); if (ta) { ta.placeholder = ctx() === 'admin' ? 'Ask, or type / for a task' : label('arten_ph'); ta.setAttribute('aria-label', label('arten_ask')); }
        if (ctx() !== 'admin' && api.mode !== 'ask') api.setMode('ask');
        if (ctxNow && ctxNow !== ctx()) api.clearFeed(); ctxNow = ctx();
        var fab = document.getElementById('advisor'); if (fab) fab.setAttribute('aria-label', label('arten_ask'));
      },
      onBodyClick: function (e, api) {
        var t = e.target.closest && e.target.closest('[data-ask],[data-ar-fill],[data-ar-yes],[data-ar-no],[data-ar-go]'); if (!t) return;
        if (t.dataset.ask) { api.open({ q: t.dataset.ask }); return; }
        if (t.dataset.arFill !== undefined) {
          var v = t.dataset.arFill, a = /\s$/.test(v); if (!a) { api.open({ q: v }); return; }
          var ta = api.el().querySelector('#arQ'); ta.value = v; ta.focus(); return;
        }
        if (t.dataset.arYes) { Promise.resolve(MT.artenAdmin.yes()).then(function (h) { api.answer(h); }); return; }
        if (t.dataset.arNo) { api.answer(MT.artenAdmin.no()); return; }
        if (t.dataset.arGo) setTimeout(function () { api.close(); }, 60);
      }
    });
  }

  function start() {
    boot();
    new MutationObserver(sync).observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'data-theme', 'data-motion'] });
    matchMedia('(prefers-color-scheme: dark)').addEventListener && matchMedia('(prefers-color-scheme: dark)').addEventListener('change', sync);
    addEventListener('hashchange', function () { sync(); if (inst && inst.isOpen && ctx() !== ctxNow) inst.close(); });
    MT.on && MT.on('site:rendered', sync);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
