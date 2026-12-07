/* Miale ya Tumaini · modules/features.js
   Owner switches that act on the public site (set in Admin > Settings > Safety & features; stored in S.flags):
   - feature toggles: comments, giving, shorts, films, arten (public assistant) … unset means on
   - maintenance mode: a friendly "back soon" page. The help lines, phone numbers and Leave quickly stay visible (AGENTS.md rule 13).
   - panic switch: hides every photo, film and clip that shows people (enforced in app.js imgAllowed and media2.js)
   - scheduled and draft items: MT.live(item), used by testimonials, videos and the notice.
   The admin screens are never covered by maintenance mode, so the owner can always switch it off. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var esc = MT.esc;

  MT.defaults('maint', { title: 'We will be back soon', text: 'We are making the site better. Thank you for your patience.', help: 'If a child is in danger, do not wait for the site. Call one of these numbers now.' },
    { title: 'Tutarudi hivi karibuni', text: 'Tunaboresha tovuti. Asante kwa subira yako.', help: 'Mtoto akiwa hatarini, usisubiri tovuti. Piga mojawapo ya nambari hizi sasa.' });
  MT.keyLabel('maint', 'Maintenance page');

  var FLAGS = ['comments', 'giving', 'shorts', 'films', 'arten'];
  function apply() {
    var h = document.documentElement, s = MT.S();
    FLAGS.forEach(function (k) { h.dataset['f' + k.charAt(0).toUpperCase() + k.slice(1)] = MT.flag(k) ? 'on' : 'off'; });
    h.dataset.panic = s.flags && s.flags.panic ? 'on' : 'off';
    var onAdmin = /^#\/admin/.test(location.hash) || window.MT_PREVIEW_MODE || /[?&]preview=1/.test(location.search);
    var m = document.getElementById('maint'), on = !!(s.flags && s.flags.maint) && !onAdmin;
    if (!on) { if (m) m.remove(); document.body.classList.remove('is-maint'); return; }
    var T = MT.get('maint'), lines = (MT.get('helplines') || []).filter(function (x) { return x.n && x.v; }), C = MT.get('contact');
    if (!m) { m = document.createElement('div'); m.id = 'maint'; m.setAttribute('role', 'region'); m.setAttribute('aria-label', T.title); document.body.appendChild(m); }
    m.innerHTML = '<div class="maint-box"><img src="' + esc(MT.imgUrl(s.slots.logo, 'icons/logo.png')) + '" alt="" width="72" height="72"><h1>' + esc(T.title) + '</h1><p>' + esc(T.text) + '</p>' +
      (lines.length ? '<div class="maint-help"><b>' + esc(T.help) + '</b>' + lines.map(function (l) { return '<a href="tel:' + esc(String(l.v).replace(/[^\d+]/g, '')) + '"><span>' + esc(l.n) + '</span><b>' + esc(l.v) + '</b></a>'; }).join('') + '</div>' : '') +
      '<div class="maint-help">' + (C.phones || []).map(function (p) { return '<a href="tel:+254' + esc(p.replace(/\D/g, '').replace(/^0/, '')) + '"><span>' + esc(MT.get('brand').name) + '</span><b>' + esc(p) + '</b></a>'; }).join('') + '</div></div>';
    document.body.classList.add('is-maint');
  }
  MT.on('site:rendered', function () { apply(); lastKey = scheduleKey(); });
  window.addEventListener('hashchange', apply);
  MT.applyFlags = apply;
  /* scheduled items: re-check every minute while a visitor keeps the page open, and redraw only when something has just gone live */
  var lastKey = null;
  setInterval(function () {
    if (document.hidden || /^#\/admin/.test(location.hash)) return;
    var k = scheduleKey(); if (lastKey !== null && k !== lastKey && MT.renderSite) MT.renderSite(); lastKey = k;
  }, 60000);
  function scheduleKey() {
    var out = [];
    ['testimonials', 'videos'].forEach(function (k) { (MT.get(k) || []).forEach(function (it, i) { out.push(k + i + (MT.live(it) ? 1 : 0)); }); });
    var n = MT.get('notice'); out.push('n' + (MT.live(n) ? 1 : 0));
    return out.join(',');
  }
})();

/* One place to change a switch. Used by the Controls page and by ARTEN. Returns the previous value so the change can be undone. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  MT.setFlag = function (k, v, label) {
    var s = MT.S(); s.flags = s.flags || {}; var was = s.flags[k];
    if (v === undefined || v === null) delete s.flags[k]; else s.flags[k] = v;
    MT.saveS(); if (MT.logAct) MT.logAct((label || k) + ': ' + (v === false || v === undefined || v === null ? 'off' : 'on'));
    if (MT.applyFlags) MT.applyFlags();
    if (MT.renderSite && !/^#\/admin/.test(location.hash)) MT.renderSite();
    MT.emit && MT.emit('flags', k);
    return was;
  };
  MT.flagOn = function (k) { return !!(MT.S().flags && MT.S().flags[k] === true); };   /* opt-in switches that default to off */
})();
