/* Miale ya Tumaini · admin-modules/layout.js
   Website > Page layout: put the parts of the home page in the order you want, hide the ones you do not need, and choose each one's background.
   The order is always saved in full. Safety and giving parts (First view, Give, Help lines) can be moved but never hidden. Photos and videos move together.
   Everything goes through MT.setDesign (Saved label, History, Activity). REDESIGN-PLAN.md 5.2. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT || !MT.adm || !MT.adm.addPage) return;
  var A = MT.adm, $ = MT.$, $$ = MT.$$, esc = MT.esc, box = A.panelBox;
  var ICON = '<rect x="3" y="3" width="18" height="5" rx="1.5"/><rect x="3" y="10" width="18" height="5" rx="1.5"/><rect x="3" y="17" width="18" height="4" rx="1.5"/>';
  var TONES = [['', 'Automatic'], ['light', 'Light'], ['tint', 'Soft grey'], ['dark', 'Dark'], ['brand', 'Brand colour']];
  var VARIANTS = { programmes: [['gallery', 'Gallery'], ['bento', 'Bento'], ['list', 'List']] };
  var MEDIA = ['gallery', 'films', 'videos', 'voices'];                     /* one row: "Photos and videos" */
  var sel = '';

  function label(id) { var m = MT.sectionMeta(id) || {}, l = m.label || {}; return (document.documentElement.lang === 'sw' ? l.sw : l.en) || l.en || id; }
  /* the rows: resolved order of every part that has content; media parts are folded into one row */
  function rows() {
    if (!MT.parts().length && MT.renderSite) { try { MT.renderSite(); } catch (e) {} }          /* the parts exist once the site has been built at least once */
    var P = MT.parts(), live = P.filter(function (p) { return !p.empty && p.id.charAt(0) !== '_'; }), ids = live.map(function (p) { return p.id; });
    var D = MT.design(), order = MT.resolveOrder(ids, D.sections.order, null, null), out = [], mediaDone = false;
    order.forEach(function (id) {
      if (MEDIA.indexOf(id) >= 0) { if (mediaDone) return; mediaDone = true; out.push({ id: 'media', ids: order.filter(function (x) { return MEDIA.indexOf(x) >= 0; }), name: 'Photos and videos', media: true }); return; }
      out.push({ id: id, ids: [id], name: label(id), lock: !!(MT.sectionMeta(id) || {}).lock });
    });
    var empty = P.filter(function (p) { return p.empty && p.id.charAt(0) !== '_' && ids.indexOf(p.id) < 0 && MEDIA.indexOf(p.id) < 0; }).map(function (p) { return { id: p.id, name: label(p.id), empty: true }; });
    return { rows: out, empty: empty };
  }
  function flat(rs) { var o = []; rs.forEach(function (r) { r.ids.forEach(function (i) { o.push(i); }); }); return o; }
  function save(rs, what) { MT.setDesign('sections.order', flat(rs), 'Page layout: ' + what); }
  function hid(r) { var h = MT.design().sections.hide || {}; return r.ids.every(function (i) { return h[i]; }); }

  function html() {
    var R = rows(), D = MT.design(), tone = D.sections.tone || {}, vr = D.sections.variant || {};
    var list = R.rows.map(function (r, i) {
      var v = VARIANTS[r.id] && '<select data-lay-var="' + r.id + '" aria-label="Style of ' + esc(r.name) + '">' + VARIANTS[r.id].map(function (o) { return '<option value="' + o[0] + '"' + ((vr[r.id] || VARIANTS[r.id][0][0]) === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
      var t = r.media ? '' : '<select data-lay-tone="' + r.id + '" aria-label="Background of ' + esc(r.name) + '">' + TONES.map(function (o) { return '<option value="' + o[0] + '"' + ((tone[r.id] || '') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
      return '<li class="lay-r' + (sel === r.id ? ' on' : '') + (hid(r) ? ' off' : '') + '" data-lay-row="' + r.id + '"><span class="lay-n">' + (i + 1) + '</span><button type="button" class="lay-name" data-lay-pick="' + r.id + '">' + esc(r.name) + '</button>' +
        (r.lock ? '<span class="lay-lock" title="Keeps families safe. Always shown.">Always shown</span>' : '<label class="tog lay-tog"><input type="checkbox" data-lay-show="' + r.id + '"' + (hid(r) ? '' : ' checked') + '><span>Show</span></label>') +
        (v || '') + (t || '') +
        '<span class="lay-mv"><button type="button" class="ibtn" data-lay-mv="-1" data-lay-id="' + r.id + '" aria-label="Move ' + esc(r.name) + ' up"' + (i === 0 ? ' disabled' : '') + '>↑</button><button type="button" class="ibtn" data-lay-mv="1" data-lay-id="' + r.id + '" aria-label="Move ' + esc(r.name) + ' down"' + (i === R.rows.length - 1 ? ' disabled' : '') + '>↓</button></span></li>';
    }).join('');
    var empt = R.empty.length ? '<p class="muted" style="margin:14px 0 0">Not on the site yet (nothing to show): ' + R.empty.map(function (e) { return esc(e.name); }).join(', ') + '. They appear by themselves once you add something.</p>' : '';
    return box('Order of the home page', '<p class="muted" style="margin:0 0 10px">Use the arrows to move a part. Pick a name to see it in the preview. First view, Give and Help lines can move but are always shown, because they keep families safe and let people give.</p><ol class="lay">' + list + '</ol>' + empt) +
      box('Start again', '<button type="button" class="btn btn-ghost" data-lay-reset="1">Back to the default order</button>');
  }

  function pick(id) {
    sel = id; var f = $('#dsf'); if (!f) return;
    try {
      var d = f.contentWindow.document, el = d.querySelector('[data-part="' + (id === 'media' ? 'gallery' : id) + '"]') || d.getElementById(id);
      if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'start' }); el.style.outline = '3px solid #E0A526'; el.style.outlineOffset = '-3px'; setTimeout(function () { el.style.outline = ''; }, 1200); }
    } catch (e) {}
  }

  document.addEventListener('click', function (e) {
    if (!A.cur || A.cur() !== 'layout') return;
    var t = e.target;
    var mv = t.closest && t.closest('[data-lay-mv]');
    if (mv) {
      var R = rows().rows, i = R.findIndex(function (r) { return r.id === mv.dataset.layId; }), j = i + +mv.dataset.layMv; if (i < 0 || j < 0 || j >= R.length) return;
      var a = R[i], b = R[j]; R[i] = b; R[j] = a; sel = a.id; save(R, 'moved ' + a.name + (+mv.dataset.layMv < 0 ? ' up' : ' down'));
      A.panel('layout'); MT.flash && MT.flash(); MT.adm.dsRefresh && MT.adm.dsRefresh(); var nb = $('[data-lay-id="' + a.id + '"][data-lay-mv="' + mv.dataset.layMv + '"]'); if (nb) nb.focus(); return;
    }
    var pk = t.closest && t.closest('[data-lay-pick]'); if (pk) { sel = pk.dataset.layPick; $$('.lay-r').forEach(function (x) { x.classList.toggle('on', x.dataset.layRow === sel); }); pick(sel); return; }
    if (t.closest && t.closest('[data-lay-reset]')) {
      if (!confirm('Put the home page back in its default order, with nothing hidden or recoloured?')) return;
      MT.setDesign('sections', { order: [], hide: {}, variant: {}, tone: {} }, 'Page layout: back to the default'); A.panel('layout'); MT.flash && MT.flash(); MT.adm.dsRefresh && MT.adm.dsRefresh();
    }
  });
  document.addEventListener('change', function (e) {
    if (!A.cur || A.cur() !== 'layout') return;
    var t = e.target, D = MT.design();
    if (t.dataset.layShow !== undefined) {
      var R = rows().rows, r = R.filter(function (x) { return x.id === t.dataset.layShow; })[0]; if (!r || r.lock) return;
      var h = Object.assign({}, D.sections.hide || {}); r.ids.forEach(function (i) { if (t.checked) delete h[i]; else h[i] = true; });
      MT.setDesign('sections.hide', h, 'Page layout: ' + (t.checked ? 'showed ' : 'hid ') + r.name); A.panel('layout'); MT.flash && MT.flash(); MT.adm.dsRefresh && MT.adm.dsRefresh();
    } else if (t.dataset.layVar) { MT.setDesign('sections.variant.' + t.dataset.layVar, t.value, 'Page layout: ' + t.dataset.layVar + ' style ' + t.value); MT.adm.dsRefresh && MT.adm.dsRefresh(); }
    else if (t.dataset.layTone !== undefined) {
      var tn = Object.assign({}, D.sections.tone || {}); if (t.value) tn[t.dataset.layTone] = t.value; else delete tn[t.dataset.layTone];
      MT.setDesign('sections.tone', tn, 'Page layout: ' + t.dataset.layTone + ' background ' + (t.value || 'automatic')); MT.adm.dsRefresh && MT.adm.dsRefresh();
    }
  });

  A.addPage('layout', 'Page layout', ICON, {
    split: true, sub: 'Choose the order of the home page, hide parts you do not need and pick each part\'s background.',
    html: html, preview: function () { return A.dsPreview ? A.dsPreview('') : ''; }, after: function () { A.dsPreviewLoad && A.dsPreviewLoad(); MT.placeSeg(); setTimeout(MT.placeSeg, 350); }
  });
})();
