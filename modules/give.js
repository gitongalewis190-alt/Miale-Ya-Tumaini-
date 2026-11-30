/* Miale ya Tumaini · modules/give.js
   The giving card: Amount, Pay, Confirm.
   WHAT IT DOES (and does not do): this site does not take money. It shows the organisation's own M-Pesa details,
   then lets the visitor tell the team "I have sent it" (optionally with a phone number). That is recorded as a 'donate'
   event and appears in Admin > Inbox, so staff can match it to the M-Pesa statement. No payment is processed here.
   Every payment detail comes from Admin > Settings > Donations. A method that is empty is not shown. If nothing is filled
   in, the card falls back to "call us". There are no sample numbers on the public site. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var $ = MT.$, $$ = MT.$$, esc = MT.esc;

  /* new fields on the existing "give" block */
  ['en', 'sw'].forEach(function (l) { Object.assign(MT.DEF[l].give, { till: '', paybill: '', paybillAcct: '', phone: '', phoneName: '' }); });

  MT.strings({
    g_s1: 'Amount', g_s2: 'Pay', g_s3: 'Confirm', g_other: 'Other amount (KSh)', g_next: 'Continue', g_back: 'Back', g_sent: 'I have sent it',
    g_till: 'M-Pesa Till', g_paybill: 'Paybill', g_phone: 'Send money', g_online: 'Give online', g_call: 'Call to give', g_more: 'More ways to give',
    g_copy: 'Copy', g_copied: 'Copied', g_till_n: 'Till number', g_pb_n: 'Business number', g_pb_a: 'Account number', g_ph_n: 'Phone number', g_ph_name: 'Name shown on M-Pesa',
    gi_till_1: 'Open M-Pesa and choose Lipa na M-Pesa.', gi_till_2: 'Choose Buy Goods and Services.', gi_till_3: 'Enter the till number and the amount.',
    gi_pb_1: 'Open M-Pesa and choose Lipa na M-Pesa.', gi_pb_2: 'Choose Pay Bill.', gi_pb_3: 'Enter the business number, the account number and the amount.',
    gi_ph_1: 'Open M-Pesa and choose Send Money.', gi_ph_2: 'Enter the number and the amount.', gi_ph_3: 'Check the name shown, then confirm.',
    g_nopay: 'Our team will help you give. Call us, or use the details below.', g_conf_t: 'Almost done.',
    g_conf_d: 'Tell us you have sent it so our team can match your gift. Adding your number is optional.',
    g_ph_in: 'Your phone number (optional)', g_consent: 'You may contact me on this number to confirm my gift.',
    g_privacy: 'We use your number only to confirm your gift.', g_err_ph: 'Enter a valid Kenyan number, like 0712 345 678.', g_err_c: 'Please tick the box so we may contact you, or clear the number.',
    g_tell: 'Tell us it is sent', g_done_t: 'Thank you.', g_done_d: 'Our team will match your gift and confirm it.', g_again: 'Give again', g_share: 'Share with a friend', g_amt: 'Give', g_steps: 'Giving steps'
  }, {
    g_s1: 'Kiasi', g_s2: 'Lipa', g_s3: 'Thibitisha', g_other: 'Kiasi kingine (KSh)', g_next: 'Endelea', g_back: 'Rudi', g_sent: 'Nimetuma', g_till: 'Till ya M-Pesa', g_paybill: 'Paybill',
    g_phone: 'Tuma pesa', g_online: 'Changia mtandaoni', g_call: 'Piga simu kuchangia', g_more: 'Njia nyingine za kuchangia', g_copy: 'Nakili', g_copied: 'Imenakiliwa',
    g_till_n: 'Nambari ya till', g_pb_n: 'Nambari ya biashara', g_pb_a: 'Nambari ya akaunti', g_ph_n: 'Nambari ya simu', g_ph_name: 'Jina linaloonekana kwenye M-Pesa',
    gi_till_1: 'Fungua M-Pesa na uchague Lipa na M-Pesa.', gi_till_2: 'Chagua Buy Goods and Services.', gi_till_3: 'Weka nambari ya till na kiasi.',
    gi_pb_1: 'Fungua M-Pesa na uchague Lipa na M-Pesa.', gi_pb_2: 'Chagua Pay Bill.', gi_pb_3: 'Weka nambari ya biashara, nambari ya akaunti na kiasi.',
    gi_ph_1: 'Fungua M-Pesa na uchague Send Money.', gi_ph_2: 'Weka nambari na kiasi.', gi_ph_3: 'Angalia jina linaloonekana, kisha thibitisha.',
    g_nopay: 'Timu yetu itakusaidia kuchangia. Tupigie simu, au tumia maelezo hapa chini.', g_conf_t: 'Karibu tumemaliza.',
    g_conf_d: 'Tuambie umetuma ili timu yetu ilinganishe mchango wako. Kuweka nambari yako ni hiari.',
    g_ph_in: 'Nambari yako ya simu (hiari)', g_consent: 'Mnaweza kunipigia kwenye nambari hii kuthibitisha mchango wangu.',
    g_privacy: 'Tunatumia nambari yako tu kuthibitisha mchango wako.', g_err_ph: 'Weka nambari sahihi ya Kenya, kama 0712 345 678.', g_err_c: 'Tafadhali weka alama ili tukupigie, au futa nambari.',
    g_tell: 'Tuambie imetumwa', g_done_t: 'Asante.', g_done_d: 'Timu yetu italinganisha mchango wako na kuuthibitisha.', g_again: 'Changia tena', g_share: 'Shiriki na rafiki', g_amt: 'Changia', g_steps: 'Hatua za kuchangia'
  });

  var amt = 1000, step = 1, method = '';
  function amounts(G) {
    var l = String(G.amounts || '').split('·').map(function (x) { return parseInt(x.replace(/[^\d]/g, ''), 10); }).filter(function (n) { return n > 0; });
    return l.length ? l : [500, 1000, 2500];
  }
  function ksh(n) { return 'KSh ' + Number(n).toLocaleString('en-US'); }
  function methods(G) {
    var m = [];
    if (G.till) m.push('till'); if (G.paybill) m.push('paybill'); if (G.phone) m.push('phone');
    if (/^https?:\/\//.test(G.link || '')) m.push('online');
    return m;
  }
  function manual(G) { return methods(G).filter(function (x) { return x !== 'online'; }).length > 0; }
  MT.giveAmount = function () { return amt; };
  MT.ksh = ksh;

  function copyRow(label, val, id) {
    return '<div class="payrow"><div><small>' + esc(label) + '</small><b id="' + id + '">' + esc(val) + '</b></div><button type="button" class="btn btn-ghost btn-sm" data-g-copy="' + esc(val) + '">' + esc(MT.sec('g_copy')) + '</button></div>';
  }
  function steps(k) { return '<ol class="payhow">' + [1, 2, 3].map(function (i) { return '<li>' + esc(MT.sec('gi_' + k + '_' + i)) + '</li>'; }).join('') + '</ol>'; }

  function payPane(G, m) {
    var h = '';
    if (m === 'till') h = steps('till') + copyRow(MT.sec('g_till_n'), G.till, 'gv-till');
    if (m === 'paybill') h = steps('pb') + copyRow(MT.sec('g_pb_n'), G.paybill, 'gv-pb') + (G.paybillAcct ? copyRow(MT.sec('g_pb_a'), G.paybillAcct, 'gv-pba') : '');
    if (m === 'phone') h = steps('ph') + copyRow(MT.sec('g_ph_n'), G.phone, 'gv-ph') + (G.phoneName ? '<p class="muted" style="margin:6px 0 0">' + esc(MT.sec('g_ph_name')) + ': <b>' + esc(G.phoneName) + '</b></p>' : '');
    if (m === 'online') h = '<p class="muted" style="margin:0 0 12px">' + esc(MT.sec('give_i')) + '</p><a class="btn btn-b" href="' + esc(G.link) + '" target="_blank" rel="noopener" data-track="donate" data-d="online">' + esc(MT.sec('g_online')) + '</a>';
    return '<div class="paypane" data-pane="' + m + '"' + (m === method ? '' : ' hidden') + '>' + h + '</div>';
  }

  /* the whole giving card. plain = admin preview (no behaviour needed) */
  MT.giveHtml = function (G, img, ctx, plain) {
    var am = amounts(G), ms = methods(G), C = (ctx && ctx.C) || MT.get('contact');
    if (!method || ms.indexOf(method) < 0) method = ms[0] || '';
    var telOf = function (p) { return 'tel:+254' + p.replace(/\D/g, '').replace(/^0/, ''); };
    var head = (img ? '<img class="fimg" src="' + img + '" alt="" style="width:100%;aspect-ratio:16/9;object-fit:cover;' + MT.focusStyle('donate') + '">' + MT.ovlHtml('donate') : '') +
      '<div style="padding:' + (img ? '24px clamp(20px,3vw,32px) clamp(20px,3vw,32px)' : '0') + '"><h2 class="title">' + esc(G.title || MT.sec('give_t')) + '</h2><p>' + esc(G.text) + '</p>';
    var stepper = '<ol class="steps" aria-label="' + esc(MT.sec('g_steps')) + '"><li class="on">' + esc(MT.sec('g_s1')) + '</li><li>' + esc(MT.sec('g_s2')) + '</li><li>' + esc(MT.sec('g_s3')) + '</li></ol>';
    var s1 = '<div class="gstep" data-gstep="1"><div class="am">' + am.map(function (a) { return '<button type="button" class="chip" data-g-amt="' + a + '" aria-pressed="' + (a === amt) + '">' + ksh(a) + '</button>'; }).join('') + '</div>' +
      '<input class="in" id="gcustom" inputmode="numeric" aria-label="' + esc(MT.sec('g_other')) + '" placeholder="' + esc(MT.sec('g_other')) + '"><div class="row"><button type="button" class="btn btn-p" data-g-go="2" id="gnext">' + esc(MT.sec('g_amt')) + ' ' + ksh(amt) + ' →</button></div></div>';
    var tabs = ms.length > 1 ? '<div class="paytabs" role="tablist">' + ms.map(function (m) { return '<button type="button" role="tab" data-g-m="' + m + '" aria-selected="' + (m === method) + '">' + esc(MT.sec(m === 'till' ? 'g_till' : m === 'paybill' ? 'g_paybill' : m === 'phone' ? 'g_phone' : 'g_online')) + '</button>'; }).join('') + '</div>' : '';
    var more = (G.mpesa ? '<p class="muted" style="margin:10px 0 0"><b>M-Pesa:</b> ' + esc(G.mpesa) + '</p>' : '') + (G.account ? '<p class="muted" style="margin:6px 0 0"><b>' + esc(MT.sec('g_more')) + ':</b> ' + esc(G.account) + '</p>' : '');
    var nopay = !ms.length ? '<p class="muted" style="margin:0 0 12px">' + esc(MT.sec('g_nopay')) + '</p>' + C.phones.map(function (p) { return '<a class="clink" href="' + telOf(p) + '" data-track="call" data-d="' + esc(p) + '">' + MT.I.phone + '<span>' + esc(p) + '</span></a>'; }).join('') : '';
    var s2 = '<div class="gstep" data-gstep="2" hidden>' + tabs + ms.map(function (m) { return payPane(G, m); }).join('') + nopay + more +
      '<div class="row"><button type="button" class="btn btn-ghost" data-g-go="1">' + esc(MT.sec('g_back')) + '</button>' + (manual(G) ? '<button type="button" class="btn btn-p" data-g-go="3">' + esc(MT.sec('g_sent')) + ' →</button>' : '') + '</div></div>';
    var s3 = '<div class="gstep" data-gstep="3" hidden><div id="gform"><h3>' + esc(MT.sec('g_conf_t')) + '</h3><p class="muted" style="margin:0 0 12px">' + esc(MT.sec('g_conf_d')) + '</p>' +
      '<input class="in" id="gph" type="tel" autocomplete="tel" aria-label="' + esc(MT.sec('g_ph_in')) + '" placeholder="' + esc(MT.sec('g_ph_in')) + '">' +
      '<label class="check" style="margin-top:12px"><input type="checkbox" id="gcons"><span>' + esc(MT.sec('g_consent')) + '</span></label><p class="muted" style="margin:6px 0 0;font-size:.85rem">' + esc(MT.sec('g_privacy')) + '</p>' +
      '<p class="err" id="gerr" role="alert" hidden></p><div class="row"><button type="button" class="btn btn-ghost" data-g-go="2">' + esc(MT.sec('g_back')) + '</button><button type="button" class="btn btn-p" id="gconf">' + esc(MT.sec('g_tell')) + '</button></div></div>' +
      '<div id="gdone" hidden><div class="ok" aria-hidden="true"><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg></div><h3>' + esc(MT.sec('g_done_t')) + '</h3><p class="muted" id="gsum" style="margin:0"></p><div class="row"><button type="button" class="btn btn-ghost" data-share>' + esc(MT.sec('g_share')) + '</button><button type="button" class="btn btn-ghost" data-g-go="1">' + esc(MT.sec('g_again')) + '</button></div></div></div>';
    return '<div class="card donate-card' + (img ? '" style="padding:0;overflow:hidden' : '') + '" id="gcard" data-plain="' + (plain ? 1 : 0) + '">' + head + stepper + s1 + s2 + s3 + '</div></div>';
  };

  function go(n) {
    step = n;
    $$('#gcard .gstep').forEach(function (e) { e.hidden = +e.dataset.gstep !== n; });
    $$('#gcard .steps li').forEach(function (l, i) { l.className = i + 1 < n ? 'done' : i + 1 === n ? 'on' : ''; });
    if (n === 3) { $('#gform').hidden = false; $('#gdone').hidden = true; }
    if (n === 2) setMethod(method);
    var c = $('#gcard'); if (c && n > 1) { var y = c.getBoundingClientRect().top; if (y < 70 || y > innerHeight * .5) c.scrollIntoView({ behavior: MT.reduce ? 'auto' : 'smooth', block: 'start' }); }
  }
  function setMethod(m) {
    method = m;
    $$('#gcard [data-g-m]').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.gM === m); });
    $$('#gcard .paypane').forEach(function (p) { p.hidden = p.dataset.pane !== m; });
  }
  function setAmt(a) {
    amt = a;
    $$('#gcard [data-g-amt]').forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.gAmt === a); });
    var n = $('#gnext'); if (n) n.textContent = MT.sec('g_amt') + ' ' + ksh(a) + ' →';
    var s = $('#sgb-amt'); if (s) s.textContent = MT.sec('g_amt') + ' ' + ksh(a);
  }

  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('#gcard [data-g-amt],#gcard [data-g-go],#gcard [data-g-m],#gcard [data-g-copy],#gconf'); if (!t) return;
    if (t.dataset.gAmt) { setAmt(+t.dataset.gAmt); var c = $('#gcustom'); if (c) c.value = ''; if (MT.sfx) MT.sfx('select'); return; }
    if (t.dataset.gGo) { go(+t.dataset.gGo); if (MT.sfx) MT.sfx('click'); return; }
    if (t.dataset.gM) { setMethod(t.dataset.gM); return; }
    if (t.dataset.gCopy) { MT.copy(t.dataset.gCopy, MT.sec('g_copied') + ' ' + t.dataset.gCopy); return; }
    if (t.id === 'gconf') confirmGift();
  });
  document.addEventListener('input', function (e) {
    if (e.target.id !== 'gcustom') return;
    var v = parseInt(e.target.value.replace(/\D/g, ''), 10);
    if (v > 0) setAmt(Math.min(v, 10000000)); else $$('#gcard [data-g-amt]').forEach(function (b) { b.setAttribute('aria-pressed', +b.dataset.gAmt === amt); });
  });

  function confirmGift() {
    var raw = ($('#gph').value || '').replace(/[\s-]/g, ''), cons = $('#gcons').checked, er = $('#gerr');
    var bad = function (m) { er.textContent = m; er.hidden = false; if (MT.sfx) MT.sfx('error'); };
    if (raw && !/^(\+?254|0)[17]\d{8}$/.test(raw)) return bad(MT.sec('g_err_ph'));
    if (raw && !cons) return bad(MT.sec('g_err_c'));
    er.hidden = true;
    var how = { till: 'till', paybill: 'paybill', phone: 'send money', online: 'online' }[method] || 'unspecified';
    MT.track('donate', 'Gift sent ' + ksh(amt) + ' via ' + how + (raw ? ' · ' + raw : ''));
    $('#gform').hidden = true; $('#gdone').hidden = false;
    $('#gsum').textContent = ksh(amt) + ' · ' + MT.sec('g_done_d');
    if (MT.sfx) MT.sfx('donate'); if (navigator.vibrate && MT.look().sound.haptics) { try { navigator.vibrate([20, 40, 20]); } catch (x) {} }
  }

  MT.on('site:rendered', function () { var a = amounts(MT.get('give')); if (a.indexOf(amt) < 0 && !$('#gcustom').value) setAmt(a.indexOf(1000) >= 0 ? 1000 : a[0]); step = 1; go(1); setAmt(amt); });
})();
