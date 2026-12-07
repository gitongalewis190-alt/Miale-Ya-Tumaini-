/* Miale ya Tumaini · modules/notice.js
   Site notice: one short message across the top (closures, holiday hours, news).
   Edited in Admin > Website > Site notice. Off by default, so nothing appears until the organisation writes one.
   A visitor can dismiss it; it comes back when the text changes. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var esc = MT.esc, LS = MT.LS;

  MT.defaults('notice', { on: false, text: '', link: '', linkText: '' }, { on: false, text: '', link: '', linkText: '' });
  MT.keyLabel('notice', 'Site notice');
  MT.strings({ notice_close: 'Dismiss notice', notice_more: 'Read more' }, { notice_close: 'Funga tangazo', notice_more: 'Soma zaidi' });

  function hash(t) { var h = 0; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return String(h); }

  /* the same markup is used by the admin preview */
  MT.noticeHtml = function (n, plain) {
    if (!n || !n.on || !n.text) return '';
    var link = /^https?:\/\/|^tel:|^mailto:|^#/.test(n.link || '') ? '<a href="' + esc(n.link) + '"' + (/^https?:/.test(n.link) ? ' target="_blank" rel="noopener"' : '') + '>' + esc(n.linkText || MT.sec('notice_more')) + '</a>' : '';
    return '<div class="notice" role="region" aria-label="Notice"' + (plain ? ' data-plain="1"' : '') + '><p>' + esc(n.text) + link + '</p>' + (plain ? '' : '<button type="button" class="ibtn" data-notice-x aria-label="' + esc(MT.sec('notice_close')) + '">' + MT.I.close + '</button>') + '</div>';
  };

  MT.slot('top', function () {
    var n = MT.get('notice');
    if (!n.on || !n.text || !MT.live(n) || LS.get('mt-notice-x') === hash(n.text)) return '';
    return MT.noticeHtml(n);
  });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-notice-x]'); if (!b) return;
    LS.set('mt-notice-x', hash(MT.get('notice').text));
    var el = b.closest('.notice'); if (el) el.remove();
  });
})();
