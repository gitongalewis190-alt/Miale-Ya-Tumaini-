/* Miale ya Tumaini · modules/polish.js
   Small things that make the site feel finished. Each block is independent; delete one and the rest still work.
   - MT.copy: copy to clipboard with a quiet confirmation
   - scroll-spy: the nav link for the section on screen is highlighted
   - "Next" links at the end of the main sections
   - Visit: copy address and open in a map (a plain link; nothing is loaded from the map service)
   - hero photo dots, pause on hover
   - gallery lightbox: arrow keys, Esc, counter and caption
   - install-the-app link (only where the browser offers it)
   - structured data (NGO) and the page title/description in the visitor's language
   - empty "Stories" note: says why nothing is shown (consent) instead of leaving a gap */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var $ = MT.$, $$ = MT.$$, esc = MT.esc;

  MT.strings({ next: 'Next', copy_addr: 'Copy address', open_map: 'Open map', addr_ok: 'Address copied', cp_no: 'Copy is not available here', inst: 'Install the app',
      st_empty_t: 'Stories', st_empty_d: 'Consented stories from families will appear here. Nothing is shown until the person and their guardian have agreed in writing.', lb_of: 'of', lb_prev: 'Previous photo', lb_next: 'Next photo' },
    { next: 'Ifuatayo', copy_addr: 'Nakili anwani', open_map: 'Fungua ramani', addr_ok: 'Anwani imenakiliwa', cp_no: 'Kunakili hakupatikani hapa', inst: 'Sakinisha programu',
      st_empty_t: 'Hadithi', st_empty_d: 'Hadithi za familia zenye idhini zitaonekana hapa. Hakuna kinachoonyeshwa hadi mhusika na mlezi wake wakubali kwa maandishi.', lb_of: 'ya', lb_prev: 'Picha iliyotangulia', lb_next: 'Picha inayofuata' });

  MT.copy = function (text, msg) {
    var ok = function () { MT.toast(msg || MT.sec('addr_ok'), 'ok'); };
    var fail = function () { MT.toast(MT.sec('cp_no'), 'err'); };
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(ok, fail);
    else { try { var t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); var r = document.execCommand('copy'); t.remove(); r ? ok() : fail(); } catch (e) { fail(); } }
  };

  /* stories explanation when there are none */
  MT.slot('after:give', function (c) {
    if (c.stories.length) return '';
    return '<section class="wrap sec" id="stories" style="padding-top:0"><div class="card empty reveal"><h3>' + esc(MT.sec('st_empty_t')) + '</h3><p class="muted" style="margin:0">' + esc(MT.sec('st_empty_d')) + '</p></div></section>';
  }, 30, 'storiesEmpty');

  /* scroll-spy */
  var spy = false;
  function spyNow() {
    var cur = '';
    $$('main section[id]:not([hidden])').forEach(function (s) { if (s.getBoundingClientRect().top < innerHeight * .4) cur = s.id; });
    $$('#nav a').forEach(function (a) { var on = a.getAttribute('href') === '#' + cur; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
  }
  addEventListener('scroll', function () { if (!spy) { spy = true; requestAnimationFrame(function () { spy = false; spyNow(); }); } }, { passive: true });

  /* next links */
  var NEXT = [['mission', 'programmes', 'nav_work'], ['programmes', 'impact', 'nav_impact'], ['impact', 'give', 'nav_give'], ['how', 'visit', 'nav_visit']];
  function nextLinks() {
    NEXT.forEach(function (n) {
      var s = document.getElementById(n[0]); if (!s || !document.getElementById(n[1]) || $('.nx', s)) return;
      var host = $('.wrap', s) || s;
      host.insertAdjacentHTML('beforeend', '<a class="nx" href="#' + n[1] + '">' + esc(MT.sec('next')) + ' · ' + esc(MT.sec(n[2])) + ' ↓</a>');
    });
  }

  /* visit: copy and map buttons for every address */
  function places() {
    $$('#visit .clink').forEach(function (el) {
      if (el.tagName !== 'DIV' || $('.pl-a', el.parentNode) === null && !el.closest('.card')) return;
      if (el.nextElementSibling && el.nextElementSibling.classList.contains('pl-a')) return;
      var txt = (el.textContent || '').trim(); if (!txt) return;
      var a = document.createElement('div'); a.className = 'pl-a';
      a.innerHTML = '<button type="button" class="linkbtn" data-copyaddr="' + esc(txt) + '">' + esc(MT.sec('copy_addr')) + '</button><a class="linkbtn" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(/[A-Z0-9]{4,}\+[A-Z0-9]{2,}/i.test(txt) ? txt.replace(/^[^:]*:\s*/, '') : txt + ', Kenya') + '">' + esc(MT.sec('open_map')) + '</a>';
      el.insertAdjacentElement('afterend', a);
    });
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-copyaddr]'); if (b) MT.copy(b.dataset.copyaddr, MT.sec('addr_ok')); });

  /* hero dots + pause on hover */
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.hdots [data-hs]'); if (b) MT.heroGo(+b.dataset.hs); });
  document.addEventListener('pointerover', function (e) { if (e.target.closest && e.target.closest('.frame')) MT.setHeroHold(true); });
  document.addEventListener('pointerout', function (e) { if (e.target.closest && e.target.closest('.frame') && !(e.relatedTarget && e.relatedTarget.closest && e.relatedTarget.closest('.frame'))) MT.setHeroHold(false); });

  /* lightbox with keys */
  var lbI = 0, lbL = [];
  function lbShow(i) {
    var lb = $('#lb'); if (!lbL.length) return;
    lbI = (i + lbL.length) % lbL.length;
    $('#lbimg').src = lbL[lbI].dataset.src; $('#lbimg').alt = lbL[lbI].dataset.cat || '';
    var c = $('#lbcap'); if (c) c.textContent = (lbL[lbI].dataset.cat || '') + ' · ' + (lbI + 1) + ' ' + MT.sec('lb_of') + ' ' + lbL.length;
    if (!lb.open) lb.showModal();
  }
  function lightbox() {
    lbL = $$('.gal figure');
    var lb = $('#lb'); if (!lb) return;
    if (!$('#lbcap')) {
      lb.insertAdjacentHTML('beforeend', '<p id="lbcap" class="lbcap" aria-live="polite"></p><button type="button" class="lbnav prev" id="lbprev">‹</button><button type="button" class="lbnav next" id="lbnext">›</button>');
      $('#lbprev').onclick = function (e) { e.stopPropagation(); lbShow(lbI - 1); };
      $('#lbnext').onclick = function (e) { e.stopPropagation(); lbShow(lbI + 1); };
      lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') { e.preventDefault(); lbShow(lbI - 1); } if (e.key === 'ArrowRight') { e.preventDefault(); lbShow(lbI + 1); } });
      lb.addEventListener('click', function (e) { if (!e.target.closest('.lbnav')) lb.close(); });
    }
    $('#lbprev').setAttribute('aria-label', MT.sec('lb_prev')); $('#lbnext').setAttribute('aria-label', MT.sec('lb_next'));
    $('#lbprev').hidden = $('#lbnext').hidden = lbL.length < 2;
    lbL.forEach(function (f, i) { f.tabIndex = 0; f.onclick = function () { lbShow(i); }; f.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); lbShow(i); } }; });
  }

  /* install the app (only where the browser offers it) */
  var deferred = null;
  addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; installLink(); });
  addEventListener('appinstalled', function () { deferred = null; var b = $('#instlink'); if (b) b.remove(); });
  function installLink() {
    var base = $('.fbase'); if (!base || !deferred || $('#instlink')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'instlink'; b.className = 'linkbtn'; b.textContent = MT.sec('inst');
    b.onclick = function () { deferred.prompt(); deferred.userChoice.then(function () { deferred = null; b.remove(); }); };
    base.insertBefore(b, base.children[1] || null);
  }

  /* structured data and page text */
  function meta() {
    var B = MT.get('brand'), C = MT.get('contact'), H = MT.get('hero');
    var ld = $('#ld-ngo'); if (!ld) { ld = document.createElement('script'); ld.type = 'application/ld+json'; ld.id = 'ld-ngo'; document.head.appendChild(ld); }
    var same = [C.fb, C.ig].filter(function (u) { return /^https?:\/\//.test(u || ''); });
    ld.textContent = JSON.stringify({ '@context': 'https://schema.org', '@type': 'NGO', name: B.name, slogan: B.tag, foundingDate: '2014', telephone: '+254' + String((C.phones || [])[0] || '').replace(/\D/g, '').replace(/^0/, ''), email: C.email,
      address: { '@type': 'PostalAddress', addressLocality: 'Kware, Ongata Rongai', addressCountry: 'KE' }, sameAs: same });
    document.title = B.name + (B.tag ? ' · ' + B.tag : '');
    var d = $('meta[name=description]'); if (d && H.lead) d.setAttribute('content', H.h1 + ' ' + H.lead);
  }

  MT.on('site:rendered', function () { nextLinks(); places(); lightbox(); installLink(); meta(); spyNow(); });
})();
