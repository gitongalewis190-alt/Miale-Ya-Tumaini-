/* Miale ya Tumaini · modules/landing.js
   Landing page and footer additions. A visitor should know what to do next within seconds:
   - "What would you like to do?" four clear paths under the first view (give, get help, help in person, see our work)
   - a quiet trust line made only of facts the organisation supplied (the "how we work" principles)
   - a footer safety column: help for a child in danger, Privacy, and the Leave quickly note, so safety is visible at the bottom of every page
   Icons are small flat local SVG files in icons/svg/. Nothing is loaded from another site. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var esc = MT.esc;

  MT.strings({
    land_t: 'What would you like to do?', land_give: 'Give a gift', land_give_d: 'Pay for hot meals, counselling and holiday activities.',
    land_help: 'Get help', land_help_d: 'If a child or a family needs support, here is who to call.', land_me: 'Help in person', land_me_d: 'Volunteers, partners and schools are welcome.',
    land_see: 'See our work', land_see_d: 'What we do for children and families in Kware.',
    foot_safe: 'Safety', foot_danger: 'If a child is in danger', foot_priv: 'Privacy', foot_leave: 'The Leave quickly button is on every page.'
  }, {
    land_t: 'Ungependa kufanya nini?', land_give: 'Changia', land_give_d: 'Lipia milo ya moto, ushauri na shughuli za likizo.',
    land_help: 'Pata msaada', land_help_d: 'Mtoto au familia ikihitaji msaada, hii hapa nambari ya kupiga.', land_me: 'Saidia ana kwa ana', land_me_d: 'Wanaojitolea, washirika na shule wanakaribishwa.',
    land_see: 'Tazama kazi yetu', land_see_d: 'Tunachofanyia watoto na familia Kware.',
    foot_safe: 'Usalama', foot_danger: 'Mtoto akiwa hatarini', foot_priv: 'Faragha', foot_leave: 'Kitufe cha Toka haraka kiko kwenye kila ukurasa.'
  });

  MT.slot('after:hero', function () {
    var tiles = [['give', '#give', 'land_give', 'land_give_d', 'donate'], ['help', '#help', 'land_help', 'land_help_d', ''], ['hands', '#volunteer', 'land_me', 'land_me_d', ''], ['learn', '#programmes', 'land_see', 'land_see_d', '']];
    if (!MT.get('help').on) tiles.splice(1, 1);
    return '<section class="wrap sec land" aria-labelledby="landt" style="padding-top:0"><h2 class="land-t" id="landt">' + esc(MT.sec('land_t')) + '</h2><div class="land-grid">' +
      tiles.map(function (t) { return '<a class="land-tile" href="' + t[1] + '"' + (t[4] ? ' data-track="donate" data-d="landing"' : '') + '><img src="icons/svg/' + t[0] + '.svg" alt="" width="48" height="48" decoding="async"><b>' + esc(MT.sec(t[2])) + '</b><span>' + esc(MT.sec(t[3])) + '</span></a>'; }).join('') + '</div></section>';
  }, 1, 'landing');

  function foot() {
    var g = document.querySelector('.foot .fgrid'); if (!g) return;
    var old = document.getElementById('fsafe'); if (old) old.remove();
    var d = document.createElement('div'); d.id = 'fsafe';
    d.innerHTML = '<h4>' + esc(MT.sec('foot_safe')) + '</h4><div><a href="#help">' + esc(MT.sec('foot_danger')) + '</a><button type="button" class="linkbtn" id="fpriv">' + esc(MT.sec('foot_priv')) + '</button><p class="muted" style="margin:6px 0 0;font-size:.85rem">' + esc(MT.sec('foot_leave')) + '</p></div>';
    g.appendChild(d);
    d.querySelector('#fpriv').onclick = function () { if (MT.openPrivacy) MT.openPrivacy(); };
  }
  MT.on('site:rendered', foot);
})();
