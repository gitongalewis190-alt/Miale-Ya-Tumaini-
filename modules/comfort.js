/* Miale ya Tumaini · modules/comfort.js
   Visitor comfort and safety. Everything here is a choice the visitor makes on their own device:
   - Comfort panel: motion level, text size, high contrast. Stored on the device only (mt-vmotion, mt-vsize, mt-vcontrast).
   - First-visit motion question. Never shown to people whose device already asks for reduced motion.
   - Quick exit: one tap (or Esc three times) leaves the site for a neutral page. Important for children and families
     who may be watched. The address is editable in Admin > Content > Safety.
   - Privacy dialog: says exactly what the site stores. Editable in Admin > Content > Safety.
   - Offline banner. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var $ = MT.$, $$ = MT.$$, esc = MT.esc, LS = MT.LS;

  MT.strings({
    a11y_t: 'Comfort', a11y_motion: 'Motion', a11y_size: 'Text size', a11y_contrast: 'High contrast', a11y_reset: 'Reset my choices',
    a11y_still: 'Still', a11y_subtle: 'Subtle', a11y_rich: 'Rich', a11y_max: 'Max', a11y_note: 'These choices stay on this device.',
    mo_t: 'Sensitive to motion?', mo_d: 'You can make this site calm and still. Change it any time under Comfort.', mo_yes: 'Make it still', mo_no: 'Keep as is',
    exit_btn: 'Leave quickly', exit_hint: 'Press Esc three times to leave at once.',
    priv_link: 'Privacy', priv_t: 'Your privacy', priv_close: 'Close', off_msg: 'You are offline. Pages you have already opened still work.'
  }, {
    a11y_t: 'Faraja', a11y_motion: 'Mwendo', a11y_size: 'Ukubwa wa maandishi', a11y_contrast: 'Utofautishaji wa juu', a11y_reset: 'Rudisha chaguo zangu',
    a11y_still: 'Tulivu', a11y_subtle: 'Kidogo', a11y_rich: 'Wastani', a11y_max: 'Juu', a11y_note: 'Chaguo hizi hubaki kwenye kifaa hiki.',
    mo_t: 'Unaathiriwa na mwendo?', mo_d: 'Unaweza kufanya tovuti hii iwe tulivu. Badilisha wakati wowote chini ya Faraja.', mo_yes: 'Ifanye tulivu', mo_no: 'Iache hivyo',
    exit_btn: 'Ondoka haraka', exit_hint: 'Bonyeza Esc mara tatu kuondoka mara moja.',
    priv_link: 'Faragha', priv_t: 'Faragha yako', priv_close: 'Funga', off_msg: 'Huna mtandao. Kurasa ulizofungua tayari bado zinafanya kazi.'
  });

  /* what the site really stores. The organisation must approve this text before launch (Launch checklist). */
  MT.defaults('safety', {
    exitOn: true, exitUrl: 'https://www.google.com',
    privacy: [
      'This site does not use advertising, third-party trackers, or fonts and scripts from other websites.',
      'On your device we keep your language, light or dark choice, and your comfort choices (motion, text size, contrast). We also keep a random device code that is not linked to your name.',
      'When our database is connected we count visits (device type, language and time) and taps on donate, call and social links, so we can see what helps. These counts carry no name.',
      'A comment you send (your first name, message and signature) stays private until our team approves it. The signature is never shown on the site.',
      'If you tell us you have sent a gift and add your phone number, we use it only to confirm your gift.',
      'Personal data is handled under the Kenya Data Protection Act, 2019. To ask us to delete something, call or email us.'
    ]
  }, {
    exitOn: true, exitUrl: 'https://www.google.com',
    privacy: [
      'Tovuti hii haitumii matangazo, vifuatiliaji vya watu wengine, wala fonti au hati kutoka tovuti nyingine.',
      'Kwenye kifaa chako tunahifadhi lugha yako, chaguo la mwanga au giza, na chaguo zako za faraja (mwendo, ukubwa wa maandishi, utofautishaji). Pia tunahifadhi msimbo nasibu wa kifaa usioungana na jina lako.',
      'Hifadhidata yetu ikiunganishwa tunahesabu ziara (aina ya kifaa, lugha na wakati) na mibofyo kwenye changia, piga simu na viungo vya mitandao ya kijamii, ili tuone kinachosaidia. Hesabu hizi hazina jina.',
      'Maoni unayotuma (jina la kwanza, ujumbe na sahihi) yanabaki ya faragha hadi timu yetu iyaidhinishe. Sahihi haionyeshwi kamwe kwenye tovuti.',
      'Ukituambia umetuma mchango na kuongeza nambari ya simu, tunaitumia tu kuthibitisha mchango wako.',
      'Data binafsi inashughulikiwa chini ya Sheria ya Ulinzi wa Data ya Kenya, 2019. Kuomba tufute kitu, tupigie simu au tuandikie barua pepe.'
    ]
  });
  MT.keyLabel('safety', 'Safety and privacy');

  var MOTION = [['off', 'a11y_still'], ['subtle', 'a11y_subtle'], ['rich', 'a11y_rich'], ['max', 'a11y_max']];
  function cur(k, d) { return LS.get(k) || d; }

  function panelHtml() {
    var mo = document.documentElement.dataset.motion, sz = parseInt(cur('mt-vsize', '0'), 10) || 0, hc = cur('mt-vcontrast', '') === '1';
    return '<div class="comfort-h"><b>' + esc(MT.sec('a11y_t')) + '</b><button type="button" class="ibtn" data-cf="close" aria-label="' + esc(MT.sec('priv_close')) + '">' + MT.I.close + '</button></div>' +
      (MT.comfortTop ? MT.comfortTop() : '') +
      '<p class="lab">' + esc(MT.sec('a11y_motion')) + '</p><div class="cseg" role="group" aria-label="' + esc(MT.sec('a11y_motion')) + '">' + MOTION.map(function (m) {
        return '<button type="button" data-cf-motion="' + m[0] + '" aria-pressed="' + (mo === m[0]) + '"' + (MT.reduce ? ' disabled' : '') + '>' + esc(MT.sec(m[1])) + '</button>'; }).join('') + '</div>' +
      (MT.reduce ? '<p class="note">' + esc(MT.sec('mo_d')) + '</p>' : '') +
      '<p class="lab">' + esc(MT.sec('a11y_size')) + '</p><div class="cseg" role="group" aria-label="' + esc(MT.sec('a11y_size')) + '">' + [[-1, 'A−'], [0, 'A'], [1, 'A+'], [2, 'A++']].map(function (z) {
        return '<button type="button" data-cf-size="' + z[0] + '" aria-pressed="' + (sz === z[0]) + '" aria-label="' + esc(MT.sec('a11y_size')) + ' ' + z[1] + '">' + z[1] + '</button>'; }).join('') + '</div>' +
      '<label class="cswitch"><input type="checkbox" data-cf-contrast ' + (hc ? 'checked' : '') + '><span>' + esc(MT.sec('a11y_contrast')) + '</span></label>' +
      '<p class="note">' + esc(MT.sec('a11y_note')) + '</p><button type="button" class="btn btn-ghost btn-sm" data-cf="reset">' + esc(MT.sec('a11y_reset')) + '</button>';
  }
  MT.comfortRefresh = function () { var p = $('#comfort'); if (p && !p.hidden) p.innerHTML = panelHtml(); };
  function openPanel(on) {
    var p = $('#comfort'), b = $('#a11ybtn'); if (!p || !b) return;
    if (on) p.innerHTML = panelHtml();
    p.hidden = !on; b.setAttribute('aria-expanded', on ? 'true' : 'false');
    if (on) { var f = $('button:not([disabled])', p); if (f && !MT.phone) f.focus(); }
  }
  function mount() {
    var tools = $('.tools'); if (!tools) return;
    if (!$('#a11ybtn')) {
      var b = document.createElement('button'); b.className = 'ibtn'; b.id = 'a11ybtn'; b.type = 'button';
      b.setAttribute('aria-haspopup', 'true'); b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'comfort');
      b.innerHTML = MT.svgp('<circle cx="12" cy="4.5" r="1.8"/><path d="M5 8.5l7 1.5 7-1.5M12 10v5M8 21l4-6 4 6"/>');
      tools.insertBefore(b, tools.firstChild);
      var p = document.createElement('div'); p.className = 'comfort'; p.id = 'comfort'; p.hidden = true; p.setAttribute('role', 'dialog');
      tools.parentNode.appendChild(p);
      b.onclick = function () { openPanel(p.hidden); };
      p.addEventListener('click', function (e) {
        var t = e.target.closest('button,input'); if (!t) return;
        if (t.dataset.cf === 'close') { openPanel(false); b.focus(); return; }
        if (t.dataset.cf === 'reset') { ['mt-vmotion', 'mt-vsize', 'mt-vcontrast'].forEach(function (k) { try { localStorage.removeItem(k); } catch (x) {} }); MT.applyLook(); p.innerHTML = panelHtml(); return; }
        if (t.dataset.cfMotion) { LS.set('mt-vmotion', t.dataset.cfMotion); MT.applyLook(); p.innerHTML = panelHtml(); MT.sfx && MT.sfx('select'); return; }
        if (t.dataset.cfSize !== undefined) { LS.set('mt-vsize', t.dataset.cfSize); MT.applyLook(); p.innerHTML = panelHtml(); MT.sfx && MT.sfx('select'); return; }
      });
      p.addEventListener('change', function (e) { if (e.target.hasAttribute('data-cf-contrast')) { LS.set('mt-vcontrast', e.target.checked ? '1' : ''); MT.applyLook(); } });
      document.addEventListener('pointerdown', function (e) { if (!p.hidden && !e.target.closest('#comfort,#a11ybtn')) openPanel(false); });
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !p.hidden) { openPanel(false); b.focus(); } });
    }
    var bt = $('#a11ybtn'); bt.setAttribute('aria-label', MT.sec('a11y_t')); bt.title = MT.sec('a11y_t');
  }

  /* quick exit */
  function exitNow() {
    var S = MT.get('safety'); var url = /^https?:\/\//.test(S.exitUrl || '') ? S.exitUrl : 'https://www.google.com';
    try { sessionStorage.clear(); } catch (e) {}
    window.open(url, '_blank', 'noopener');   /* a fresh tab, so the back button of this tab is not the way back */
    location.replace(url);
  }
  function mountExit() {
    var S = MT.get('safety'), b = $('#qexit');
    if (!S.exitOn) { if (b) b.remove(); return; }
    if (!b) {
      b = document.createElement('button'); b.id = 'qexit'; b.type = 'button'; b.className = 'qexit';
      b.onclick = exitNow; document.body.appendChild(b);
    }
    b.innerHTML = MT.svgp('<path d="M15 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 17l-5-5 5-5M5 12h11"/>') + '<span>' + esc(MT.sec('exit_btn')) + '</span>';
    b.title = MT.sec('exit_hint'); b.setAttribute('aria-label', MT.sec('exit_btn') + '. ' + MT.sec('exit_hint'));
  }
  var escCount = 0, escT = null;
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || location.hash.indexOf('#/admin') === 0 || !MT.get('safety').exitOn) return;
    escCount++; clearTimeout(escT); escT = setTimeout(function () { escCount = 0; }, 900);
    if (escCount >= 3) exitNow();
  });

  /* privacy dialog */
  function openPrivacy() {
    var d = $('#privdlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'privdlg'; d.setAttribute('aria-labelledby', 'privt'); document.body.appendChild(d); d.addEventListener('click', function (e) { if (e.target === d) d.close(); }); }
    d.innerHTML = '<div class="dlg"><button class="ibtn x" type="button" aria-label="' + esc(MT.sec('priv_close')) + '" id="privx">' + MT.I.close + '</button><h2 id="privt" style="font-size:1.7rem">' + esc(MT.sec('priv_t')) + '</h2>' +
      MT.get('safety').privacy.concat(MT.arten && MT.arten.privacyLine() ? [MT.arten.privacyLine()] : []).map(function (p) { return '<p class="muted" style="margin:.7em 0">' + esc(p) + '</p>'; }).join('') + '</div>';
    $('#privx', d).onclick = function () { d.close(); };
    d.showModal();
  }
  MT.openPrivacy = openPrivacy;
  function footerLink() {
    var base = $('.fbase'); if (!base || $('#privlink')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'privlink'; b.className = 'linkbtn';
    base.insertBefore(b, base.children[1] || null); b.onclick = openPrivacy;
  }

  /* first-visit motion question */
  function motionAsk() {
    if (MT.reduce || MT.IS_PREVIEW || LS.get('mt-mo-seen') || document.documentElement.dataset.motion === 'off') return;
    setTimeout(function () {
      if (LS.get('mt-mo-seen') || $('#moask')) return;
      var d = document.createElement('div'); d.id = 'moask'; d.className = 'moask'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', MT.sec('mo_t'));
      d.innerHTML = '<b>' + esc(MT.sec('mo_t')) + '</b><p>' + esc(MT.sec('mo_d')) + '</p><div><button class="btn btn-p btn-sm" data-y="1">' + esc(MT.sec('mo_yes')) + '</button><button class="btn btn-ghost btn-sm" data-y="0">' + esc(MT.sec('mo_no')) + '</button></div>';
      d.onclick = function (e) { var b = e.target.closest('button'); if (!b) return; LS.set('mt-mo-seen', '1'); if (b.dataset.y === '1') { LS.set('mt-vmotion', 'off'); MT.applyLook(); } d.remove(); };
      document.body.appendChild(d);
    }, 3500);
  }

  /* offline banner */
  function netBar() {
    var b = $('#offbar');
    if (navigator.onLine !== false) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.id = 'offbar'; b.className = 'offbar'; b.setAttribute('role', 'status'); document.body.appendChild(b); }
    b.textContent = MT.sec('off_msg');
  }
  window.addEventListener('online', netBar); window.addEventListener('offline', netBar);

  MT.on('site:rendered', function () { mount(); mountExit(); footerLink(); $('#privlink').textContent = MT.sec('priv_link'); motionAsk(); netBar(); });
})();
