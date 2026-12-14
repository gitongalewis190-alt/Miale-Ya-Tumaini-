/* Miale ya Tumaini · modules/faq.js
   Questions and answers. Edited in Admin > Website > Questions (FAQ). The same list becomes the FAQPage markup that
   search engines read, so it never drifts from what visitors see.
   DRAFT COPY: the first, third and fourth answers were supplied by the organisation; the first answer was reworded so it
   does not promise a text message the site cannot send. The organisation should confirm it (see CONTENT-TODO.md). */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var $ = MT.$, esc = MT.esc;

  MT.defaults('faq', [
    { q: 'How will I know my gift arrived?', a: 'After you send it, tell us on the giving card and add your number if you like. Our team matches your gift and confirms it with you.' },
    { q: 'Is my information safe?', a: 'Personal data is handled under the Kenya Data Protection Act, 2019. The Privacy link at the bottom of every page lists exactly what this site stores.' },
    { q: 'Can I give another way?', a: 'Yes. Call 0790 943 693 and we will help you give.' },
    { q: 'How do you protect children in photos and stories?', a: 'We share a photograph or story only with the written consent of the person and their guardian. Where a child must be protected, we never show a front-facing face.' }
  ], [
    { q: 'Nitajuaje mchango wangu umefika?', a: 'Baada ya kutuma, tuambie kwenye kadi ya kuchangia na uongeze nambari yako ukipenda. Timu yetu italinganisha mchango wako na kuuthibitisha nawe.' },
    { q: 'Taarifa zangu ziko salama?', a: 'Taarifa binafsi zinashughulikiwa chini ya Sheria ya Ulinzi wa Data ya Kenya, 2019. Kiungo cha Faragha chini ya kila ukurasa kinaorodhesha kile hasa tovuti hii inahifadhi.' },
    { q: 'Naweza kuchangia kwa njia nyingine?', a: 'Ndiyo. Piga 0790 943 693 nasi tutakusaidia kuchangia.' },
    { q: 'Mnawalindaje watoto kwenye picha na hadithi?', a: 'Tunashiriki picha au hadithi tu kwa idhini ya maandishi ya mhusika na mlezi wake. Pale mtoto anapohitaji kulindwa, hatuonyeshi uso wake.' }
  ]);
  MT.keyLabel('faq', 'Questions (FAQ)');
  MT.strings({ faq_t: 'Questions we are asked', faq_i: 'Short answers. If yours is not here, call us.', nav_faq: 'Questions' },
    { faq_t: 'Maswali tunayoulizwa', faq_i: 'Majibu mafupi. Kama lako halipo, tupigie simu.', nav_faq: 'Maswali' });

  MT.faqHtml = function (list) {
    return list.filter(function (x) { return x && x.q; }).map(function (x) { return '<details><summary>' + esc(x.q) + '</summary><p>' + esc(x.a) + '</p></details>'; }).join('');
  };
  MT.slot('after:give', function () {
    var f = MT.get('faq').filter(function (x) { return x && x.q && x.a; });
    if (!f.length) return '';
    return '<section class="wrap sec" id="faq" style="padding-top:0"><h2 class="title reveal">' + esc(MT.sec('faq_t')) + '</h2><p class="intro reveal">' + esc(MT.sec('faq_i')) + '</p><div class="faq reveal">' + MT.faqHtml(f) + '</div></section>';
  }, 10, 'faq');

  MT.on('site:rendered', function () {
    var f = MT.get('faq').filter(function (x) { return x && x.q && x.a; }), el = $('#ld-faq');
    if (!el) { el = document.createElement('script'); el.type = 'application/ld+json'; el.id = 'ld-faq'; document.head.appendChild(el); }
    el.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: f.map(function (x) { return { '@type': 'Question', name: x.q, acceptedAnswer: { '@type': 'Answer', text: x.a } }; }) });
  });
})();
