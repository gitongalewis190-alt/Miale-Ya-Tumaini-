/* Miale ya Tumaini · modules/sig/act.js
   Signature design system, P6: the phone give bar. The giving card itself is Classic's (it takes no money; it shows the organisation's own details). */
(function () {
  'use strict';
  var MT = window.MT; if (!MT || !MT.sig) return;
  var $ = MT.$, bar = null;
  function build() {
    if (bar) bar.remove(); bar = null;
    if (MT.design().system !== 'signature' || !$('#give')) return;
    bar = document.createElement('div'); bar.className = 'sig-givebar';
    bar.innerHTML = '<a class="btn btn-p" href="#give" data-track="donate" data-d="bar">' + MT.esc(MT.get('hero').cta1 || 'Give today') + '</a>';
    document.body.appendChild(bar);
  }
  function tick() {
    if (!bar) return;
    var g = $('#give'), top = innerHeight * .9, on = scrollY > top;
    if (g) { var r = g.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) on = false; }
    var dlg = document.querySelector('dialog[open]'); if (dlg) on = false;
    bar.classList.toggle('on', on);
  }
  MT.on('site:rendered', function () { build(); tick(); });
  MT.sig.scroll(tick);
})();
