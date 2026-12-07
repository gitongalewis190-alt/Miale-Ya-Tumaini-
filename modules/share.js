/* Miale ya Tumaini · modules/share.js
   Share dialog (WhatsApp, Facebook, X, copy link, system share, and a QR code that is drawn on the device with the
   bundled vendor/qrcode.js, so no outside service is called) and the sticky "Give" bar on phones. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var $ = MT.$, $$ = MT.$$, esc = MT.esc;

  MT.strings({ sh_t: 'Share Miale ya Tumaini', sh_qr: 'Download QR', sh_copy: 'Copy link', sh_more: 'More', sh_close: 'Close', sh_link: 'Link copied', sh_none: 'Sharing is not available here', sh_wa: 'WhatsApp', sh_btn: 'Share this page', sh_txt: 'Miale ya Tumaini · Creating Change Together', sgb_btn: 'Give today' },
    { sh_t: 'Shiriki Miale ya Tumaini', sh_qr: 'Pakua QR', sh_copy: 'Nakili kiungo', sh_more: 'Zaidi', sh_close: 'Funga', sh_link: 'Kiungo kimenakiliwa', sh_none: 'Kushiriki hakupatikani hapa', sh_wa: 'WhatsApp', sh_btn: 'Shiriki ukurasa huu', sh_txt: 'Miale ya Tumaini · Tunabadilisha Pamoja', sgb_btn: 'Changia leo' });

  function siteUrl() { return location.href.split('#')[0].split('?')[0]; }

  function drawQR(cv, msg) {
    var x = cv.getContext('2d'), W = cv.width, st = getComputedStyle(document.documentElement);
    var blue = (st.getPropertyValue('--blue') || '#0B4FC4').trim(), accent = (st.getPropertyValue('--accent') || '#F98A0B').trim(), muted = '#5B6375';
    x.fillStyle = '#fff'; x.fillRect(0, 0, W, cv.height); x.textAlign = 'center';
    x.fillStyle = blue; x.font = '800 36px "Bricolage Grotesque", system-ui, sans-serif'; x.fillText(MT.get('brand').name, W / 2, 80);
    msg.textContent = '';
    if (!window.qrcode) { msg.textContent = 'The QR code could not be made.'; return; }
    var q = window.qrcode(0, 'H'); q.addData(siteUrl()); q.make();
    var n = q.getModuleCount(), sz = 480, m = sz / n, ox = (W - sz) / 2, oy = 130, cy = oy + sz / 2;
    x.fillStyle = '#1C2433';
    for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect(ox + k * m, oy + r * m, Math.ceil(m), Math.ceil(m));
    /* the centre carries the organisation's chosen logo (Admin > Look > Logo); if it cannot be loaded the first letter is used.
       The logo covers about 13% of the code's area, which level H error correction recovers from. */
    function badge(img) {
      x.fillStyle = '#fff'; x.beginPath(); x.arc(W / 2, cy, 62, 0, 7); x.fill();
      if (img) { x.save(); x.beginPath(); x.arc(W / 2, cy, 52, 0, 7); x.clip(); var ar = img.naturalWidth / img.naturalHeight || 1, w2 = ar >= 1 ? 104 * ar : 104, h2 = ar >= 1 ? 104 : 104 / ar; x.drawImage(img, W / 2 - w2 / 2, cy - h2 / 2, w2, h2); x.restore(); x.strokeStyle = accent; x.lineWidth = 4; x.beginPath(); x.arc(W / 2, cy, 52, 0, 7); x.stroke(); return; }
      x.fillStyle = blue; x.beginPath(); x.arc(W / 2, cy, 47, 0, 7); x.fill(); x.strokeStyle = accent; x.lineWidth = 4; x.stroke();
      x.fillStyle = '#fff'; x.font = '800 46px "Bricolage Grotesque", sans-serif'; x.textAlign = 'center'; x.fillText(MT.get('brand').name.charAt(0), W / 2, cy + 16);
    }
    badge(null);
    var li = new Image(); li.crossOrigin = 'anonymous';
    li.onload = function () { badge(li); }; li.src = MT.imgUrl((MT.S().slots || {}).logo, 'icons/logo.png');
    x.fillStyle = muted; x.font = '600 22px Figtree, sans-serif'; x.fillText(MT.get('brand').tag || '', W / 2, 690); x.fillText(siteUrl().replace(/^https?:\/\//, '').slice(0, 44), W / 2, 725);
  }

  function open() {
    var d = $('#shdlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'shdlg'; d.setAttribute('aria-labelledby', 'sht'); document.body.appendChild(d); d.addEventListener('click', function (e) { if (e.target === d) d.close(); }); }
    var u = encodeURIComponent(siteUrl()), t = encodeURIComponent(MT.sec('sh_txt'));
    d.innerHTML = '<div class="dlg"><button class="ibtn x" type="button" id="shx" aria-label="' + esc(MT.sec('sh_close')) + '">' + MT.I.close + '</button><h2 id="sht" style="font-size:1.6rem">' + esc(MT.sec('sh_t')) + '</h2>' +
      '<canvas id="shqr" width="600" height="760" style="width:100%;max-width:300px;border-radius:16px;border:1px solid var(--line);align-self:center;justify-self:center"></canvas><p class="err" id="shm" hidden></p>' +
      '<div class="row"><button class="btn btn-p btn-sm" type="button" id="shd">' + esc(MT.sec('sh_qr')) + '</button><button class="btn btn-ghost btn-sm" type="button" id="shc">' + esc(MT.sec('sh_copy')) + '</button></div>' +
      '<div class="row"><a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://wa.me/?text=' + t + '%20' + u + '">' + esc(MT.sec('sh_wa')) + '</a>' +
      '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://www.facebook.com/sharer/sharer.php?u=' + u + '">Facebook</a>' +
      '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://twitter.com/intent/tweet?url=' + u + '&text=' + t + '">X</a>' +
      (navigator.share ? '<button class="btn btn-ghost btn-sm" type="button" id="shn">' + esc(MT.sec('sh_more')) + '</button>' : '') + '</div></div>';
    var m = $('#shm', d); m.hidden = true;
    drawQR($('#shqr', d), m); m.hidden = !m.textContent;
    $('#shx', d).onclick = function () { d.close(); };
    $('#shd', d).onclick = function () { var a = document.createElement('a'); a.download = 'miale-ya-tumaini-qr.png'; a.href = $('#shqr', d).toDataURL('image/png'); a.click(); };
    $('#shc', d).onclick = function () { MT.copy(siteUrl(), MT.sec('sh_link')); };
    var n = $('#shn', d); if (n) n.onclick = function () { navigator.share({ title: MT.get('brand').name, text: MT.sec('sh_txt'), url: siteUrl() }).catch(function () {}); };
    d.showModal();
  }
  MT.openShare = open;
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-share]'); if (b) open(); });

  /* sticky give bar on phones: appears after the hero, hides while the giving card is on screen */
  function bar() {
    var b = $('#sgb');
    if (!b) { b = document.createElement('div'); b.id = 'sgb'; b.className = 'sgb'; document.body.appendChild(b); }
    b.innerHTML = '<span id="sgb-amt">' + esc(MT.sec('g_amt')) + ' ' + (MT.ksh ? MT.ksh(MT.giveAmount()) : '') + '</span><a class="btn btn-p btn-sm" href="#give" data-track="donate" data-d="sticky">' + esc(MT.sec('sgb_btn')) + '</a>';
  }
  var tick = false;
  function onScroll() {
    var b = $('#sgb'); if (!b) return;
    var g = $('#give'), y = scrollY, max = document.documentElement.scrollHeight - innerHeight, inGive = false;
    if (g) { var r = g.getBoundingClientRect(); inGive = r.top < innerHeight * .6 && r.bottom > innerHeight * .2; }
    b.classList.toggle('show', y > 600 && y < max - 500 && !inGive);
  }
  addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(function () { tick = false; onScroll(); }); } }, { passive: true });

  MT.on('site:rendered', function () {
    bar(); onScroll();
    var base = $('.fbase'); if (base && !$('#shlink')) { var s = document.createElement('button'); s.type = 'button'; s.id = 'shlink'; s.className = 'linkbtn'; s.setAttribute('data-share', ''); base.insertBefore(s, base.children[1] || null); }
    var sl = $('#shlink'); if (sl) sl.textContent = MT.sec('sh_btn');
  });
})();
