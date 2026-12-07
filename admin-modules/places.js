/* Miale ya Tumaini · admin-modules/places.js
   Admin > Contact: a picture for each place on the Visit card (instead of the pin icon). Pick a screenshot of the place on a map, or a
   photo of the building, from the image library. Upload it first under Media > Images (a map screenshot has no faces, so it is quick).
   The picture links to Google Maps for that place. Pictures go through MT.imgUrl, so the consent rules still apply.
   Stored as the content key `placeImg` (a list that matches the Places list, same for both languages). */
(function () {
  'use strict';
  var MT = window.MT, A = MT && MT.adm; if (!A) return;
  var $ = MT.$, esc = MT.esc;
  function html() {
    var places = MT.get('contact').places || [], cur = MT.get('placeImg') || [], imgs = A.lib ? A.lib.imgs().filter(function (m) { return !A.lib.mm(m.id).trashed; }) : [];
    return '<section class="panel placepics"><h3>Pictures for the places</h3><p class="muted">Shown instead of the pin on the Visit card, in the same order as the list above. Upload a screenshot of each place on a map under Media &gt; Images, then choose it here.</p>' +
      places.map(function (p, i) {
        var m = cur[i] && MT.byId(cur[i]), warn = m && !MT.imgAllowed(m) ? '<small class="warnt">Hidden from visitors until it is confirmed in the library.</small>' : '';
        return '<div class="field"><label>' + esc(p) + '<select class="in" data-place-img="' + i + '"><option value="">No picture (use the pin)</option>' + imgs.map(function (x) { return '<option value="' + esc(x.id) + '"' + (String(x.id) === String(cur[i]) ? ' selected' : '') + '>' + esc((x.title || x.desc || 'Photo').slice(0, 50)) + '</option>'; }).join('') + '</select></label>' + warn + '</div>';
      }).join('') + '</section>';
  }
  MT.on('admin:panel', function (tab) {
    if (tab !== 'contact') return; var P = $('#apanel'); if (!P || $('.placepics', P)) return;
    var panels = P.querySelectorAll('.panel'), last = panels[panels.length - 1]; if (last) last.insertAdjacentHTML('afterend', html());
  });
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el.dataset || el.dataset.placeImg === undefined || !el.closest('#apanel')) return;
    var S = MT.S(), i = +el.dataset.placeImg;
    ['en', 'sw'].forEach(function (l) { var a = (S.c[l].placeImg || []).slice(); while (a.length <= i) a.push(''); a[i] = el.value || ''; S.c[l].placeImg = a; });
    MT.saveS(); MT.logAct && MT.logAct('Changed a place picture'); MT.toast('Saved', 'ok'); A.panel('contact'); A.refreshPreview && A.refreshPreview();
  });
})();
