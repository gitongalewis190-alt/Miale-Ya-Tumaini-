/* Miale ya Tumaini · modules/help.js
   "If a child is in danger" and "Help in person".
   HELP LINES: the numbers below are widely published Kenyan services (Childline Kenya 116, the national GBV helpline
   1195, and the emergency numbers 999 / 112). They were added by the developer, not supplied by the organisation, so each
   line carries a `verified` flag that starts false. The Launch checklist in the admin will not tick until the organisation
   has checked every line and ticked "I have checked these numbers". Edit them in Admin > Website > Help lines.
   The organisation's own phones are shown too, from Contact. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var $ = MT.$, esc = MT.esc;

  MT.defaults('help', {
    on: true, verified: false,
    t: 'If a child is in danger', d: 'You do not have to be sure. If a child is unsafe or being hurt, tell someone who can act, today.',
    volT: 'Want to help in person?', volD: 'Volunteers, partners and schools are welcome to get in touch. Send us a message on WhatsApp and say how you would like to help.', volBtn: 'Message us on WhatsApp',
    volMsg: 'Hello Miale ya Tumaini, I would like to help. '
  }, {
    on: true, verified: false,
    t: 'Mtoto akiwa hatarini', d: 'Hauhitaji kuwa na uhakika. Mtoto akiwa si salama au anaumizwa, mwambie mtu anayeweza kuchukua hatua, leo.',
    volT: 'Unataka kusaidia ana kwa ana?', volD: 'Wanaojitolea, washirika na shule wanakaribishwa kuwasiliana nasi. Tutumie ujumbe kwenye WhatsApp na useme jinsi ungependa kusaidia.', volBtn: 'Tutumie ujumbe WhatsApp',
    volMsg: 'Habari Miale ya Tumaini, ningependa kusaidia. '
  });
  MT.defaults('helplines', [
    { n: 'Childline Kenya', v: '116', d: 'Free call.' },
    { n: 'National GBV helpline', v: '1195', d: 'Free call.' },
    { n: 'Police and emergency', v: '999 or 112', d: 'If someone is in immediate danger.' }
  ], [
    { n: 'Childline Kenya', v: '116', d: 'Simu ya bure.' },
    { n: 'Nambari ya kitaifa ya ukatili wa kijinsia (GBV)', v: '1195', d: 'Simu ya bure.' },
    { n: 'Polisi na dharura', v: '999 au 112', d: 'Mtu akiwa hatarini mara moja.' }
  ]);
  MT.keyLabel('help', 'Help section'); MT.keyLabel('helplines', 'Help lines');
  MT.strings({ help_own: 'Talk to our team', help_call: 'Call', nav_help: 'Get help' }, { help_own: 'Ongea na timu yetu', help_call: 'Piga', nav_help: 'Pata msaada' });

  function digits(v) { return String(v || '').replace(/[^\d]/g, ''); }
  MT.helpHtml = function (H, C, telOf, linesIn) {
    var lines = (linesIn || MT.get('helplines') || []).filter(function (l) { return l && l.v; });
    return '<div class="helpbox"><div><h2 class="title" style="margin-bottom:.3em">' + esc(H.t) + '</h2><p class="intro" style="margin:0">' + esc(H.d) + '</p></div><div class="helplist">' +
      lines.map(function (l) {
        var d = digits(l.v), first = String(l.v).split(/\s+(?:or|au)\s+/i)[0];
        return '<a class="helpline" href="tel:' + esc(digits(first)) + '" data-track="call" data-d="help ' + esc(l.v) + '"><span class="hl-n">' + esc(l.n) + (l.d ? '<small>' + esc(l.d) + '</small>' : '') + '</span><b>' + esc(l.v) + '</b></a>';
      }).join('') +
      '<p class="hl-own">' + esc(MT.sec('help_own')) + '</p>' + (C.phones || []).map(function (p) { return '<a class="helpline own" href="' + telOf(p) + '" data-track="call" data-d="' + esc(p) + '"><span class="hl-n">' + esc(p) + '</span><b>' + esc(MT.sec('help_call')) + '</b></a>'; }).join('') + '</div></div>';
  };

  MT.slot('after:how', function (c) {
    var H = MT.get('help');
    return H.on ? '<section class="wrap sec" id="help" style="padding-top:0">' + MT.helpHtml(H, c.C, c.telOf) + '</section>' : '';
  }, 10, 'help');

  MT.slot('after:how', function (c) {
    var H = MT.get('help'), out = '';
    if (H.volT && c.C.wa) {
      var href = 'https://wa.me/' + String(c.C.wa).replace(/\D/g, '') + '?text=' + encodeURIComponent(H.volMsg || '');
      out += '<section class="wrap sec" id="volunteer" style="padding-top:0"><div class="card volbox reveal"><div><h3>' + esc(H.volT) + '</h3><p class="muted" style="margin:0">' + esc(H.volD) + '</p></div><a class="btn btn-b" href="' + href + '" target="_blank" rel="noopener" data-track="social" data-d="whatsapp volunteer">' + esc(H.volBtn) + '</a></div></section>';
    }
    return out;
  }, 11, 'volunteer');
})();
