/* Miale ya Tumaini · modules/sig/foot.js
   Signature design system, P7: a help-lines strip at the top of the footer. The same lines the Help part and the phone menu use (MT.get('helplines')),
   shown only when Help is switched on, so a family always finds a number at the bottom of the page. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  MT.strings({ ft_danger: 'If a child is in danger, call' }, { ft_danger: 'Mtoto akiwa hatarini, piga simu' });
  function strip() {
    var old = document.getElementById('sigfoothelp'); if (old) old.remove();
    if (MT.design().system !== 'signature') return;
    var foot = document.querySelector('.foot .wrap'); if (!foot) return;
    var H = MT.get('help') || {}; if (!H.on) return;
    var L = (MT.get('helplines') || []).filter(function (l) { return l && l.v && l.n; }).slice(0, 3); if (!L.length) return;
    var d = document.createElement('div'); d.id = 'sigfoothelp'; d.className = 'sig-foot-help';
    d.innerHTML = '<b>' + MT.esc(MT.sec('ft_danger')) + '</b>' + L.map(function (l) {
      var first = String(l.v).split(/\s+(?:or|au)\s+/i)[0].replace(/[^\d+]/g, '');
      return '<a href="tel:' + MT.esc(first) + '" data-track="call" data-d="foot ' + MT.esc(l.v) + '"><span>' + MT.esc(l.n) + '</span> <strong>' + MT.esc(l.v) + '</strong></a>';
    }).join('');
    foot.insertBefore(d, foot.firstChild);
  }
  MT.on('site:rendered', strip);
})();
