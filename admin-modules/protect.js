/* Miale ya Tumaini · admin-modules/protect.js
   IDENTITY PROTECTION ENGINE (admin only; nothing here runs for visitors).
   Two separate systems, both able to fail without ever blocking a picture from reaching the site (the UI offers a manual path):

   A. Automatic face blur. Finds faces on the device, then bakes a mosaic into the pixels. The public file IS the processed file.
      Detection order: the browser's own FaceDetector (where it exists), then the bundled model in vendor/ (face-api + tiny detector,
      MIT licence, nothing loaded from outside), then nothing (the admin draws areas by hand).
   B. Altered-image check. The admin takes a suggested prompt to an outside image tool and brings the altered picture back.
      We compare the two pictures' pixels: (1) it is still the intended picture, (2) it really has been altered, faces included.

   Regions are always stored normalised: { x, y, w, h } as fractions of the picture, plus off:true when the admin has un-blurred one.
   Public API: window.MT.protect */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var P = {};

  /* ---------- small helpers ---------- */
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function canvasOf(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function decode(blob, maxSide) {
    var ld = window.createImageBitmap ? createImageBitmap(blob, { imageOrientation: 'from-image' }).catch(function () { return null; }) : Promise.resolve(null);
    return ld.then(function (bmp) {
      if (bmp) return bmp;
      return new Promise(function (res, rej) {
        var u = URL.createObjectURL(blob), im = new Image();
        im.onload = function () { URL.revokeObjectURL(u); res(im); };
        im.onerror = function () { URL.revokeObjectURL(u); rej(new Error('This file could not be read as a picture.')); };
        im.src = u;
      });
    }).then(function (src) {
      var w = src.width || src.naturalWidth, h = src.height || src.naturalHeight, k = maxSide ? Math.min(1, maxSide / Math.max(w, h)) : 1;
      var c = canvasOf(w * k, h * k), x = c.getContext('2d', { willReadFrequently: true });
      x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
      if (src.close) src.close();
      return c;
    });
  }
  function toBlob(canvas, type, q) { return new Promise(function (res) { canvas.toBlob(function (b) { res(b); }, type || 'image/jpeg', q == null ? 0.92 : q); }); }
  P.decode = decode; P.toBlob = toBlob;

  /* ---------- A1. face detection ---------- */
  var modelP = null;
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = function () { rej(new Error('Could not load ' + src)); };
      document.head.appendChild(s);
    });
  }
  function loadModel() {
    if (modelP) return modelP;
    modelP = (window.faceapi ? Promise.resolve() : loadScript('vendor/face-api.js')).then(function () {
      return window.faceapi.nets.tinyFaceDetector.loadFromUri('vendor/face-models');
    }).catch(function (e) { modelP = null; throw e; });
    return modelP;
  }
  /* returns { faces: [{x,y,w,h}], method: 'native'|'model' }, or rejects when no detector works (caller offers the manual path) */
  P.detect = function (canvas) {
    var W = canvas.width, H = canvas.height;
    function norm(b) { return { x: clamp(b.x / W, 0, 1), y: clamp(b.y / H, 0, 1), w: clamp(b.width / W, 0, 1), h: clamp(b.height / H, 0, 1) }; }
    var native = (function () {
      if (!('FaceDetector' in window) || P.forceNoNative) return Promise.reject(new Error('no native'));
      try { return new window.FaceDetector({ fastMode: false, maxDetectedFaces: 30 }).detect(canvas).then(function (r) { return { faces: r.map(function (f) { return norm(f.boundingBox); }), method: 'native' }; }); }
      catch (e) { return Promise.reject(e); }
    })();
    return native.catch(function () {
      if (P.forceNoModel) throw new Error('Face detection is switched off for this test.');
      return loadModel().then(function () {
        var fa = window.faceapi;
        /* two passes so small faces in group photos are less likely to be missed */
        return fa.detectAllFaces(canvas, new fa.TinyFaceDetectorOptions({ inputSize: 608, scoreThreshold: 0.35 })).then(function (a) {
          if (a.length) return a;
          return fa.detectAllFaces(canvas, new fa.TinyFaceDetectorOptions({ inputSize: 416, scoreThreshold: 0.25 }));
        });
      }).then(function (d) { return { faces: d.map(function (x) { return norm({ x: x.box.x, y: x.box.y, width: x.box.width, height: x.box.height }); }), method: 'model' }; });
    });
  };

  /* ---------- A2. blur baked into the pixels ---------- */
  /* strength 1..10: more strength = bigger blocks = less recognisable. Blocks are averages, so the original cannot be recovered from the file. */
  function mosaic(ctx, x, y, w, h, block) {
    var id = ctx.getImageData(x, y, w, h), d = id.data, bx, by, i, j, n, r, g, b, yy, xx, p;
    for (by = 0; by < h; by += block) for (bx = 0; bx < w; bx += block) {
      r = g = b = n = 0;
      for (yy = by; yy < Math.min(h, by + block); yy++) for (xx = bx; xx < Math.min(w, bx + block); xx++) { p = (yy * w + xx) * 4; r += d[p]; g += d[p + 1]; b += d[p + 2]; n++; }
      r = r / n; g = g / n; b = b / n;
      for (yy = by; yy < Math.min(h, by + block); yy++) for (xx = bx; xx < Math.min(w, bx + block); xx++) { p = (yy * w + xx) * 4; d[p] = r; d[p + 1] = g; d[p + 2] = b; }
    }
    ctx.putImageData(id, x, y);
  }
  P.PAD = 0.3;   /* the box a detector gives is tight; blur 30% wider on every side */
  P.regionPx = function (r, W, H) {
    var pw = r.w * W * P.PAD, ph = r.h * H * P.PAD;
    var x = clamp(Math.floor(r.x * W - pw), 0, W - 1), y = clamp(Math.floor(r.y * H - ph), 0, H - 1);
    return { x: x, y: y, w: clamp(Math.ceil(r.w * W + 2 * pw), 1, W - x), h: clamp(Math.ceil(r.h * H + 2 * ph), 1, H - y) };
  };
  /* canvas in, canvas out (a copy). regions with off:true are left alone. */
  P.blur = function (src, regions, strength) {
    var out = canvasOf(src.width, src.height), ctx = out.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(src, 0, 0);
    (regions || []).forEach(function (r) {
      if (r.off) return;
      var px = P.regionPx(r, out.width, out.height), blocks = clamp(13 - (strength || 6), 3, 12);
      mosaic(ctx, px.x, px.y, px.w, px.h, Math.max(3, Math.ceil(Math.max(px.w, px.h) / blocks)));
    });
    return out;
  };
  /* from a stored original blob and the current regions, make the public file */
  P.render = function (origBlob, regions, strength, maxSide) {
    return decode(origBlob, maxSide || 1800).then(function (c) { return toBlob(P.blur(c, regions, strength), 'image/jpeg', 0.92); });
  };
  /* one call for a fresh upload: decode, shrink, detect, blur. Never rejects: a failure comes back as method 'failed' with a reason. */
  P.process = function (file, opt) {
    opt = opt || {};
    return decode(file, opt.max || 1800).then(function (c) {
      return toBlob(c, 'image/jpeg', 0.92).then(function (origBlob) {
        var base = { orig: origBlob, w: c.width, h: c.height };
        if (opt.auto === false) return Object.assign(base, { pub: origBlob, regions: [], method: 'off', reason: '' });
        return P.detect(c).then(function (d) {
          var regs = d.faces;
          return toBlob(P.blur(c, regs, opt.strength || 6), 'image/jpeg', 0.92).then(function (pub) { return Object.assign(base, { pub: pub, regions: regs, method: d.method, reason: '' }); });
        }, function (err) {
          /* detection failed: do NOT publish an unprotected picture as if it had been checked. The caller keeps it hidden until the admin chooses. */
          return Object.assign(base, { pub: origBlob, regions: [], method: 'failed', reason: (err && err.message) || 'Face detection is not available here.' });
        });
      });
    });
  };

  /* ---------- the originals (never public) ---------- */
  var odb = null;
  function openO() {
    if (odb) return Promise.resolve(odb);
    return new Promise(function (res) {
      try { var r = indexedDB.open('miale-originals', 1); r.onupgradeneeded = function () { r.result.createObjectStore('o', { keyPath: 'id' }); }; r.onsuccess = function () { odb = r.result; res(odb); }; r.onerror = function () { res(null); }; } catch (e) { res(null); }
    });
  }
  P.orig = {
    put: function (id, blob) { return openO().then(function (d) { return new Promise(function (res) { if (!d) return res(false); var tx = d.transaction('o', 'readwrite'); tx.objectStore('o').put({ id: String(id), blob: blob, t: Date.now() }); tx.oncomplete = function () { res(true); }; tx.onerror = function () { res(false); }; }); }); },
    get: function (id) { return openO().then(function (d) { return new Promise(function (res) { if (!d) return res(null); var q = d.transaction('o').objectStore('o').get(String(id)); q.onsuccess = function () { res(q.result ? q.result.blob : null); }; q.onerror = function () { res(null); }; }); }); },
    del: function (id) { return openO().then(function (d) { return new Promise(function (res) { if (!d) return res(); var tx = d.transaction('o', 'readwrite'); tx.objectStore('o').delete(String(id)); tx.oncomplete = res; tx.onerror = res; }); }); },
    /* private bucket (admin accounts only). Returns 'cloud' or 'none'. */
    putCloud: function (id, blob) { return (window.MTDB && MTDB.on && MTDB.uploadOriginal) ? MTDB.uploadOriginal(id, blob).then(function () { return 'cloud'; }, function () { return 'none'; }) : Promise.resolve('none'); },
    getAny: function (id) {
      return P.orig.get(id).then(function (b) {
        if (b) return b;
        if (window.MTDB && MTDB.on && MTDB.downloadOriginal) return MTDB.downloadOriginal(id).catch(function () { return null; });
        return null;
      });
    }
  };

  /* ---------- B. altered-image check ---------- */
  P.THRESH = { keep: 0.45, face: 0.9, same: 0.985 };
  function sig(canvas, n) {
    var c = canvasOf(n, n), x = c.getContext('2d', { willReadFrequently: true });
    x.imageSmoothingQuality = 'high'; x.drawImage(canvas, 0, 0, n, n);
    var d = x.getImageData(0, 0, n, n).data, g = new Float32Array(n * n), hist = new Float32Array(24), i, p;
    for (i = 0; i < n * n; i++) {
      p = i * 4; g[i] = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
      hist[(d[p] >> 5)] += 1; hist[8 + (d[p + 1] >> 5)] += 1; hist[16 + (d[p + 2] >> 5)] += 1;
    }
    for (i = 0; i < 24; i++) hist[i] /= (n * n);
    return { g: g, hist: hist };
  }
  function ncc(a, b) {
    var n = a.length, ma = 0, mb = 0, i, sa = 0, sb = 0, sab = 0;
    for (i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n;
    for (i = 0; i < n; i++) { var da = a[i] - ma, db = b[i] - mb; sa += da * da; sb += db * db; sab += da * db; }
    if (sa < 1e-6 || sb < 1e-6) return sa < 1e-6 && sb < 1e-6 ? 1 : 0;
    return sab / Math.sqrt(sa * sb);
  }
  function hist(a, b) { var s = 0; for (var i = 0; i < 24; i++) s += Math.min(a[i], b[i]); return s / 3; }
  function mad(a, b) { var s = 0; for (var i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; }
  function crop(canvas, r) {
    var W = canvas.width, H = canvas.height, px = P.regionPx(r, W, H), c = canvasOf(px.w, px.h);
    c.getContext('2d').drawImage(canvas, px.x, px.y, px.w, px.h, 0, 0, px.w, px.h);
    return c;
  }
  /* originalBlob: the unblurred original; altBlob: what came back from the outside tool; regions: face boxes found on the original.
     Returns { intended: {score, pass}, altered: {sameness, pass}, faces: [{ncc, pass}], aspect, verdict: 'ok'|'warn'|'stop', notes: [] } */
  P.compare = function (originalBlob, altBlob, regions, th) {
    th = Object.assign({}, P.THRESH, th || {});
    return Promise.all([decode(originalBlob, 800), decode(altBlob, 800)]).then(function (cs) {
      var o = cs[0], a = cs[1], notes = [];
      var o32 = sig(o, 32), a32 = sig(a, 32), o8 = sig(o, 8), a8 = sig(a, 8), o64 = sig(o, 64), a64 = sig(a, 64);
      var structure = Math.max(0, ncc(o32.g, a32.g)), coarse = Math.max(0, ncc(o8.g, a8.g)), colour = hist(o32.hist, a32.hist);
      var score = 0.5 * structure + 0.3 * coarse + 0.2 * colour;
      var same = ncc(o64.g, a64.g), diff = mad(o64.g, a64.g);
      var unchanged = same >= th.same && diff < 6;
      var faces = (regions || []).filter(function (r) { return !r.off || true; }).map(function (r) {
        var fo = sig(crop(o, r), 24).g, fa = sig(crop(a, r), 24).g, v = ncc(fo, fa);
        return { ncc: v, pass: v < th.face };
      });
      var ratioO = o.width / o.height, ratioA = a.width / a.height, aspect = Math.abs(ratioO - ratioA) / ratioO;
      if (aspect > 0.08) notes.push('The shape of the picture changed (' + Math.round(aspect * 100) + '%). Ask the tool to keep the same ratio, or check that nothing was cropped.');
      var intended = { score: score, pass: score >= th.keep };
      var altered = { sameness: same, diff: diff, pass: !unchanged };
      if (!intended.pass) notes.push('This does not look like the same picture: very little of the original layout is left. Make sure you uploaded the right file, or ask the tool to keep the composition.');
      if (!altered.pass) notes.push('This looks almost identical to the original, so it has not been altered.');
      var faceWarn = faces.filter(function (f) { return !f.pass; }).length;
      if (faceWarn) notes.push(faceWarn + (faceWarn === 1 ? ' face is' : ' faces are') + ' still very similar to the original. Ask the tool to redraw faces as generic characters.');
      if (!(regions && regions.length)) notes.push('No faces were marked on the original, so faces could not be compared. Look at the result yourself.');
      var verdict = (!intended.pass || !altered.pass) ? 'stop' : (faceWarn ? 'warn' : 'ok');
      return { intended: intended, altered: altered, faces: faces, aspect: aspect, notes: notes, verdict: verdict, th: th, structure: structure, coarse: coarse, colour: colour };
    });
  };

  /* ---------- B2. the prompts: a wide spectrum for outside image tools ---------- */
  P.RETAIN = [
    ['composition', 'the composition and camera angle'], ['colours', 'the main colours'], ['layout', 'where everything sits in the frame'],
    ['scene', 'the scene and setting'], ['people', 'the number of people and their poses'], ['clothes', 'the clothing colours'],
    ['light', 'the lighting and time of day'], ['bg', 'the background details']
  ];
  P.GROUPS = ['Cartoon and animation', 'Illustration', 'Painting', 'Drawing and print', 'Graphic and abstract', 'Craft and texture'];
  P.PROMPTS = [
    ['cartoon', 0, 'Flat cartoon', 'a clean flat cartoon with bold outlines and simple colour shapes'],
    ['cartoon3d', 0, 'Soft 3D cartoon', 'a soft, rounded 3D animated-film style, gentle studio lighting, simple smooth skin without pores'],
    ['comic', 0, 'Comic book', 'a comic-book page panel with ink outlines, halftone shading and a limited colour palette'],
    ['storybook', 0, 'Children’s storybook', 'a warm children’s picture-book illustration with soft edges and gentle colours'],
    ['clay', 0, 'Clay animation', 'a hand-made clay animation look with visible modelling-clay texture'],
    ['chibi', 0, 'Simple round characters', 'very simple round-headed characters with dot eyes and minimal features'],
    ['flat', 1, 'Flat vector illustration', 'a flat vector illustration with no outlines, geometric shapes and a muted palette'],
    ['editorial', 1, 'Magazine illustration', 'a modern editorial magazine illustration with confident shapes and a limited palette'],
    ['paperc', 1, 'Paper cut-out', 'layered paper cut-out collage with soft shadows between the layers'],
    ['folk', 1, 'Folk-art', 'a bright folk-art illustration with patterned clothing and simple stylised faces'],
    ['kente', 1, 'Pattern-rich', 'a decorative illustration with bold repeating patterns in clothing and background'],
    ['isometric', 1, 'Isometric', 'a clean isometric illustration seen from a raised angle'],
    ['watercolour', 2, 'Watercolour', 'a loose watercolour painting with soft washes and visible paper grain'],
    ['oil', 2, 'Oil painting', 'an expressive oil painting with thick brush strokes'],
    ['gouache', 2, 'Gouache', 'a matte gouache painting with flat, opaque colour areas'],
    ['impress', 2, 'Impressionist', 'an impressionist painting made of short visible brush marks and dappled light'],
    ['acrylic', 2, 'Acrylic poster', 'a bold acrylic poster painting with strong contrast'],
    ['sketch', 3, 'Pencil sketch', 'a graphite pencil sketch with light hatching on off-white paper'],
    ['charcoal', 3, 'Charcoal', 'a charcoal drawing with soft smudged shading'],
    ['ink', 3, 'Ink drawing', 'a pen-and-ink drawing with fine cross-hatching'],
    ['linocut', 3, 'Linocut print', 'a two-colour linocut print with carved lines'],
    ['crayon', 3, 'Wax crayon', 'a child-like wax crayon drawing with rough textured strokes'],
    ['lowpoly', 4, 'Low-poly', 'a low-poly faceted triangle style'],
    ['mosaic', 4, 'Tile mosaic', 'a mosaic made of small coloured tiles'],
    ['pixel', 4, 'Pixel art', 'chunky pixel art with a limited palette'],
    ['duotone', 4, 'Two-colour print', 'a two-colour screen print using only the brand teal and gold on cream'],
    ['silhouette', 4, 'Silhouette', 'flat silhouettes against a bright background, no facial detail at all'],
    ['stained', 5, 'Stained glass', 'stained glass with dark lead lines and jewel colours'],
    ['embroid', 5, 'Embroidery', 'a stitched embroidery on fabric with visible thread'],
    ['bead', 5, 'Beadwork', 'a beadwork picture made of small round glass beads']
  ].map(function (a) { return { id: a[0], group: a[1], name: a[2], style: a[3] }; });
  /* the retain hints go into the prompt, so the outside tool is told what NOT to change */
  P.buildPrompt = function (id, retain, extra) {
    var p = P.PROMPTS.filter(function (x) { return x.id === id; })[0] || P.PROMPTS[0];
    var keep = (retain && retain.length ? retain : ['composition', 'colours', 'layout', 'scene']).map(function (k) { var r = P.RETAIN.filter(function (x) { return x[0] === k; })[0]; return r ? r[1] : ''; }).filter(Boolean);
    return 'Redraw the attached photograph as ' + p.style + '.\n' +
      'KEEP exactly: ' + keep.join('; ') + '.\n' +
      'CHANGE: replace every real face with an invented, generic, stylised face that does not look like any real person. Do not copy the shape of the eyes, nose, mouth, hairline or ears.\n' +
      'REMOVE: any readable text, name tags, logos, school badges and number plates.\n' +
      'DO NOT add: new people, extra objects, text, watermarks or borders. Keep the same image ratio and orientation.' + (extra ? '\n' + extra : '');
  };

  MT.protect = P;
})();
