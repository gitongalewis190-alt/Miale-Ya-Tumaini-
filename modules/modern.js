/* Miale ya Tumaini · modules/modern.js
   Current web features as progressive enhancement. Each one is feature-detected; without it the site behaves exactly as before.
   - dialog light-dismiss: the programme and photo dialogs close on a click outside (native closedby="any" where supported, a small fallback elsewhere)
   - image hints: decoding="async" on all images, fetchpriority="high" for the first hero photo, "low" for gallery and card thumbnails
   - View Transitions are in app.js (MT.vt): used for language changes and for moving between programme dialogs, never in Still motion
   - content-visibility, container queries and :has() are in css/site.css section 15 */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var $ = MT.$, $$ = MT.$$;

  ['dlg', 'lb'].forEach(function (id) {
    var d = document.getElementById(id); if (!d) return;
    d.setAttribute('closedby', 'any');
    if ('closedBy' in HTMLDialogElement.prototype) return;
    d.addEventListener('click', function (e) {
      if (e.target !== d) return;
      var r = d.getBoundingClientRect(), x = e.clientX, y = e.clientY;
      if (x < r.left || x > r.right || y < r.top || y > r.bottom) d.close();
    });
  });

  MT.on('site:rendered', function () {
    var first = $('.frame img');
    $$('#site img').forEach(function (im) {
      if (!im.hasAttribute('decoding')) im.setAttribute('decoding', 'async');
      if (im === first) im.setAttribute('fetchpriority', 'high');
      else if (im.closest('.gal, .pthumb') && !im.hasAttribute('fetchpriority')) im.setAttribute('fetchpriority', 'low');
    });
  });
})();
