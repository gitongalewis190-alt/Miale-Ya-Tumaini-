/* Miale ya Tumaini · admin-modules/media2.js
   Media > Audio, Video and Short videos (admin side). The public side is modules/media2.js.

   AUDIO   one path: choose a file, name it, upload, trim, publish. Recordings start as drafts until Published. Trim, cut and restore are the existing
           editors in admin.js (they key off the same data- attributes, so this page reuses them).
   VIDEO   two sources: a pasted YouTube/Vimeo link (thumbnail fetched on the server and kept in our storage, so visitors never contact the video site
           until they press play) or an uploaded, already-compressed file (limits shown before upload, progress bar, pick a frame or upload a poster).
   SHORTS  vertical clips for the scrolling feed. Same upload path with tighter limits; order, hide and remove with simple controls.
   Per-file facts are kept in S.mm[id]: { title, thumb, short, draft, hidden, dur, trashed }. Consent is the media row's own consent flag. */
(function () {
  'use strict';
  var MT = window.MT, A = MT && MT.adm; if (!A || !A.override) return;
  var $ = MT.$, $$ = MT.$$, esc = MT.esc, ic = A.ic, S = function () { return MT.S(); };

  /* the limits (proposed; the owner confirms. See CONTENT-TODO.md) */
  var DEFLIM = { mb: 45, sec: 180, shortMb: 20, shortSec: 60 };
  function lim() { var l = Object.assign({}, DEFLIM, S().videoLimits || {}); return l; }
  var OKTYPES = ['video/mp4', 'video/webm', 'video/quicktime'];
  function mmx(id) { var s = S(); s.mm = s.mm || {}; return s.mm[id] || (s.mm[id] = {}); }
  function logAct(w) { if (MT.logAct) MT.logAct(w); }
  function mb(n) { return (n / 1048576).toFixed(n < 10485760 ? 1 : 0) + ' MB'; }
  function vids(short) { return MT.MEDIA().filter(function (m) { return m.kind === 'video' && !!mmx(m.id).short === !!short && !mmx(m.id).trashed; }); }
  function orderOf(short) {
    var s = S(), key = short ? 'shortsOrder' : 'filmsOrder', o = (s[key] || []).map(String), all = vids(short).map(function (m) { return String(m.id); });
    var out = o.filter(function (id) { return all.indexOf(id) >= 0; }); all.forEach(function (id) { if (out.indexOf(id) < 0) out.push(id); });
    return out;
  }
  function setOrder(short, o) { S()[short ? 'shortsOrder' : 'filmsOrder'] = o; MT.saveS(); }
  function stateChip(m) { var x = mmx(m.id); return x.draft ? '<span class="tag warn">Draft</span>' : (x.hidden ? '<span class="tag warn">Hidden</span>' : (!m.consent ? '<span class="tag warn">Hidden: no consent</span>' : '<span class="tag on">Live</span>')); }

  /* ================= AUDIO ================= */
  var lastAudio = null;
  function audioPage() {
    var al = MT.MEDIA().filter(function (m) { return m.kind === 'audio' && !mmx(m.id).trashed; }).sort(function (a, b) { return b.date - a.date; });
    var plays = al.reduce(function (s, x) { return s + (x.plays || 0); }, 0), listen = al.reduce(function (s, x) { return s + (x.dur || 0) * (x.plays || 0); }, 0);
    var imgs = (A.lib ? A.lib.imgs() : []).filter(function (m) { return !mmx(m.id).trashed; });
    var steps = '<ol class="au-steps"><li class="on"><i>1</i><b>Add</b><small>Choose a file and name it</small></li><li><i>2</i><b>Trim</b><small>Cut the start and end if you want</small></li><li><i>3</i><b>Publish</b><small>Visitors hear it once it is published</small></li></ol>';
    var up = '<form class="panel" id="uform"><h3>Add a recording</h3>' + steps +
      '<label class="dz" data-audio="1" for="file"><span class="dz-ico">' + ic(A.P.audio) + '</span><b id="dname">Choose or drop an audio file</b><span>MP3, WAV, M4A or OGG. Up to 50 MB.</span></label><input type="file" id="file" accept="audio/*" hidden data-audio-input="1">' +
      '<div class="row2"><div class="field"><label for="ut">Title</label><input class="in" id="ut" maxlength="80"></div><div class="field"><label for="us">Speaker</label><input class="in" id="us" maxlength="60"></div></div>' +
      '<div class="row2"><div class="field"><label for="ul">Language</label><input class="in" id="ul" maxlength="30"></div><div class="field"><label for="ud">About this recording</label><input class="in" id="ud" maxlength="400"></div></div>' +
      '<p class="err" id="ue" hidden></p><button class="btn btn-b" type="submit" style="justify-self:start">Upload recording</button></form>';
    var list = al.map(function (x) {
      var t = { s: 0, e: x.dur || 0 }, m = mmx(x.id), spk = MT.speakerPic(x.id);
      return '<article class="item au-card' + (lastAudio === x.id ? ' sel' : '') + '" data-audio-item="' + x.id + '"><div class="item-h"><span class="idx">' + esc(x.title) + '</span><span class="meta">' + MT.fmt(x.dur) + ((x.orig || x.origPath) ? ' · cut' : '') + ' · ' + (m.draft ? '<b class="warnt">Draft</b>' : '<b class="okt">Published</b>') + '</span></div>' +
        '<div class="au-pub"><label class="tog"><input type="checkbox" data-au-pub="' + x.id + '"' + (m.draft ? '' : ' checked') + '><span><b>Published</b><small>Off keeps it as a draft that visitors cannot hear.</small></span></label>' +
        '<div class="field"><label for="sp' + x.id + '">Speaker photo</label><select class="in" id="sp' + x.id + '" data-au-spk="' + x.id + '"><option value="">None</option>' + imgs.map(function (i) { return '<option value="' + esc(i.id) + '"' + (String(spk) === String(i.id) ? ' selected' : '') + '>' + esc((i.title || i.desc || 'Photo').slice(0, 40)) + '</option>'; }).join('') + '</select></div></div>' +
        '<div class="wave" data-wave="' + x.id + '" aria-label="Waveform: click to move the play position"><canvas></canvas><span class="sel" style="left:0%;width:100%"></span><span class="head" style="left:0%"></span></div>' +
        '<div class="trimrow"><div class="field"><label for="ts' + x.id + '">Start: <output id="tso' + x.id + '">' + MT.fmt(t.s) + '</output></label><input type="range" id="ts' + x.id + '" min="0" max="' + (x.dur || 0) + '" step="0.1" value="' + t.s + '" data-trim="' + x.id + '|s"></div>' +
        '<div class="field"><label for="te' + x.id + '">End: <output id="teo' + x.id + '">' + MT.fmt(t.e) + '</output></label><input type="range" id="te' + x.id + '" min="0" max="' + (x.dur || 0) + '" step="0.1" value="' + t.e + '" data-trim="' + x.id + '|e"></div></div>' +
        '<div class="aud-tools"><button type="button" class="btn btn-sm btn-ghost" data-playsel="' + x.id + '">' + ic(A.P.play) + ' Play selection</button><button type="button" class="btn btn-sm btn-ghost" data-cutau="' + x.id + '">' + ic(A.P.scissors) + ' Cut to selection</button>' +
        ((x.orig || x.origPath) ? '<button type="button" class="btn btn-sm btn-ghost" data-restau="' + x.id + '">' + ic(A.P.undo) + ' Restore original</button>' : '') + '<span class="time-lbl">Keeps <b>' + MT.fmt(t.e - t.s) + '</b></span></div>' +
        '<div class="mini-stats"><span>Plays <b>' + (x.plays || 0) + '</b></span><span>Listening <b>' + MT.fmt((x.dur || 0) * (x.plays || 0)) + '</b></span><span>Date <b>' + new Date(x.date).toLocaleDateString('en-KE') + '</b></span></div>' +
        '<div class="row2"><div class="field"><label>Title</label><input class="in" data-au="' + x.id + '" data-f="title" value="' + esc(x.title) + '"></div><div class="field"><label>Speaker</label><input class="in" data-au="' + x.id + '" data-f="speaker" value="' + esc(x.speaker || '') + '"></div></div>' +
        '<div class="field"><label>About</label><textarea rows="2" data-au="' + x.id + '" data-f="desc">' + esc(x.desc || '') + '</textarea></div>' +
        '<div><button type="button" class="btn btn-sm btn-danger" data-au-trash="' + x.id + '">Move to the trash</button></div></article>';
    }).join('');
    return '<div class="ovgrid" style="margin-top:0">' + up + '<section class="card" style="align-content:start"><h3>Listening</h3><div class="mini-stats" style="flex-direction:column;gap:12px;font-size:1rem"><span>Recordings <b>' + al.length + '</b></span><span>Plays <b>' + plays + '</b></span><span>Total listening time <b>' + MT.fmt(listen) + '</b></span></div></section></div>' +
      '<div class="section-h" style="margin-top:28px"><div><h3>Recordings (' + al.length + ')</h3><p>Trim with the sliders, then cut. The original is kept until you restore it.</p></div></div>' + (list ? '<div class="ccards two">' + list + '</div>' : '<p class="muted">No recordings yet.</p>');
  }
  A.override('audio', { sub: 'Add, trim and publish a recording in one path.', html: audioPage, after: function () {
    var Pn = $('#apanel'); if (Pn.dataset.au2) return; Pn.dataset.au2 = '1';
    Pn.addEventListener('change', function (e) {
      if (A.cur() !== 'audio') return; var el = e.target;
      if (el.dataset.auPub) { var x = MT.byId(el.dataset.auPub), m = mmx(el.dataset.auPub); m.draft = !el.checked; MT.saveS(); logAct((el.checked ? 'Published' : 'Unpublished') + ' a recording: ' + (x && x.title)); MT.toast(el.checked ? 'Published. Visitors can hear it.' : 'Now a draft.', 'ok'); var c = el.closest('.au-card'); if (c) { var b = c.querySelector('.meta b'); if (b) { b.className = m.draft ? 'warnt' : 'okt'; b.textContent = m.draft ? 'Draft' : 'Published'; } } }
      else if (el.dataset.auSpk !== undefined) { MT.setSpeakerPic(el.dataset.auSpk, el.value || null); MT.toast('Saved', 'ok'); }
    });
    Pn.addEventListener('click', function (e) {
      if (A.cur() !== 'audio') return; var b = e.target.closest('button'); if (!b || !b.dataset.auTrash) return;
      mmx(b.dataset.auTrash).trashed = Date.now(); MT.saveS(); logAct('Moved a recording to the trash'); MT.toast('In the trash for 30 days', 'ok'); A.panel('audio');
    });
  } });

  /* ================= shared: upload a video file ================= */
  function probe(file) {
    return new Promise(function (res, rej) {
      var v = document.createElement('video'), u = URL.createObjectURL(file); v.preload = 'metadata'; v.muted = true;
      v.onloadedmetadata = function () { var r = { dur: v.duration, w: v.videoWidth, h: v.videoHeight }; URL.revokeObjectURL(u); res(r); };
      v.onerror = function () { URL.revokeObjectURL(u); rej(new Error('This file could not be read as a video. Try an MP4 (H.264) or WebM.')); };
      v.src = u;
    });
  }
  function frameBlob(videoEl) {
    var c = document.createElement('canvas'), k = Math.min(1, 720 / Math.max(videoEl.videoWidth, videoEl.videoHeight));
    c.width = Math.round(videoEl.videoWidth * k); c.height = Math.round(videoEl.videoHeight * k); c.getContext('2d').drawImage(videoEl, 0, 0, c.width, c.height);
    return new Promise(function (res) { c.toBlob(res, 'image/jpeg', 0.85); });
  }
  var UP = { file: null, short: false, info: null, url: null, thumbBlob: null, pct: 0, busy: false, err: '' };
  function check(file, short) {
    var L = lim(), maxB = (short ? L.shortMb : L.mb) * 1048576, maxS = short ? L.shortSec : L.sec;
    if (OKTYPES.indexOf(file.type) < 0 && !/\.(mp4|webm|mov)$/i.test(file.name)) return Promise.reject(new Error('Use an MP4, WebM or MOV file.'));
    if (file.size > maxB) return Promise.reject(new Error('This file is ' + mb(file.size) + '. The limit is ' + mb(maxB) + '. Compress it first (for example with your phone’s “smaller size” export), then try again.'));
    return probe(file).then(function (i) { if (i.dur > maxS + 0.5) throw new Error('This video is ' + Math.round(i.dur) + ' seconds long. The limit is ' + maxS + ' seconds.'); return i; });
  }
  function limitsBox(short) {
    var L = lim(); return '<div class="vid-lim"><b>Before you upload</b><ul><li>Up to <b>' + (short ? L.shortMb : L.mb) + ' MB</b> and <b>' + Math.round((short ? L.shortSec : L.sec) / 60 * 10) / 10 + ' minutes</b>' + (short ? ' (' + L.shortSec + ' seconds)' : '') + '</li><li>MP4 (H.264) or WebM. ' + (short ? 'Vertical (9:16) looks best.' : '720p is plenty.') + '</li><li>Only compressed files. Large camera originals will be refused. Visitors on slow phones will thank you.</li></ul></div>';
  }
  function uploadHtml(short) {
    var i = UP.info, framePart = '';
    if (UP.file && UP.short === short && UP.url) {
      framePart = '<div class="vid-frame"><video id="vidprev" src="' + esc(UP.url) + '" muted playsinline preload="metadata"></video><div class="field"><label for="vidscrub">Pick the picture visitors see before pressing play <output id="vidscrubo">0:00</output></label><input type="range" id="vidscrub" min="0" max="' + Math.floor(i.dur * 10) + '" value="0" data-vid-scrub="1"></div>' +
        '<div class="lib-actions"><button type="button" class="btn btn-sm btn-ghost" data-vid-frame="1">Use this frame</button><label class="btn btn-sm btn-ghost" for="vidposter">Upload my own picture</label><input type="file" id="vidposter" accept="image/*" hidden data-vid-poster="1"></div>' +
        (UP.thumbBlob ? '<p class="okt" style="margin:0">Thumbnail chosen.</p>' : '<p class="muted" style="margin:0">No thumbnail yet. The first frame is used if you skip this.</p>') + '</div>' +
        '<div class="row2"><div class="field"><label for="vidtitle">Title</label><input class="in" id="vidtitle" maxlength="80" value="' + esc(UP.title || '') + '"></div><div class="field"><label for="vidcap">' + (short ? 'Caption' : 'Short description') + '</label><input class="in" id="vidcap" maxlength="160" value="' + esc(UP.cap || '') + '"></div></div>' +
        '<label class="tog"><input type="checkbox" id="vidcons"' + (UP.cons ? ' checked' : '') + '><span><b>I hold written consent from everyone shown</b><small>Without it the video stays hidden from visitors.</small></span></label>' +
        '<div class="vid-prog" ' + (UP.busy ? '' : 'hidden') + '><i style="width:' + Math.round(UP.pct * 100) + '%"></i><span>' + Math.round(UP.pct * 100) + '%</span></div>' +
        '<div class="lib-actions"><button type="button" class="btn btn-b" data-vid-upload="1"' + (UP.busy ? ' disabled' : '') + '>' + (UP.busy ? 'Uploading…' : 'Upload and save') + '</button><button type="button" class="btn btn-sm btn-ghost" data-vid-cancel="1">Cancel</button></div>';
    }
    return '<label class="dz" for="vidfile' + (short ? 's' : '') + '"><span class="dz-ico">' + ic(A.P.video) + '</span><b>' + (short ? 'Add a short video' : 'Upload a film') + '</b><span>Drop a compressed video here, or tap to choose it.</span></label><input type="file" id="vidfile' + (short ? 's' : '') + '" accept="video/mp4,video/webm,video/quicktime" hidden data-vid-file="' + (short ? 's' : 'f') + '">' + limitsBox(short) + (UP.err && UP.short === short ? '<p class="err">' + esc(UP.err) + '</p>' : '') + framePart;
  }
  function resetUp() { if (UP.url) URL.revokeObjectURL(UP.url); UP = { file: null, short: false, info: null, url: null, thumbBlob: null, pct: 0, busy: false, err: '' }; }
  function startUp(file, short) {
    resetUp(); UP.short = short; UP.err = '';
    check(file, short).then(function (i) { UP.file = file; UP.info = i; UP.url = URL.createObjectURL(file); UP.title = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '); A.panel(A.cur()); }, function (e) { UP.err = e.message; UP.short = short; A.panel(A.cur()); });
  }
  function doUpload(short) {
    if (!UP.file || UP.busy) return;
    UP.title = ($('#vidtitle') || {}).value || UP.title; UP.cap = ($('#vidcap') || {}).value || ''; UP.cons = ($('#vidcons') || {}).checked;
    UP.busy = true; UP.pct = 0; A.panel(A.cur());
    var vp = $('#vidprev'), thumbP = UP.thumbBlob ? Promise.resolve(UP.thumbBlob) : (vp ? frameBlob(vp) : Promise.resolve(null)), file = UP.file, info = UP.info;
    var bar = function (p) { UP.pct = p; var i = $('.vid-prog i'), s = $('.vid-prog span'); if (i) i.style.width = Math.round(p * 100) + '%'; if (s) s.textContent = Math.round(p * 100) + '%'; };
    thumbP.then(function (tb) {
      return (tb ? MT.mPut({ id: MT.uid(), kind: 'img', blob: tb, date: Date.now(), cat: null, consent: !!UP.cons, title: (UP.title || 'Film') + ' (thumbnail)' }).then(function (r) { return r && r.id ? r.id : null; }).catch(function () { return null; }) : Promise.resolve(null)).then(function (thumbId) {
        var id0 = MT.uid(), ext = file.type === 'video/webm' ? 'webm' : (file.type === 'video/quicktime' ? 'mov' : 'mp4');
        if (window.MTDB && MTDB.on) {
          var path = MT.uuid() + '.' + ext, blob = file.type ? file : new Blob([file], { type: 'video/mp4' });
          return MTDB.uploadWithProgress(path, blob, bar).then(function () {
            return MTDB.insertMedia({ kind: 'video', cat: null, consent: !!UP.cons, title: UP.title || '', speaker: '', lang: '', descr: UP.cap || '', path: path, mime: blob.type, size_bytes: blob.size, dur: info.dur, plays: 0 });
          }).then(function (row) { return { id: row.id, thumbId: thumbId }; });
        }
        bar(0.3);
        return MT.mPut({ id: id0, kind: 'video', blob: file, date: Date.now(), cat: null, consent: !!UP.cons, title: UP.title || '', desc: UP.cap || '', dur: info.dur }).then(function () { bar(1); return { id: id0, thumbId: thumbId }; });
      });
    }).then(function (r) {
      var x = mmx(r.id); x.short = short; x.thumb = r.thumbId; x.dur = info.dur; x.w = info.w; x.h = info.h; x.draft = false;
      var o = orderOf(short); o.push(String(r.id)); setOrder(short, o);
      MT.saveS(); logAct('Uploaded a ' + (short ? 'short video' : 'film')); resetUp();
      return MT.loadMedia();
    }).then(function () { MT.toast('Saved. ' + (UP.cons ? '' : 'It stays hidden until consent is ticked.'), 'ok'); A.panel(A.cur()); })
      .catch(function (e) {
        UP.busy = false; var m = (e && e.message) || 'The upload failed.';
        if (/mime|not supported|invalid/i.test(m)) m += ' The storage bucket may not allow video yet: run supabase/migrations/2026-12-07_master-brief.sql in the Supabase SQL editor.';
        UP.err = m; MT.sfx && MT.sfx('error'); A.panel(A.cur());
      });
  }

  /* ================= VIDEO (films) ================= */
  function filmCard(id, i, n) {
    var m = MT.byId(id); if (!m) return ''; var x = mmx(id), th = x.thumb && MT.byId(x.thumb);
    return '<article class="item vid-card"><div class="item-h"><span class="idx">Film ' + (i + 1) + '</span><div class="item-a"><button type="button" class="ibtn-s" data-vid-mv="0|' + i + '|-1" aria-label="Move up"' + (i === 0 ? ' disabled' : '') + '>' + ic(A.P.up) + '</button><button type="button" class="ibtn-s" data-vid-mv="0|' + i + '|1" aria-label="Move down"' + (i === n - 1 ? ' disabled' : '') + '>' + ic(A.P.down) + '</button></div></div>' +
      '<div class="vid-row"><div class="vid-th">' + (th ? '<img src="' + esc(MT.urlOf(th)) + '" alt="" loading="lazy">' : '<video src="' + esc(MT.urlOf(m)) + '#t=0.1" preload="metadata" muted></video>') + '</div><div class="vid-info"><b>' + esc(m.title || 'Film') + '</b><small>' + MT.fmt(m.dur) + '</small>' + stateChip(m) + '</div></div>' +
      '<div class="row2"><div class="field"><label>Title</label><input class="in" data-vid-f="title|' + esc(id) + '" value="' + esc(m.title || '') + '"></div><div class="field"><label>Description</label><input class="in" data-vid-f="desc|' + esc(id) + '" value="' + esc(m.desc || '') + '"></div></div>' +
      '<div class="vid-flags"><label class="tog"><input type="checkbox" data-vid-cons="' + esc(id) + '"' + (m.consent ? ' checked' : '') + '><span><b>Consent held</b><small>Needed before visitors can watch.</small></span></label><label class="tog"><input type="checkbox" data-vid-pub="' + esc(id) + '"' + (x.draft ? '' : ' checked') + '><span><b>Published</b><small>Off keeps it as a draft.</small></span></label>' +
      '<button type="button" class="btn btn-sm btn-danger" data-vid-trash="' + esc(id) + '">Move to the trash</button></div></article>';
  }
  /* link films keep working through the content list `videos`. Each gets an optional stored thumbnail (v.thumb = media id). */
  function linkCard(v, i, n) {
    var src = MT.parseVideo(v.url), th = v.thumb && MT.byId(v.thumb);
    return '<article class="item vid-card"><div class="item-h"><span class="idx">Link ' + (i + 1) + '</span><div class="item-a"><button type="button" class="ibtn-s" data-mv="videos|' + i + '|-1"' + (i === 0 ? ' disabled' : '') + ' aria-label="Move up">' + ic(A.P.up) + '</button><button type="button" class="ibtn-s" data-mv="videos|' + i + '|1"' + (i === n - 1 ? ' disabled' : '') + ' aria-label="Move down">' + ic(A.P.down) + '</button><button type="button" class="ibtn-s danger" data-rm="videos|' + i + '" aria-label="Remove">' + ic(A.P.trash) + '</button></div></div>' +
      '<div class="vid-row"><div class="vid-th">' + (th ? '<img src="' + esc(MT.urlOf(th)) + '" alt="" loading="lazy">' : '<span class="muted">No thumbnail</span>') + '</div><div class="vid-info"><b>' + esc(v.t || 'Untitled') + '</b><small>' + (src ? esc(/vimeo/.test(src) ? 'Vimeo' : 'YouTube') : 'Not a YouTube or Vimeo link') + '</small>' + (!MT.live(v) ? '<span class="tag warn">' + (v.state === 'draft' ? 'Draft' : 'Scheduled ' + esc(v.pub)) + '</span>' : '<span class="tag on">Live</span>') + '</div></div>' +
      MT.adm.F('videos', 'Title', v.t || '', { i: i, k: 't' }) + MT.adm.F('videos', 'Link (YouTube or Vimeo)', v.url || '', { i: i, k: 'url' }) + MT.adm.F('videos', 'Short description', v.d || '', { i: i, k: 'd', area: 1, rows: 2 }) +
      '<div class="lib-actions"><button type="button" class="btn btn-sm btn-ghost" data-vid-fetch="' + i + '">Fetch the thumbnail</button><label class="btn btn-sm btn-ghost" for="vt' + i + '">Upload a thumbnail</label><input type="file" id="vt' + i + '" accept="image/*" hidden data-vid-lthumb="' + i + '"></div><p class="muted" id="vidmsg' + i + '" style="margin:0" role="status"></p></article>';
  }
  function videoPage() {
    var links = MT.get('videos') || [], films = orderOf(false), L = lim();
    return '<section class="panel"><h3>Add a film</h3><div class="hero-mode" role="tablist"><button type="button" role="tab" aria-checked="true" data-vid-src="link"><b>Paste a link</b><small>YouTube or Vimeo. The thumbnail is fetched for you.</small></button><button type="button" role="tab" aria-checked="false" data-vid-src="file"><b>Upload a file</b><small>A compressed video from this device.</small></button></div>' +
      '<div id="vidsrc-link" class="vid-src"><div class="field"><label for="vidurl">Paste the share link</label><div class="lib-inline"><input class="in" id="vidurl" placeholder="https://www.youtube.com/watch?v=…" inputmode="url"><button type="button" class="btn btn-b" data-vid-addlink="1">Add</button></div></div><p class="muted" id="vidlinkmsg" style="margin:0" role="status"></p></div>' +
      '<div id="vidsrc-file" class="vid-src" hidden>' + uploadHtml(false) + '</div></section>' +
      '<div class="section-h" style="margin-top:28px"><div><h3>Films from links (' + links.length + ')</h3><p>These open from the video site only when a visitor presses play.</p></div></div>' + (links.length ? '<div class="ccards two">' + links.map(function (v, i) { return linkCard(v, i, links.length); }).join('') + '</div>' : '<p class="muted">No linked films.</p>') +
      '<div class="section-h" style="margin-top:28px"><div><h3>Uploaded films (' + films.length + ')</h3><p>Limit ' + L.mb + ' MB and ' + L.sec + ' seconds each.</p></div></div>' + (films.length ? '<div class="ccards two">' + films.map(function (id, i) { return filmCard(id, i, films.length); }).join('') + '</div>' : '<p class="muted">No uploaded films.</p>');
  }
  function fetchThumb(i) {
    var v = MT.get('videos')[i], msg = $('#vidmsg' + i); if (!v) return Promise.resolve();
    function say(t) { if (msg) msg.textContent = t; }
    if (!MT.parseVideo(v.url)) { say('Paste a YouTube or Vimeo link first.'); return Promise.resolve(); }
    say('Fetching…');
    if (!(window.MTDB && MTDB.on)) { say('Not connected to the database, so the thumbnail cannot be fetched. Upload one instead.'); return Promise.resolve(); }
    return MTDB.fn('video-thumb', { url: v.url }).then(function (blob) {
      if (!(blob instanceof Blob) || !blob.size) throw new Error('empty');
      return saveListThumb(i, blob);
    }).then(function () { say('Thumbnail saved in our storage.'); }, function () { say('Could not fetch it automatically (the video-thumb function may not be deployed). Upload a thumbnail instead.'); });
  }
  function saveListThumb(i, blob) {
    return MT.shrink(blob, 900, 'image/jpeg').then(function (b) { return MT.mPut({ id: MT.uid(), kind: 'img', blob: b, date: Date.now(), cat: null, consent: true, title: 'Film thumbnail' }); }).then(function (r) {
      var v = MT.clone(MT.get('videos')); v[i].thumb = r && r.id ? r.id : null; MT.setG('videos', v); return MT.loadMedia().then(function () { A.panel('video'); });
    });
  }
  A.override('video', { sub: 'Films from a link, or uploaded from this device.', html: videoPage, preview: function () { return '<p class="muted" style="margin:0">Films appear in the “Watch” section of the site. Press Preview to see it.</p>'; }, split: false, after: function () {
    var Pn = $('#apanel');
    if ((UP.file && !UP.short) || (UP.err && !UP.short)) { var l = $('#vidsrc-link'), f = $('#vidsrc-file'); if (l && f) { l.hidden = true; f.hidden = false; $$('[data-vid-src]').forEach(function (x) { x.setAttribute('aria-checked', x.dataset.vidSrc === 'file'); }); } }
    if (Pn.dataset.vid2) return; Pn.dataset.vid2 = '1';
    Pn.addEventListener('click', function (e) {
      if (A.cur() !== 'video') return; var b = e.target.closest('button'); if (!b) return; var d = b.dataset;
      if (d.vidSrc) { $$('[data-vid-src]').forEach(function (x) { x.setAttribute('aria-checked', x === b); }); $('#vidsrc-link').hidden = d.vidSrc !== 'link'; $('#vidsrc-file').hidden = d.vidSrc !== 'file'; }
      else if (d.vidAddlink) {
        var u = $('#vidurl').value.trim(), msg = $('#vidlinkmsg'); if (!MT.parseVideo(u)) { msg.textContent = 'That is not a YouTube or Vimeo link. Paste the normal share link.'; MT.sfx && MT.sfx('error'); return; }
        var v = MT.clone(MT.get('videos')); v.push({ t: '', url: u, d: '' }); MT.setG('videos', v); msg.textContent = 'Added. Fetching the thumbnail…';
        A.panel('video'); fetchThumb(v.length - 1);
      }
      else if (d.vidFetch !== undefined) fetchThumb(+d.vidFetch);
      else if (d.vidFrame) { var vp = $('#vidprev'); if (vp) frameBlob(vp).then(function (bl) { UP.thumbBlob = bl; MT.toast('Thumbnail chosen', 'ok'); A.panel('video'); setTimeout(function () { $('#vidsrc-link').hidden = true; $('#vidsrc-file').hidden = false; $$('[data-vid-src]').forEach(function (x) { x.setAttribute('aria-checked', x.dataset.vidSrc === 'file'); }); }, 0); }); }
      else if (d.vidUpload) doUpload(false); else if (d.vidCancel) { resetUp(); A.panel('video'); }
      else if (d.vidMv) { var q = d.vidMv.split('|'), o = orderOf(false), i = +q[1], j = i + +q[2]; if (j >= 0 && j < o.length) { var t = o[i]; o[i] = o[j]; o[j] = t; setOrder(false, o); A.panel('video'); } }
      else if (d.vidTrash) { mmx(d.vidTrash).trashed = Date.now(); MT.saveS(); logAct('Moved a film to the trash'); MT.toast('In the trash for 30 days', 'ok'); A.panel('video'); }
    });
    Pn.addEventListener('change', function (e) {
      if (A.cur() !== 'video') return; var el = e.target, d = el.dataset;
      if (d.vidFile) startUp(el.files[0], false);
      else if (d.vidPoster && el.files[0]) { MT.shrink(el.files[0], 900, 'image/jpeg').then(function (b) { UP.thumbBlob = b; MT.toast('Thumbnail chosen', 'ok'); A.panel('video'); }); }
      else if (d.vidLthumb !== undefined && el.files[0]) saveListThumb(+d.vidLthumb, el.files[0]);
      else if (d.vidCons) { var m = MT.byId(d.vidCons); m.consent = el.checked; MT.mPut(m).then(function () { logAct((el.checked ? 'Consent confirmed' : 'Consent withdrawn') + ' for a film'); A.panel('video'); }); }
      else if (d.vidPub) { mmx(d.vidPub).draft = !el.checked; MT.saveS(); A.panel('video'); }
    });
    Pn.addEventListener('input', function (e) {
      if (A.cur() !== 'video') return; var el = e.target, d = el.dataset;
      if (d.vidScrub) { var vp = $('#vidprev'); if (vp) { vp.currentTime = el.value / 10; $('#vidscrubo').textContent = MT.fmt(el.value / 10); } }
      else if (d.vidF) { var q = d.vidF.split('|'), m = MT.byId(q[1]); if (m) { m[q[0]] = el.value; clearTimeout(el._t); el._t = setTimeout(function () { MT.mPut(m).then(MT.flash); }, 500); } }
    });
    Pn.addEventListener('dragover', function (e) { var z = e.target.closest('.dz'); if (z && A.cur() === 'video') { e.preventDefault(); z.classList.add('over'); } });
    Pn.addEventListener('drop', function (e) { var z = e.target.closest('.dz'); if (!z || A.cur() !== 'video') return; e.preventDefault(); e.stopPropagation(); z.classList.remove('over'); if (e.dataTransfer.files[0]) startUp(e.dataTransfer.files[0], false); }, true);
  } });

  /* ================= SHORT VIDEOS ================= */
  function shortCard(id, i, n) {
    var m = MT.byId(id); if (!m) return ''; var x = mmx(id), th = x.thumb && MT.byId(x.thumb);
    return '<article class="item vid-card short-card"><div class="vid-row"><div class="vid-th tall">' + (th ? '<img src="' + esc(MT.urlOf(th)) + '" alt="" loading="lazy">' : '<video src="' + esc(MT.urlOf(m)) + '#t=0.1" preload="metadata" muted></video>') + '</div><div class="vid-info"><b>' + esc(m.title || 'Short video') + '</b><small>' + Math.round(m.dur || 0) + ' s</small>' + stateChip(m) + '</div>' +
      '<div class="item-a col"><button type="button" class="ibtn-s" data-sh-mv="' + i + '|-1" aria-label="Move up"' + (i === 0 ? ' disabled' : '') + '>' + ic(A.P.up) + '</button><button type="button" class="ibtn-s" data-sh-mv="' + i + '|1" aria-label="Move down"' + (i === n - 1 ? ' disabled' : '') + '>' + ic(A.P.down) + '</button></div></div>' +
      '<div class="field"><label>Caption</label><input class="in" data-vid-f="desc|' + esc(id) + '" value="' + esc(m.desc || '') + '"></div>' +
      '<div class="vid-flags"><label class="tog"><input type="checkbox" data-vid-cons="' + esc(id) + '"' + (m.consent ? ' checked' : '') + '><span><b>Consent held</b></span></label><label class="tog"><input type="checkbox" data-sh-show="' + esc(id) + '"' + (x.hidden ? '' : ' checked') + '><span><b>Shown</b></span></label>' +
      '<button type="button" class="btn btn-sm btn-danger" data-vid-trash="' + esc(id) + '">Remove</button></div></article>';
  }
  function shortsPage() {
    var o = orderOf(true), L = lim(), on = MT.flag('shorts');
    return '<section class="panel"><label class="tog"><input type="checkbox" data-sh-feature="1"' + (on ? ' checked' : '') + '><span><b>Show the short-video feed on the site</b><small>Switch off to hide the whole section without deleting anything.</small></span></label></section>' +
      '<section class="panel"><h3>Add a short video</h3>' + uploadHtml(true) + '</section>' +
      '<div class="section-h" style="margin-top:28px"><div><h3>Clips (' + o.length + ')</h3><p>The feed shows them in this order, top to bottom. Limit ' + L.shortMb + ' MB and ' + L.shortSec + ' seconds each.</p></div></div>' + (o.length ? '<div class="ccards two">' + o.map(function (id, i) { return shortCard(id, i, o.length); }).join('') + '</div>' : '<p class="muted">No clips yet.</p>') +
      '<section class="panel"><h3>Comments and likes</h3><p class="muted" style="margin:0">Visitors can like a clip once from each device without signing in, and comment (comments wait for your approval in the Approvals inbox). If likes or comments do not work yet, run supabase/migrations/2026-12-07_master-brief.sql in the Supabase SQL editor.</p><p class="muted" id="shprobe" style="margin:0" role="status"></p></section>';
  }
  A.addPage('shorts', 'Short videos', '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="m11 10 3 2-3 2z"/>', { sub: 'A scrolling feed of short vertical clips.', html: shortsPage, after: function () {
    var Pn = $('#apanel'); if (window.MTDB && MTDB.on) MTDB.probe().then(function (p) { var e = $('#shprobe'); if (e) e.textContent = 'Database check: likes ' + (p.likes ? 'ready' : 'not set up') + ', comments on clips ' + (p.comments ? 'ready' : 'not set up') + '.'; });
    if (Pn.dataset.sh2) return; Pn.dataset.sh2 = '1';
    Pn.addEventListener('click', function (e) {
      if (A.cur() !== 'shorts') return; var b = e.target.closest('button'); if (!b) return; var d = b.dataset;
      if (d.vidFrame) { var vp = $('#vidprev'); if (vp) frameBlob(vp).then(function (bl) { UP.thumbBlob = bl; MT.toast('Thumbnail chosen', 'ok'); A.panel('shorts'); }); }
      else if (d.vidUpload) doUpload(true); else if (d.vidCancel) { resetUp(); A.panel('shorts'); }
      else if (d.shMv) { var q = d.shMv.split('|'), o = orderOf(true), i = +q[0], j = i + +q[1]; if (j >= 0 && j < o.length) { var t = o[i]; o[i] = o[j]; o[j] = t; setOrder(true, o); A.panel('shorts'); } }
      else if (d.vidTrash) { mmx(d.vidTrash).trashed = Date.now(); MT.saveS(); logAct('Removed a short video'); MT.toast('Removed. It is in the trash for 30 days.', 'ok'); A.panel('shorts'); }
    });
    Pn.addEventListener('change', function (e) {
      if (A.cur() !== 'shorts') return; var el = e.target, d = el.dataset;
      if (d.vidFile) startUp(el.files[0], true);
      else if (d.vidPoster && el.files[0]) MT.shrink(el.files[0], 900, 'image/jpeg').then(function (b) { UP.thumbBlob = b; A.panel('shorts'); });
      else if (d.vidCons) { var m = MT.byId(d.vidCons); m.consent = el.checked; MT.mPut(m).then(function () { logAct((el.checked ? 'Consent confirmed' : 'Consent withdrawn') + ' for a short video'); A.panel('shorts'); }); }
      else if (d.shShow) { mmx(d.shShow).hidden = !el.checked; MT.saveS(); A.panel('shorts'); }
      else if (d.shFeature) { var s = S(); s.flags = s.flags || {}; s.flags.shorts = el.checked; MT.saveS(); logAct('Short-video feed ' + (el.checked ? 'switched on' : 'switched off')); MT.toast(el.checked ? 'The feed is on' : 'The feed is off', 'ok'); }
    });
    Pn.addEventListener('input', function (e) {
      if (A.cur() !== 'shorts') return; var el = e.target, d = el.dataset;
      if (d.vidScrub) { var vp = $('#vidprev'); if (vp) { vp.currentTime = el.value / 10; $('#vidscrubo').textContent = MT.fmt(el.value / 10); } }
      else if (d.vidF) { var q = d.vidF.split('|'), m = MT.byId(q[1]); if (m) { m[q[0]] = el.value; clearTimeout(el._t); el._t = setTimeout(function () { MT.mPut(m).then(MT.flash); }, 500); } }
    });
    Pn.addEventListener('dragover', function (e) { var z = e.target.closest('.dz'); if (z && A.cur() === 'shorts') { e.preventDefault(); z.classList.add('over'); } });
    Pn.addEventListener('drop', function (e) { var z = e.target.closest('.dz'); if (!z || A.cur() !== 'shorts') return; e.preventDefault(); e.stopPropagation(); z.classList.remove('over'); if (e.dataTransfer.files[0]) startUp(e.dataTransfer.files[0], true); }, true);
  } });
  A.media2 = { order: orderOf, lim: lim };
})();
