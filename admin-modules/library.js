/* Miale ya Tumaini · admin-modules/library.js
   THE IMAGE LIBRARY. Replaces Media > Images. One path per picture: add, protect faces, confirm consent, use on the site.
   Engine: admin-modules/protect.js (MT.protect). Per-picture facts live in S.mm[id] (in the saved content, so they work with or without
   the database migration):
     people    the picture shows people; it stays hidden until consent is ticked
     blur      { method: native|model|manual|off|failed, regions: [{x,y,w,h,off}], strength, reviewed, override, at }
     orig      'local' | 'cloud' | 'both' | 'none'   where the unblurred original is kept (never public)
     consent   { ref, expires, at }                  for the consent ledger
     pair      { of: id } on an altered copy, { alt: id } on the original
     altered   { prompt, verdict, scores, override }
     trashed   time it went to the trash (30 days to restore) */
(function () {
  'use strict';
  var MT = window.MT, A = MT && MT.adm, P = MT && MT.protect;
  if (!A || !A.override || !P) return;
  var $ = MT.$, $$ = MT.$$, esc = MT.esc, ic = A.ic, S = function () { return MT.S(); };

  var filter = 'all', openId = null, tab = 'faces', ED = null, AL = { group: 0, style: 'cartoon', retain: ['composition', 'colours', 'layout', 'scene'], take: 'safe', report: null, alt: null, th: {} };
  var THUMB = {}, QUEUE = [], busy = false, caps = null, wired = false;

  /* ---------- state helpers ---------- */
  function mmAll() { var s = S(); s.mm = s.mm || {}; return s.mm; }
  function mm(id) { var a = mmAll(); return a[id] || (a[id] = {}); }
  function cfg() { var s = S(); s.libCfg = s.libCfg || {}; var c = s.libCfg; return { auto: c.auto !== false, strength: c.strength || 6, people: c.people !== false, cat: c.cat || '' }; }
  function setCfg(k, v) { var s = S(); s.libCfg = s.libCfg || {}; s.libCfg[k] = v; MT.saveS(); }
  function imgs() { return MT.MEDIA().filter(function (m) { return m.kind === 'img'; }); }
  function media(id) { return MT.byId(id); }
  function logAct(w) { if (MT.logAct) MT.logAct(w); }
  function usedOn(m) {
    var s = S(), out = [], id = String(m.id);
    if (String(s.slots.hero) === id) out.push('Home photo'); if (String(s.slots.donate) === id) out.push('Donation banner'); if (String(s.slots.logo) === id) out.push('Logo');
    if ((MT.heroCfg().order || []).map(String).indexOf(id) >= 0 && MT.heroCfg().mode === 'slider') out.push('Home slider');
    if (m.cat) out.push(MT.labelOf(m.cat) + ' gallery');
    ['programmes', 'pillars'].forEach(function (k) { (MT.get(k) || []).forEach(function (p, i) { if (p && String(p.img) === id) out.push((k === 'programmes' ? 'Programme: ' : 'Pillar: ') + (p.t || (i + 1))); }); });
    return out;
  }
  function people(m) { return MT.showsPeople(m); }
  function blurOf(m) { return mm(m.id).blur || null; }
  function nBlurred(b) { return b ? (b.regions || []).filter(function (r) { return !r.off; }).length : 0; }

  /* what the card says and what its one button does */
  function state(m) {
    var x = mm(m.id), b = x.blur, pe = people(m);
    if (x.trashed) return { chip: 'In the trash', cls: 'warn', btn: 'Restore', go: 'restore' };
    if (pe && b && b.method === 'failed' && !b.override && !b.reviewed) return { chip: 'Face check failed', cls: 'bad', btn: 'Choose how to protect it', go: 'faces' };
    if (pe && !b) return { chip: 'Faces not checked', cls: 'warn', btn: 'Check faces', go: 'faces' };
    if (pe && b && b.method !== 'off' && !b.reviewed) return { chip: nBlurred(b) ? nBlurred(b) + (nBlurred(b) === 1 ? ' face hidden' : ' faces hidden') : 'No faces found', cls: 'warn', btn: 'Check and confirm', go: 'faces' };
    if (pe && !m.consent) return { chip: 'Hidden: no consent', cls: 'warn', btn: 'Confirm consent', go: 'publish' };
    if (!usedOn(m).length) return { chip: pe ? 'Ready' : 'Not used yet', cls: 'ok', btn: 'Use on the site', go: 'publish' };
    return { chip: 'Live', cls: 'ok', btn: 'Manage', go: 'publish' };
  }

  /* ---------- the page ---------- */
  function thumb(m) { return THUMB[m.id] || MT.urlOf(m); }
  function cardHtml(m) {
    var st = state(m), x = mm(m.id), b = x.blur, pe = people(m), u = usedOn(m);
    return '<article class="lib-card' + (x.trashed ? ' trashed' : '') + '" data-lib-open="' + esc(m.id) + '">' +
      '<button type="button" class="lib-thumb" data-lib-go="' + esc(m.id) + '|' + st.go + '" aria-label="Open this photo"><img src="' + esc(thumb(m)) + '" alt="' + esc(m.desc || '') + '" loading="lazy" decoding="async">' +
      '<span class="lib-chip ' + st.cls + '">' + esc(st.chip) + '</span>' +
      (x.pair && x.pair.of ? '<span class="lib-chip alt">Altered copy</span>' : (x.pair && x.pair.alt ? '<span class="lib-chip alt">Has altered copy</span>' : '')) + '</button>' +
      '<div class="lib-meta"><b>' + esc(m.title || (m.desc ? m.desc.slice(0, 40) : 'Photo')) + '</b><small>' + esc(u.length ? u.slice(0, 2).join(', ') + (u.length > 2 ? ' +' + (u.length - 2) : '') : (m.cat ? MT.labelOf(m.cat) : 'Not placed')) + '</small>' +
      '<button type="button" class="btn btn-sm ' + (st.cls === 'ok' ? 'btn-ghost' : 'btn-b') + '" data-lib-go="' + esc(m.id) + '|' + st.go + '">' + esc(st.btn) + '</button></div></article>';
  }
  function html() {
    var c = cfg(), all = imgs(), live = all.filter(function (m) { return !mm(m.id).trashed; }), trashed = all.filter(function (m) { return mm(m.id).trashed; });
    var need = live.filter(function (m) { return state(m).cls !== 'ok'; }).length;
    var filters = [['all', 'All (' + live.length + ')'], ['need', 'Needs you (' + need + ')'], ['alt', 'Altered'], ['hid', 'Hidden']].concat(MT.CATS.map(function (k) { return [k[0], k[1]]; })).concat([['trash', 'Trash (' + trashed.length + ')']]);
    var list = filter === 'trash' ? trashed : live.filter(function (m) {
      var st = state(m), x = mm(m.id);
      if (filter === 'all') return true; if (filter === 'need') return st.cls !== 'ok'; if (filter === 'alt') return !!(x.pair);
      if (filter === 'hid') return people(m) && !m.consent; return m.cat === filter;
    });
    var places = [['hero', 'Home photo'], ['donate', 'Donation banner'], ['logo', 'Logo']].map(function (p) {
      var id = S().slots[p[0]], m = id && media(id);
      return '<button type="button" class="lib-place' + (m ? '' : ' empty') + '" ' + (m ? 'data-lib-go="' + esc(id) + '|publish"' : 'data-lib-pick="' + p[0] + '"') + '>' + (m ? '<img src="' + esc(thumb(m)) + '" alt="">' : '<span>+</span>') + '<b>' + p[1] + '</b><small>' + (m ? 'Change' : 'Using the default') + '</small></button>';
    }).join('');
    return '<div class="lib">' +
      '<section class="lib-add card"><div class="lib-add-main">' +
      '<label class="dz" id="libdz" for="libfile" tabindex="0"><span class="dz-ico">' + ic('<path d="M12 16V4M7 9l5-5 5 5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>') + '</span><b>Add photos</b><span>Drop them here, or tap to choose. You can pick several.</span></label>' +
      '<input type="file" id="libfile" accept="image/*" multiple hidden><input type="file" id="libcam" accept="image/*" capture="environment" hidden>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-lib-cam="1">' + ic('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>') + ' Use the camera</button></div>' +
      '<div class="lib-opts"><label class="tog"><input type="checkbox" data-lib-cfg="auto"' + (c.auto ? ' checked' : '') + '><span><b>Hide faces automatically</b><small>Runs on this device. You can adjust or undo any face afterwards.</small></span></label>' +
      '<label class="tog"><input type="checkbox" data-lib-cfg="people"' + (c.people ? ' checked' : '') + '><span><b>These show people</b><small>Stays hidden from visitors until you confirm consent.</small></span></label>' +
      '<div class="field"><label for="libcat">File them under</label><select class="in" id="libcat" data-lib-cfg="cat"><option value="">Not in the gallery yet</option>' + MT.CATS.map(function (k) { return '<option value="' + k[0] + '"' + (c.cat === k[0] ? ' selected' : '') + '>' + esc(k[1]) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="libstr">Blur strength <output id="libstro">' + c.strength + '</output></label><input type="range" id="libstr" min="1" max="10" value="' + c.strength + '" data-lib-cfg="strength"></div></div>' +
      '<div class="lib-queue" id="libq" aria-live="polite"></div></section>' +
      '<section class="lib-places"><h3>Where photos are used</h3><div class="lib-places-row">' + places + '</div></section>' +
      '<div class="chips lib-filters" role="group" aria-label="Filter">' + filters.map(function (f) { return '<button type="button" data-lib-filter="' + f[0] + '" aria-pressed="' + (filter === f[0]) + '">' + esc(f[1]) + '</button>'; }).join('') + '</div>' +
      (list.length ? '<div class="lib-grid">' + list.map(cardHtml).join('') + '</div>' : '<p class="muted lib-empty">' + (filter === 'all' ? 'No photos yet. Add the first one above.' : 'Nothing here.') + '</p>') +
      '<p class="muted lib-note">Automatic detection is a helper, not a guarantee. It can miss a face that is small, turned away or partly covered. Always look at the result before you confirm consent.</p>' +
      focusBlock() + '</div>';
  }
  /* the framing stage, kept from the earlier editor (admin.js handles the dragging and the zoom) */
  function focusBlock() {
    var key = A.curSlot ? A.curSlot() : 'hero', id = S().slots[key], m = id && media(id), u = m ? thumb(m) : '', f = (S().focus || {})[key] || { x: 50, y: 50, z: 1 };
    var chips = [['hero', 'Home page photo'], ['donate', 'Donation banner']].map(function (c) { return '<button type="button" data-slotpick="' + c[0] + '" aria-pressed="' + (key === c[0]) + '">' + esc(c[1]) + '</button>'; }).join('');
    return '<section class="panel lib-focus"><div class="section-h" style="margin:0"><div><h3>Frame the photo</h3><p>Drag on the photo to choose what stays in view. Zoom to crop tighter. This is exactly what visitors see.</p></div><div class="chips" role="group" aria-label="Photo">' + chips + '</div></div>' +
      '<div class="row2" style="align-items:start;grid-template-columns:minmax(0,' + (key === 'hero' ? '340px' : '1fr') + ') minmax(0,1fr)"><div class="focus-stage" id="fstage" data-key="' + key + '" style="aspect-ratio:' + (key === 'hero' ? '4 / 5' : '16 / 9') + ';--fx:' + f.x + '%;--fy:' + f.y + '%;--fz:' + f.z + '">' +
      (u ? '<img src="' + esc(u) + '" alt="">' : '<div style="position:absolute;inset:0;display:grid;place-items:center;color:var(--muted);text-align:center;padding:16px">No photo yet. Use a photo from the library above.</div>') + '<span class="dot"></span><span class="frame-line"></span></div>' +
      '<div style="display:grid;gap:12px"><div class="zoomrow"><span>Zoom</span><input type="range" min="1" max="1.8" step="0.02" value="' + f.z + '" data-zoom="' + key + '" aria-label="Zoom"><output>' + Math.round(f.z * 100) + '%</output></div>' +
      '<p class="muted" style="margin:0">Centre point: ' + Math.round(f.x) + '% across, ' + Math.round(f.y) + '% down.</p><div class="aud-tools"><button type="button" class="btn btn-sm btn-ghost" data-focus-reset="' + key + '">Reset framing</button></div></div></div></section>';
  }

  /* ---------- adding photos ---------- */
  function setCat(id, cat) {
    var s = S(), m = media(id); s.cats = s.cats || {};
    Object.keys(s.cats).forEach(function (k) { s.cats[k] = (s.cats[k] || []).filter(function (x) { return String(x) !== String(id); }); });
    if (m) m.cat = cat || null;
    if (cat) { s.cats[cat] = (s.cats[cat] || []).concat([id]); }
  }
  function thumbOf(canvasBlob) { return P.decode(canvasBlob, 420).then(function (c) { return P.toBlob(c, 'image/jpeg', 0.78); }).then(function (b) { return URL.createObjectURL(b); }); }
  function qline(i) { var q = QUEUE[i]; return '<div class="lib-q ' + q.st + '"><span>' + esc(q.name) + '</span><b>' + esc(q.msg) + '</b></div>'; }
  function paintQ() { var e = $('#libq'); if (e) e.innerHTML = QUEUE.slice(-6).map(function (q, i, a) { return qline(QUEUE.length - a.length + i); }).join(''); }
  function addFiles(files) {
    var arr = [].slice.call(files).filter(function (f) { return /^image\//.test(f.type) || /\.(jpe?g|png|webp|gif|avif|heic)$/i.test(f.name); });
    if (!arr.length) { MT.toast('Choose a picture file (JPG, PNG or WebP).', 'err'); return; }
    arr.forEach(function (f) { QUEUE.push({ f: f, name: f.name, st: 'wait', msg: 'Waiting' }); });
    paintQ(); if (!busy) pump();
  }
  function pump() {
    var q = QUEUE.filter(function (x) { return x.st === 'wait'; })[0];
    if (!q) { busy = false; MT.loadMedia().then(function () { if (A.cur() === 'images') MT.adm.panel('images'); }); return; }
    busy = true; q.st = 'work'; q.msg = 'Reading the picture'; paintQ();
    var c = cfg();
    P.process(q.f, { auto: c.auto, strength: c.strength }).then(function (r) {
      q.msg = r.method === 'failed' ? 'Face check failed. Keeping it hidden.' : (r.method === 'off' ? 'Saving' : (r.regions.length + (r.regions.length === 1 ? ' face' : ' faces') + ' hidden. Saving')); paintQ();
      var id0 = MT.uid(), pe = c.people;
      return MT.mPut({ id: id0, kind: 'img', blob: r.pub, date: Date.now(), cat: c.cat || null, consent: false, title: q.f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').slice(0, 60) }).then(function (res) {
        var id = (res && res.id) || id0;
        var x = mm(id); x.people = pe; x.createdAt = Date.now();
        x.blur = { method: r.method, regions: r.regions, strength: c.strength, reviewed: false, reason: r.reason || '', at: Date.now() };
        if (c.cat) setCat(id, c.cat);
        var keepOrig = r.method !== 'off' || pe;
        return (keepOrig ? P.orig.put(id, r.orig) : Promise.resolve(false)).then(function (loc) {
          return (keepOrig ? P.orig.putCloud(id, r.orig) : Promise.resolve('none')).then(function (cl) { x.orig = loc && cl === 'cloud' ? 'both' : (cl === 'cloud' ? 'cloud' : (loc ? 'local' : 'none')); });
        }).then(function () { MT.saveS(); return thumbOf(r.pub).then(function (u) { THUMB[id] = u; }); }).then(function () { return id; });
      });
    }).then(function (id) {
      q.st = 'ok'; q.msg = 'Added'; paintQ(); logAct('Added a photo to the library'); MT.flash();
      if (!q.opened && QUEUE.filter(function (z) { return z.st === 'wait'; }).length === 0 && QUEUE.filter(function (z) { return z.st === 'ok'; }).length === 1) { q.opened = true; MT.loadMedia().then(function () { open(id, 'faces'); }); }
      pump();
    }).catch(function (e) {
      q.st = 'bad'; q.msg = (e && e.message) || 'Could not add this picture.'; paintQ(); MT.sfx && MT.sfx('error'); pump();
    });
  }

  /* ---------- the dialog ---------- */
  function dlg() {
    var d = $('#libdlg');
    if (!d) {
      d = document.createElement('dialog'); d.id = 'libdlg'; d.className = 'libdlg'; d.setAttribute('aria-labelledby', 'libdt'); document.body.appendChild(d);
      d.addEventListener('click', function (e) { if (e.target === d) closeDlg(); });
      d.addEventListener('close', function () { openId = null; ED = null; if (A.cur() === 'images') MT.adm.panel('images'); });
      d.addEventListener('click', onDlgClick); d.addEventListener('change', onDlgChange); d.addEventListener('input', onDlgInput);
      d.addEventListener('pointerdown', onStage);
      d.addEventListener('dragover', function (e) { var z = e.target.closest('.dz'); if (z) { e.preventDefault(); z.classList.add('over'); } });
      d.addEventListener('dragleave', function (e) { var z = e.target.closest('.dz'); if (z) z.classList.remove('over'); });
      d.addEventListener('drop', function (e) { var z = e.target.closest('.dz'); if (!z) return; e.preventDefault(); z.classList.remove('over'); if (z.dataset.alt) checkAltered(e.dataTransfer.files[0]); });
    }
    return d;
  }
  function closeDlg() { var d = $('#libdlg'); if (d && d.open) d.close(); }
  function open(id, t) {
    var m = media(id); if (!m) return;
    openId = id; tab = t || 'faces'; AL.report = null; AL.alt = null; ED = null;
    var d = dlg(); paintDlg(); if (!d.open) d.showModal();
    if (tab === 'faces') loadEditor();
  }
  function tabsHtml(m) {
    var T = [['faces', 'Faces'], ['publish', 'Publish'], ['altered', 'Altered version'], ['details', 'Details']];
    return '<div class="lib-tabs" role="tablist">' + T.map(function (t) { return '<button type="button" role="tab" data-lib-tab="' + t[0] + '" aria-selected="' + (tab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>';
  }
  function paintDlg() {
    var d = dlg(), m = media(openId); if (!m) { closeDlg(); return; }
    var body = tab === 'faces' ? facesHtml(m) : tab === 'altered' ? alteredHtml(m) : tab === 'details' ? detailsHtml(m) : publishHtml(m);
    d.innerHTML = '<div class="dlg libbox"><button type="button" class="ibtn x" data-lib-close aria-label="Close">' + ic(A.P.x) + '</button>' +
      '<h2 id="libdt">' + esc(m.title || 'Photo') + '</h2>' + tabsHtml(m) + '<div class="lib-body">' + body + '</div></div>';
    if (tab === 'faces') paintStage();
  }

  /* --- Faces tab --- */
  function facesHtml(m) {
    var x = mm(m.id), b = x.blur, failed = b && b.method === 'failed', hasOrig = !!(ED && ED.canvas);
    var head = failed ? '<div class="lib-alert bad"><b>The face check could not run.</b><p>' + esc(b.reason || 'Face detection is not available on this device.') + ' Nothing has been hidden yet. Choose one:</p>' +
      '<div class="lib-actions"><button type="button" class="btn btn-sm btn-b" data-lib-manual="1">Draw the areas to blur by hand</button><button type="button" class="btn btn-sm btn-ghost" data-lib-keep="1">Keep it hidden for now</button><button type="button" class="btn btn-sm btn-danger" data-lib-override="1">Publish it as it is (I have checked)</button></div></div>' : '';
    var note = b && b.method === 'off' ? '<div class="lib-alert"><p>Automatic hiding was off for this photo. Draw areas to blur, or press Find faces.</p></div>' : '';
    if (!ED) return head + note + '<p class="muted">Loading the original…</p>';
    if (ED.missing) return head + '<div class="lib-alert"><b>The unblurred original is not on this device.</b><p>You can still replace this photo: add the original again from the library. Faces can only be adjusted where the original is kept.</p></div><div class="lib-stage static"><img src="' + esc(MT.urlOf(m)) + '" alt=""></div>' + facesFoot(m);
    return head + note + '<p class="muted" style="margin:0">The mosaic is baked into the file visitors get. Tap a box to show or hide that face. Drag on the picture to add an area.</p>' +
      '<div class="lib-stage" id="libstage"><canvas id="libcv"></canvas><div class="lib-boxes" id="libboxes"></div></div>' +
      '<div class="lib-ctl"><div class="field"><label for="edstr">Blur strength <output id="edstro">' + ED.strength + '</output></label><input type="range" id="edstr" min="1" max="10" value="' + ED.strength + '" data-lib-ed="strength"></div>' +
      '<div class="lib-actions"><button type="button" class="btn btn-sm btn-ghost" data-lib-find="1">Find faces again</button><button type="button" class="btn btn-sm btn-ghost" data-lib-peek="1" aria-pressed="false">Peek at the original</button><button type="button" class="btn btn-sm btn-ghost" data-lib-allcl="1">Show all faces</button></div></div>' +
      '<div id="libregs" class="lib-regs"></div>' + facesFoot(m);
  }
  function facesFoot(m) {
    return '<div class="lib-foot"><button type="button" class="btn btn-b" data-lib-apply="1">' + (ED && ED.missing ? 'Close' : 'Save and confirm faces') + '</button><span class="muted" id="libmsg" role="status"></span></div>';
  }
  function loadEditor() {
    var m = media(openId), id = openId; if (!m) return;
    P.orig.getAny(id).then(function (ob) {
      if (openId !== id) return;
      var b = mm(id).blur;
      if (!ob) { ED = { missing: true }; paintDlg(); return; }
      return P.decode(ob, 1400).then(function (c) {
        if (openId !== id) return;
        ED = { id: id, orig: ob, canvas: c, regions: JSON.parse(JSON.stringify((b && b.regions) || [])), strength: (b && b.strength) || cfg().strength, peek: false };
        paintDlg();
      });
    }).catch(function () { ED = { missing: true }; paintDlg(); });
  }
  var rafP = 0;
  function paintStage() {
    if (!ED || !ED.canvas) return;
    var cv = $('#libcv'); if (!cv) return;
    var src = ED.peek ? ED.canvas : P.blur(ED.canvas, ED.regions, ED.strength), max = 920, k = Math.min(1, max / Math.max(src.width, src.height));
    cv.width = Math.round(src.width * k); cv.height = Math.round(src.height * k);
    cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height);
    var bx = $('#libboxes');
    bx.innerHTML = ED.regions.map(function (r, i) {
      var px = P.regionPx(r, 1000, 1000);
      return '<button type="button" class="lib-box' + (r.off ? ' off' : '') + '" data-lib-box="' + i + '" style="left:' + px.x / 10 + '%;top:' + px.y / 10 + '%;width:' + px.w / 10 + '%;height:' + px.h / 10 + '%" aria-label="Face ' + (i + 1) + ': ' + (r.off ? 'shown' : 'hidden') + '. Tap to switch."><span>' + (i + 1) + '</span></button>';
    }).join('');
    var rg = $('#libregs');
    if (rg) rg.innerHTML = ED.regions.length ? ED.regions.map(function (r, i) {
      return '<div class="lib-reg"><span>Area ' + (i + 1) + '</span><label class="tog"><input type="checkbox" data-lib-reg="' + i + '"' + (r.off ? '' : ' checked') + '><span>' + (r.off ? 'Showing' : 'Hidden') + '</span></label><button type="button" class="ibtn-s danger" data-lib-delreg="' + i + '" aria-label="Remove area ' + (i + 1) + '">' + ic(A.P.trash) + '</button></div>';
    }).join('') : '<p class="muted" style="margin:0">No areas yet.</p>';
  }
  function sched() { cancelAnimationFrame(rafP); rafP = requestAnimationFrame(paintStage); }
  function onStage(e) {
    var st = e.target.closest('#libstage'); if (!st || !ED || !ED.canvas || e.target.closest('.lib-box')) return;
    e.preventDefault();
    var r = st.getBoundingClientRect(), x0 = (e.clientX - r.left) / r.width, y0 = (e.clientY - r.top) / r.height, cur = null;
    var mv = function (ev) {
      var x1 = (ev.clientX - r.left) / r.width, y1 = (ev.clientY - r.top) / r.height;
      cur = { x: Math.max(0, Math.min(x0, x1)), y: Math.max(0, Math.min(y0, y1)), w: Math.abs(x1 - x0), h: Math.abs(y1 - y0) };
      var gh = $('#libghost'); if (!gh) { gh = document.createElement('div'); gh.id = 'libghost'; gh.className = 'lib-ghost'; st.appendChild(gh); }
      gh.style.cssText = 'left:' + cur.x * 100 + '%;top:' + cur.y * 100 + '%;width:' + cur.w * 100 + '%;height:' + cur.h * 100 + '%';
    };
    var up = function () {
      window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up);
      var gh = $('#libghost'); if (gh) gh.remove();
      if (cur && cur.w > 0.015 && cur.h > 0.015) {
        /* the stored box is padded by 30% when drawn, so a hand-drawn area is shrunk to match what the admin outlined */
        var k = 1 / (1 + 2 * P.PAD), cx = cur.x + cur.w / 2, cy = cur.y + cur.h / 2, w = cur.w * k, h = cur.h * k;
        ED.regions.push({ x: Math.max(0, cx - w / 2), y: Math.max(0, cy - h / 2), w: w, h: h, hand: true }); sched();
      }
    };
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  }

  /* --- Publish tab --- */
  function placeBtns(m) {
    var pr = MT.get('programmes') || [], pl = MT.get('pillars') || [];
    return '<div class="lib-actions"><button type="button" class="btn btn-sm btn-ghost" data-lib-use="hero">Home page photo</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-lib-use="slide">Add to home slider</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-lib-use="donate">Donation banner</button>' +
      '<button type="button" class="btn btn-sm btn-ghost" data-lib-use="logo">Logo</button></div>' +
      '<div class="row2"><div class="field"><label for="libprog">Photo for a programme card</label><select class="in" id="libprog" data-lib-usesel="programmes"><option value="">Choose…</option>' + pr.map(function (p, i) { return '<option value="' + i + '">' + esc(p.t || 'Programme ' + (i + 1)) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="libpil">Photo for a “What we do” card</label><select class="in" id="libpil" data-lib-usesel="pillars"><option value="">Choose…</option>' + pl.map(function (p, i) { return '<option value="' + i + '">' + esc(p.t || 'Card ' + (i + 1)) + '</option>'; }).join('') + '</select></div></div>';
  }
  function publishHtml(m) {
    var x = mm(m.id), b = x.blur, pe = people(m), locked = pe && b && b.method === 'failed' && !b.override && !b.reviewed, c = x.consent || {};
    return '<div class="lib-pub"><div class="lib-pub-img"><img src="' + esc(MT.urlOf(m)) + '" alt="' + esc(m.desc || '') + '"><span class="lib-chip ' + state(m).cls + '">' + esc(state(m).chip) + '</span></div><div class="lib-pub-f">' +
      '<label class="tog"><input type="checkbox" data-lib-people="1"' + (pe ? ' checked' : '') + (MT.CONSENT_CATS.indexOf(m.cat) >= 0 ? ' disabled' : '') + '><span><b>This photo shows people</b><small>' + (MT.CONSENT_CATS.indexOf(m.cat) >= 0 ? 'Always on for a children’s gallery.' : 'Hidden from visitors until consent is confirmed.') + '</small></span></label>' +
      (pe ? '<div class="lib-consent' + (m.consent ? ' on' : '') + '"><label class="tog"><input type="checkbox" data-lib-consent="1"' + (m.consent ? ' checked' : '') + (locked ? ' disabled' : '') + '><span><b>I hold written consent</b><small>' + (locked ? 'Finish the face step first (Faces tab).' : 'From the person and their parent or guardian. Untick at any time to hide the photo again.') + '</small></span></label>' +
        '<div class="row2"><div class="field"><label for="lcr">Consent reference (form number or name)</label><input class="in" id="lcr" data-lib-cf="ref" value="' + esc(c.ref || '') + '" placeholder="e.g. Form 2026-014"></div><div class="field"><label for="lce">Valid until</label><input class="in" id="lce" type="date" data-lib-cf="expires" value="' + esc(c.expires || '') + '"></div></div>' +
        (c.at ? '<small class="muted">Consent recorded ' + esc(new Date(c.at).toLocaleDateString('en-KE', { day: 'numeric', month: 'short', year: 'numeric' })) + '.</small>' : '') + '</div>' : '') +
      '<div class="field"><label for="lcd">Description for screen readers</label><div class="lib-inline"><input class="in" id="lcd" data-lib-desc="1" value="' + esc(m.desc || '') + '" placeholder="Describe what the photo shows"><button type="button" class="btn btn-sm btn-ghost" data-lib-suggest="1">Suggest</button></div></div>' +
      '<div class="field"><label for="lcc">Gallery</label><select class="in" id="lcc" data-lib-cat="1"><option value="">Not in the gallery</option>' + MT.CATS.map(function (k) { return '<option value="' + k[0] + '"' + (m.cat === k[0] ? ' selected' : '') + '>' + esc(k[1]) + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><span class="lbl">Use on the site</span>' + placeBtns(m) + '</div>' +
      (usedOn(m).length ? '<p class="muted" style="margin:0">Now used in: ' + esc(usedOn(m).join(', ')) + '.</p>' : '') + '</div></div>';
  }

  /* --- Altered version tab --- */
  function alteredHtml(m) {
    var x = mm(m.id), pr = P.PROMPTS.filter(function (p) { return p.group === AL.group; }), th = Object.assign({}, P.THRESH, AL.th), r = AL.report;
    if (x.pair && x.pair.of) { var o = media(x.pair.of); return '<p class="muted">This is an altered copy.</p><div class="lib-pair"><figure><img src="' + esc(o ? MT.urlOf(o) : '') + '" alt=""><figcaption>Original (faces hidden)</figcaption></figure><figure><img src="' + esc(MT.urlOf(m)) + '" alt=""><figcaption>Altered</figcaption></figure></div><div class="lib-actions"><button type="button" class="btn btn-sm btn-ghost" data-lib-go="' + esc(x.pair.of) + '|altered">Open the original</button></div>'; }
    var pair = x.pair && x.pair.alt && media(x.pair.alt) ? '<div class="lib-alert ok"><b>An altered copy is saved with this photo.</b><div class="lib-pair"><figure><img src="' + esc(MT.urlOf(m)) + '" alt=""><figcaption>Original (faces hidden)</figcaption></figure><figure><img src="' + esc(MT.urlOf(media(x.pair.alt))) + '" alt=""><figcaption>Altered</figcaption></figure></div><button type="button" class="btn btn-sm btn-ghost" data-lib-go="' + esc(x.pair.alt) + '|publish">Open the altered copy</button></div>' : '';
    var prompt = P.buildPrompt(AL.style, AL.retain);
    return pair + '<ol class="lib-steps"><li><b>Pick a style</b><div class="chips" role="group" aria-label="Style group">' + P.GROUPS.map(function (g, i) { return '<button type="button" data-lib-ag="' + i + '" aria-pressed="' + (AL.group === i) + '">' + esc(g) + '</button>'; }).join('') + '</div>' +
      '<div class="chips lib-styles" role="group" aria-label="Style">' + pr.map(function (p) { return '<button type="button" data-lib-as="' + p.id + '" aria-pressed="' + (AL.style === p.id) + '">' + esc(p.name) + '</button>'; }).join('') + '</div></li>' +
      '<li><b>Tell the tool what to keep</b><div class="lib-retain">' + P.RETAIN.map(function (k) { return '<label class="tog"><input type="checkbox" data-lib-retain="' + k[0] + '"' + (AL.retain.indexOf(k[0]) >= 0 ? ' checked' : '') + '><span>' + esc(k[1]) + '</span></label>'; }).join('') + '</div></li>' +
      '<li><b>Copy the prompt and take it, with the picture, to an outside image tool</b><textarea class="in lib-prompt" id="libprompt" rows="7" readonly>' + esc(prompt) + '</textarea>' +
      '<div class="lib-actions"><button type="button" class="btn btn-sm btn-b" data-lib-copy="1">Copy the prompt</button><button type="button" class="btn btn-sm btn-ghost" data-lib-dl="safe">Download the picture with faces hidden</button><button type="button" class="btn btn-sm btn-ghost" data-lib-dl="orig">Download the original</button></div>' +
      '<p class="muted lib-warn">Safer: use the picture with faces hidden, so the outside tool never sees the real faces. If you give the tool the original, its provider receives the real photo of the person. Ask the organisation’s own professionals before you do that.</p></li>' +
      '<li><b>Bring the altered picture back here</b><label class="dz small" data-alt="1" for="libaltf" tabindex="0"><b>Drop the altered picture</b><span>or tap to choose it</span></label><input type="file" id="libaltf" accept="image/*" hidden data-lib-altfile="1"></li></ol>' +
      (AL.alt ? '<div class="lib-compare"><div class="lib-pair"><figure><img src="' + esc(MT.urlOf(m)) + '" alt=""><figcaption>Original (faces hidden)</figcaption></figure><figure><img src="' + esc(AL.alt.url) + '" alt=""><figcaption>Altered, as returned</figcaption></figure></div>' + (r ? reportHtml(r, th) : '<p class="muted">Checking the pixels…</p>') + '</div>' : '');
  }
  function reportHtml(r, th) {
    function row(ok, t, d) { return '<li class="' + (ok ? 'ok' : 'bad') + '"><i>' + (ok ? '✓' : '!') + '</i><div><b>' + esc(t) + '</b><small>' + esc(d) + '</small></div></li>'; }
    var faceOk = r.faces.every(function (f) { return f.pass; });
    var save = r.verdict === 'ok' ? '<button type="button" class="btn btn-b" data-lib-savealt="ok">Save to the library</button>' :
      '<button type="button" class="btn btn-sm btn-danger" data-lib-savealt="override">Save anyway (I have looked at it)</button>';
    return '<ul class="lib-checks">' + row(r.intended.pass, 'It is the intended picture', 'Match with the original: ' + Math.round(r.intended.score * 100) + '% (needs ' + Math.round(r.th.keep * 100) + '%)') +
      row(r.altered.pass, 'It has been altered', r.altered.pass ? 'Differs from the original' : 'Nearly identical to the original') +
      row(faceOk, r.faces.length ? 'Faces are no longer the same' : 'Faces not compared', r.faces.length ? r.faces.map(function (f, i) { return 'face ' + (i + 1) + ': ' + Math.round(f.ncc * 100) + '% similar'; }).join(', ') + ' (must be under ' + Math.round(r.th.face * 100) + '%)' : 'No faces were marked on the original.') + '</ul>' +
      (r.notes.length ? '<ul class="lib-notes">' + r.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '') +
      '<details class="lib-th"><summary>Adjust the thresholds</summary><div class="row2"><div class="field"><label>Needs at least this much of the original <output>' + Math.round(th.keep * 100) + '%</output></label><input type="range" min="20" max="80" value="' + Math.round(th.keep * 100) + '" data-lib-th="keep"></div>' +
      '<div class="field"><label>Faces must be less similar than <output>' + Math.round(th.face * 100) + '%</output></label><input type="range" min="50" max="99" value="' + Math.round(th.face * 100) + '" data-lib-th="face"></div></div></details>' +
      '<div class="lib-foot">' + save + '<span class="muted" id="libmsg" role="status"></span></div>';
  }
  function checkAltered(file) {
    if (!file) return; var m = media(openId); if (!m) return;
    AL.alt = { url: URL.createObjectURL(file), file: file }; AL.report = null; paintDlg();
    P.orig.getAny(openId).then(function (ob) {
      var regs = ((mm(openId).blur || {}).regions || []);
      return P.compare(ob || file, file, ob ? regs : [], AL.th).then(function (r) {
        if (!ob) r.notes.unshift('The unblurred original is not on this device, so faces could not be compared.');
        AL.report = r; paintDlg();
      });
    }).catch(function (e) {
      AL.report = { intended: { pass: false, score: 0 }, altered: { pass: true }, faces: [], notes: ['The check could not run: ' + ((e && e.message) || 'unknown error') + '. You can still look at the picture and save it with the override button.'], verdict: 'stop', th: Object.assign({}, P.THRESH, AL.th) }; paintDlg();
    });
  }
  function saveAltered(override) {
    var m = media(openId), x = mm(openId); if (!m || !AL.alt) return;
    var msg = $('#libmsg'); if (msg) msg.textContent = 'Saving…';
    MT.shrink(AL.alt.file, 1800, 'image/jpeg').then(function (b) {
      var id0 = MT.uid();
      return MT.mPut({ id: id0, kind: 'img', blob: b, date: Date.now(), cat: m.cat || null, consent: false, title: ((m.title || 'Photo') + ' (altered)').slice(0, 60) }).then(function (res) {
        var id = (res && res.id) || id0, y = mm(id);
        y.people = x.people; y.pair = { of: m.id }; y.createdAt = Date.now(); y.orig = 'none';
        y.altered = { prompt: AL.style, verdict: AL.report ? AL.report.verdict : 'unchecked', override: !!override, retain: AL.retain.slice() };
        x.pair = { alt: id }; if (m.cat) setCat(id, m.cat);
        MT.saveS(); logAct('Saved an altered copy' + (override ? ' (admin override)' : ''));
        return thumbOf(b).then(function (u) { THUMB[id] = u; return id; });
      });
    }).then(function (id) { return MT.loadMedia().then(function () { MT.toast('Altered copy saved with its original', 'ok'); open(id, 'publish'); }); })
      .catch(function (e) { if (msg) msg.textContent = 'Could not save: ' + ((e && e.message) || 'try again') + '. Your picture is still here.'; MT.sfx && MT.sfx('error'); });
  }

  /* --- Details tab --- */
  function detailsHtml(m) {
    var x = mm(m.id), where = { local: 'On this device only', cloud: 'In the private bucket only', both: 'On this device and in the private bucket', none: 'Not kept' }[x.orig || 'none'];
    return '<dl class="lib-dl"><div><dt>File</dt><dd>' + esc(m.mime || 'image') + '</dd></div><div><dt>Unblurred original</dt><dd>' + esc(where) + '. Never shown to visitors.</dd></div>' +
      '<div><dt>Face check</dt><dd>' + esc(x.blur ? ({ native: 'Browser detector', model: 'Bundled model', manual: 'Drawn by hand', off: 'Switched off', failed: 'Failed' }[x.blur.method] || x.blur.method) + (x.blur.override ? ' (published by override)' : '') : 'Not run') + '</dd></div>' +
      '<div><dt>Added</dt><dd>' + esc(new Date(m.date || Date.now()).toLocaleString('en-KE')) + '</dd></div></dl>' +
      '<div class="lib-actions"><a class="btn btn-sm btn-ghost" href="' + esc(MT.urlOf(m)) + '" download="photo.jpg">Download the public file</a>' +
      (x.orig && x.orig !== 'none' ? '<button type="button" class="btn btn-sm btn-ghost" data-lib-dl="orig">Download the original</button><button type="button" class="btn btn-sm btn-danger" data-lib-delorig="1">Delete the original</button>' : '') +
      '<button type="button" class="btn btn-sm btn-danger" data-lib-trash="' + esc(m.id) + '">Move to the trash</button></div><p class="muted">The trash keeps a photo for 30 days. It is hidden from visitors straight away.</p>';
  }

  /* ---------- actions ---------- */
  function saveRegions(markReviewed, method) {
    var id = openId, m = media(id), msg = $('#libmsg'); if (!ED || !ED.orig) return Promise.resolve();
    if (msg) msg.textContent = 'Saving…';
    return P.render(ED.orig, ED.regions, ED.strength).then(function (blob) {
      var oldPath = m.path; m.blob = blob;
      return MT.mPut(m).then(function () {
        if (window.MTDB && MTDB.on && oldPath && oldPath !== m.path) MTDB.removeFile(oldPath).catch(function () {});
        var x = mm(id), b = x.blur || {};
        x.blur = { method: method || (ED.regions.some(function (r) { return r.hand; }) && b.method !== 'model' && b.method !== 'native' ? 'manual' : (b.method === 'failed' || b.method === 'off' ? 'manual' : b.method)), regions: ED.regions, strength: ED.strength, reviewed: !!markReviewed, override: b.override, at: Date.now() };
        MT.saveS(); logAct('Face protection saved on a photo'); return thumbOf(blob).then(function (u) { THUMB[id] = u; return MT.loadMedia(); });
      });
    }).then(function () { MT.toast('Saved. The mosaic is part of the file visitors get.', 'ok'); }, function (e) { if (msg) msg.textContent = 'Could not save: ' + ((e && e.message) || 'try again'); MT.sfx && MT.sfx('error'); throw e; });
  }
  function setConsent(id, on) {
    var m = media(id); if (!m) return; var x = mm(id); x.consent = x.consent || {};
    if (on) x.consent.at = Date.now(); m.consent = on;
    MT.mPut(m).then(function () { MT.saveS(); logAct((on ? 'Consent confirmed' : 'Consent withdrawn') + ' for a photo'); MT.flash(); paintDlg(); });
  }
  function use(kind, i) {
    var s = S(), m = media(openId), id = m.id;
    if (kind === 'hero' || kind === 'slide') { if (A.hero) A.hero.add(id, kind === 'hero'); else { s.slots.hero = id; MT.saveS(); } }
    else if (kind === 'donate' || kind === 'logo') { s.slots[kind] = id; if (kind === 'logo') mm(id).people = false; MT.saveS(); }
    else if (kind === 'programmes' || kind === 'pillars') { MT.setItemImg(kind, +i, id); }
    MT.applyColors(); MT.renderSite && 0; logAct('Placed a photo on the site'); MT.toast('Placed on the site', 'ok');
    if (people(m) && !m.consent) MT.toast('It stays hidden until consent is confirmed.', 'err');
    paintDlg();
  }
  function trash(id) { var x = mm(id); x.trashed = Date.now(); MT.saveS(); logAct('Moved a photo to the trash'); closeDlg(); MT.toast('In the trash for 30 days', 'ok'); }
  function restore(id) { var x = mm(id); delete x.trashed; MT.saveS(); logAct('Restored a photo from the trash'); MT.adm.panel('images'); MT.toast('Restored', 'ok'); }
  function purgeOld() {
    var cut = Date.now() - 30 * 864e5;
    imgs().filter(function (m) { var t = mm(m.id).trashed; return t && t < cut; }).forEach(function (m) { MT.mDel(m.id).then(function () { P.orig.del(m.id); if (window.MTDB && MTDB.on) MTDB.removeOriginal(m.id).catch(function () {}); delete mmAll()[m.id]; MT.saveS(); }); });
  }
  function suggest(m) {
    var b = mm(m.id).blur, n = b ? nBlurred(b) : 0;
    return (people(m) ? (n ? 'A photo of ' + (n === 1 ? 'one person' : n + ' people') + ' with faces hidden' : 'A photo of people') : 'A photo') + (m.cat ? ' (' + MT.labelOf(m.cat).toLowerCase() + ')' : '') + '. Add what is happening.';
  }
  function dl(blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); }

  /* ---------- events ---------- */
  function onDlgClick(e) {
    var b = e.target.closest('button, a'); if (!b) return; var m = media(openId), d;
    if (b.hasAttribute('data-lib-close')) closeDlg();
    else if (b.dataset.libTab) { tab = b.dataset.libTab; paintDlg(); if (tab === 'faces' && !ED) loadEditor(); }
    else if (b.dataset.libGo) { var q = b.dataset.libGo.split('|'); open(q[0], q[1]); }
    else if (b.dataset.libBox !== undefined) { var r = ED.regions[+b.dataset.libBox]; r.off = !r.off; sched(); }
    else if (b.dataset.libDelreg !== undefined) { ED.regions.splice(+b.dataset.libDelreg, 1); sched(); }
    else if (b.dataset.libAllcl) { ED.regions.forEach(function (r) { r.off = true; }); sched(); MT.toast('All areas are now showing. Save to apply.', 'ok'); }
    else if (b.dataset.libPeek) { ED.peek = !ED.peek; b.setAttribute('aria-pressed', ED.peek); b.textContent = ED.peek ? 'Back to what visitors see' : 'Peek at the original'; sched(); }
    else if (b.dataset.libFind) {
      b.disabled = true; b.textContent = 'Looking…';
      P.detect(ED.canvas).then(function (r) { ED.regions = r.faces; sched(); MT.toast(r.faces.length ? r.faces.length + ' found' : 'No faces found. Draw areas by hand if there are faces.', r.faces.length ? 'ok' : 'err'); }, function (er) { MT.toast('Face detection is not available: ' + er.message + ' Draw the areas by hand.', 'err'); }).then(function () { b.disabled = false; b.textContent = 'Find faces again'; });
    }
    else if (b.dataset.libApply) { if (ED && ED.missing) { closeDlg(); return; } saveRegions(true).then(function () { tab = 'publish'; paintDlg(); }, function () {}); }
    else if (b.dataset.libManual) { var x = mm(openId); x.blur = Object.assign({}, x.blur, { method: 'manual', regions: x.blur.regions || [], reviewed: false }); MT.saveS(); MT.toast('Drag on the picture to mark each face, then save.', 'ok'); loadEditor(); }
    else if (b.dataset.libKeep) { MT.toast('Kept hidden. It will not show until you protect it.', 'ok'); closeDlg(); }
    else if (b.dataset.libOverride) {
      if (!confirm('Publish this photo without face protection? Do this only if you have looked at it and it is safe to show.')) return;
      var y = mm(openId); y.blur = Object.assign({}, y.blur, { override: true, reviewed: true }); MT.saveS(); logAct('Face check overridden on a photo'); paintDlg();
    }
    else if (b.dataset.libUse) use(b.dataset.libUse);
    else if (b.dataset.libSuggest) { var inp = $('#lcd'); inp.value = suggest(m); inp.dispatchEvent(new Event('input', { bubbles: true })); }
    else if (b.dataset.libAg !== undefined) { AL.group = +b.dataset.libAg; AL.style = P.PROMPTS.filter(function (p) { return p.group === AL.group; })[0].id; paintDlg(); }
    else if (b.dataset.libAs) { AL.style = b.dataset.libAs; paintDlg(); }
    else if (b.dataset.libCopy) { var t = $('#libprompt'); MT.copy ? MT.copy(t.value) : (navigator.clipboard && navigator.clipboard.writeText(t.value)); MT.toast('Prompt copied', 'ok'); }
    else if (b.dataset.libDl) {
      if (b.dataset.libDl === 'safe') fetch(MT.urlOf(m)).then(function (r) { return r.blob(); }).then(function (bl) { dl(bl, 'faces-hidden.jpg'); });
      else P.orig.getAny(openId).then(function (ob) { if (ob) { if (confirm('This is the picture with the real faces. Take it to an outside tool only if the organisation’s professionals have agreed. Continue?')) dl(ob, 'original.jpg'); } else MT.toast('The original is not on this device.', 'err'); });
    }
    else if (b.dataset.libSavealt) { if (b.dataset.libSavealt === 'override' && !confirm('Save this altered picture even though a check did not pass?')) return; saveAltered(b.dataset.libSavealt === 'override'); }
    else if (b.dataset.libTrash) trash(b.dataset.libTrash);
    else if (b.dataset.libDelorig) { if (confirm('Delete the unblurred original? Faces can then no longer be un-hidden.')) { P.orig.del(openId); if (window.MTDB && MTDB.on) MTDB.removeOriginal(openId).catch(function () {}); mm(openId).orig = 'none'; MT.saveS(); paintDlg(); } }
  }
  function onDlgChange(e) {
    var el = e.target, m = media(openId);
    if (el.dataset.libReg !== undefined) { ED.regions[+el.dataset.libReg].off = !el.checked; sched(); paintStage(); }
    else if (el.dataset.libPeople) { var x = mm(openId); x.people = el.checked; MT.saveS(); paintDlg(); }
    else if (el.dataset.libConsent) setConsent(openId, el.checked);
    else if (el.dataset.libCat) { setCat(openId, el.value); MT.mPut(m).then(function () { MT.saveS(); MT.toast('Saved', 'ok'); paintDlg(); }); }
    else if (el.dataset.libRetain) { AL.retain = $$('#libdlg [data-lib-retain]').filter(function (c) { return c.checked; }).map(function (c) { return c.dataset.libRetain; }); var pt = $('#libprompt'); if (pt) pt.value = P.buildPrompt(AL.style, AL.retain); }
    else if (el.dataset.libUsesel && el.value !== '') use(el.dataset.libUsesel, el.value);
    else if (el.dataset.libAltfile && el.files[0]) checkAltered(el.files[0]);
    else if (el.dataset.libTh) { AL.th[el.dataset.libTh] = el.value / 100; if (AL.alt) checkAltered(AL.alt.file); }
  }
  function onDlgInput(e) {
    var el = e.target, m = media(openId);
    if (el.dataset.libEd === 'strength') { ED.strength = +el.value; $('#edstro').textContent = el.value; sched(); }
    else if (el.dataset.libDesc) { m.desc = el.value; clearTimeout(onDlgInput.t); onDlgInput.t = setTimeout(function () { MT.mPut(m).then(MT.flash); }, 500); }
    else if (el.dataset.libCf) { var x = mm(openId); x.consent = x.consent || {}; x.consent[el.dataset.libCf] = el.value; MT.saveS(); }
    else if (el.dataset.libTh) { var o = el.parentNode.querySelector('output'); if (o) o.textContent = el.value + '%'; }
  }
  function wire() {
    if (wired) return; var Pn = $('#apanel'); if (!Pn) return; wired = true;
    Pn.addEventListener('click', function (e) {
      if (A.cur() !== 'images') return;
      var b = e.target.closest('button, label'); if (!b) return;
      if (b.dataset.libFilter) { filter = b.dataset.libFilter; MT.adm.panel('images'); }
      else if (b.dataset.libGo) { var q = b.dataset.libGo.split('|'); if (q[1] === 'restore') restore(q[0]); else open(q[0], q[1]); }
      else if (b.dataset.libPick) { MT.toast('Open a photo below and choose “Use on the site”.', 'ok'); }
      else if (b.dataset.libCam) $('#libcam').click();
    });
    Pn.addEventListener('change', function (e) {
      if (A.cur() !== 'images') return; var el = e.target;
      if (el.id === 'libfile' || el.id === 'libcam') { addFiles(el.files); el.value = ''; }
      else if (el.dataset.libCfg) { var k = el.dataset.libCfg; setCfg(k, el.type === 'checkbox' ? el.checked : (k === 'strength' ? +el.value : el.value)); }
    });
    Pn.addEventListener('input', function (e) { if (A.cur() === 'images' && e.target.id === 'libstr') { $('#libstro').textContent = e.target.value; setCfg('strength', +e.target.value); } });
    Pn.addEventListener('dragover', function (e) { var z = e.target.closest('#libdz'); if (z) { e.preventDefault(); z.classList.add('over'); } });
    Pn.addEventListener('dragleave', function (e) { var z = e.target.closest('#libdz'); if (z) z.classList.remove('over'); });
    Pn.addEventListener('drop', function (e) { var z = e.target.closest('#libdz'); if (!z) return; e.preventDefault(); e.stopPropagation(); z.classList.remove('over'); addFiles(e.dataTransfer.files); }, true);
    Pn.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.id === 'libdz') { e.preventDefault(); $('#libfile').click(); } });
  }

  A.override('images', {
    sub: 'Add a photo, protect faces, confirm consent, use it on the site.',
    html: html,
    after: function () { wire(); purgeOld(); paintQ(); }
  });
  /* the public API other modules use */
  A.lib = { openId: function () { return openId; }, open: open, mm: mm, state: state, usedOn: usedOn, nBlurred: nBlurred, thumb: thumb, imgs: imgs, setCat: setCat };
  MT.on('admin:panel', function (t) { if (t === 'images') wire(); });
})();
