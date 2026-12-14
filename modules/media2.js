/* Miale ya Tumaini · modules/media2.js
   Public side of films and short videos.
   - "Watch": uploaded films (poster first, the file loads only when a visitor presses play).
   - Link films: the stored poster is shown first; the YouTube/Vimeo player loads only when a visitor presses play.
   - "Short videos": a vertical scroll feed. Plays the clip on screen (muted until tapped), likes, comments (held for approval), share.
   Consent: a clip or film is shown only when consent is ticked and it is not a draft, hidden, trashed, or covered by the panic switch.
   Still motion: nothing autoplays; every clip waits for a tap. Self-contained: uploaded clips come from our own storage. */
(function () {
  'use strict';
  var MT = window.MT; if (!MT) return;
  var esc = MT.esc, LS = MT.LS;

  MT.strings({
    watch_t: 'Watch', watch_i: 'Films from our work, shown with permission.', short_t: 'Short videos', short_i: 'Quick moments. Swipe up for the next one.',
    sv_like: 'Like', sv_comment: 'Comment', sv_share: 'Share', sv_sound: 'Sound', sv_play: 'Play', sv_close: 'Close', sv_send: 'Send for approval', sv_name: 'Your name (optional)', sv_msg: 'Write a comment', sv_agree: 'I agree my comment can be shown on the site once the team has approved it.',
    sv_sent: 'Thank you. Your comment will show once the team approves it.', sv_none: 'No comments yet.', sv_copied: 'Link copied', sv_pn: 'Please do not write phone numbers or other personal details.', sv_off: 'Comments are not available right now.'
  }, {
    watch_t: 'Tazama', watch_i: 'Video za kazi yetu, zinazoonyeshwa kwa idhini.', short_t: 'Video fupi', short_i: 'Matukio mafupi. Telezesha juu kuona inayofuata.',
    sv_like: 'Penda', sv_comment: 'Maoni', sv_share: 'Shiriki', sv_sound: 'Sauti', sv_play: 'Cheza', sv_close: 'Funga', sv_send: 'Tuma kwa idhini', sv_name: 'Jina lako (si lazima)', sv_msg: 'Andika maoni', sv_agree: 'Nakubali maoni yangu yaonyeshwe kwenye tovuti baada ya timu kuyaidhinisha.',
    sv_sent: 'Asante. Maoni yako yataonyeshwa baada ya timu kuyaidhinisha.', sv_none: 'Bado hakuna maoni.', sv_copied: 'Kiungo kimenakiliwa', sv_pn: 'Tafadhali usiandike nambari za simu au taarifa binafsi.', sv_off: 'Maoni hayapatikani kwa sasa.'
  });

  function mm(id) { var s = MT.S(); return (s.mm && s.mm[id]) || {}; }
  function ok(m) { var x = mm(m.id), s = MT.S(); return m.kind === 'video' && m.consent && !x.draft && !x.hidden && !x.trashed && !(s.flags && s.flags.panic); }
  function ordered(short) {
    var s = MT.S(), key = short ? 'shortsOrder' : 'filmsOrder', all = MT.MEDIA().filter(function (m) { return m.kind === 'video' && !!mm(m.id).short === !!short && ok(m); });
    var o = (s[key] || []).map(String), byId = {}; all.forEach(function (m) { byId[String(m.id)] = m; });
    var out = []; o.forEach(function (id) { if (byId[id]) { out.push(byId[id]); delete byId[id]; } });
    Object.keys(byId).forEach(function (id) { out.push(byId[id]); });
    return out;
  }
  function poster(m) { var t = mm(m.id).thumb, im = t && MT.byId(t); return im && MT.imgAllowed(im) ? MT.urlOf(im) : ''; }

  /* ---------- films ---------- */
  MT.slot('after:videos', function () {
    var h = '', films = MT.flag('films') ? ordered(false) : [], shorts = MT.flag('shorts') ? ordered(true) : [];
    if (films.length) {
      h += '<section class="wrap sec" id="films"><h2 class="title reveal">' + esc(MT.sec('watch_t')) + '</h2><p class="intro reveal">' + esc(MT.sec('watch_i')) + '</p><div class="grid g2">' +
        films.map(function (m) {
          var p = poster(m);
          return '<article class="reveal"><div class="video film" data-film="' + esc(m.id) + '">' + (p ? '<img class="fposter" src="' + esc(p) + '" alt="" loading="lazy" decoding="async">' : '<div class="fposter blank"></div>') +
            '<button type="button" class="vposter" data-film-play="' + esc(m.id) + '" aria-label="' + esc(MT.sec('sv_play') + ' ' + (m.title || '')) + '"><span class="vplay">' + MT.I.play + '</span></button></div>' +
            '<h3 style="margin:14px 0 4px">' + esc(m.title || '') + '</h3>' + (m.desc ? '<p class="muted" style="margin:0">' + esc(m.desc) + '</p>' : '') + '</article>';
        }).join('') + '</div></section>';
    }
    if (shorts.length) {
      h += '<section class="wrap sec" id="shorts"><h2 class="title reveal">' + esc(MT.sec('short_t')) + '</h2><p class="intro reveal">' + esc(MT.sec('short_i')) + '</p><div class="sv-wrap reveal"><div class="sv-feed" id="svfeed" tabindex="0" aria-label="' + esc(MT.sec('short_t')) + '">' +
        shorts.map(function (m, i) {
          var p = poster(m);
          return '<article class="sv" data-sv="' + esc(m.id) + '" data-i="' + i + '"><video playsinline muted loop preload="none" ' + (p ? 'poster="' + esc(p) + '"' : '') + ' data-src="' + esc(MT.urlOf(m)) + '" aria-label="' + esc(m.title || '') + '"></video>' +
            '<button type="button" class="sv-tap" data-sv-tap="1" aria-label="' + esc(MT.sec('sv_play')) + '"><span class="sv-ico">' + MT.I.play + '</span></button>' +
            '<div class="sv-cap"><b>' + esc(m.title || '') + '</b>' + (m.desc ? '<span>' + esc(m.desc) + '</span>' : '') + '</div>' +
            '<div class="sv-act"><button type="button" class="sv-b" data-sv-like="' + esc(m.id) + '" aria-pressed="false" aria-label="' + esc(MT.sec('sv_like')) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-8-5-8-11a4.5 4.5 0 0 1 8-2.5A4.5 4.5 0 0 1 20 10c0 6-8 11-8 11z"/></svg><i data-lc="' + esc(m.id) + '">0</i></button>' +
            (MT.flag('comments') ? '<button type="button" class="sv-b" data-sv-com="' + esc(m.id) + '" aria-label="' + esc(MT.sec('sv_comment')) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg><i>&nbsp;</i></button>' : '') +
            '<button type="button" class="sv-b" data-sv-share="' + esc(m.id) + '" aria-label="' + esc(MT.sec('sv_share')) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v13"/></svg><i>&nbsp;</i></button>' +
            '<button type="button" class="sv-b" data-sv-mute="1" aria-pressed="true" aria-label="' + esc(MT.sec('sv_sound')) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7"/></svg><i>&nbsp;</i></button></div></article>';
        }).join('') + '</div><div class="sv-sheet" id="svsheet" hidden></div></div></section>';
    }
    return h;
  }, 5, 'films');

  /* ---------- behaviour ---------- */
  var io = null, liked = {};
  try { liked = JSON.parse(LS.get('mt-likes') || '{}'); } catch (e) { liked = {}; }
  function still() { return document.documentElement.dataset.motion === 'off'; }
  function load(v) { if (!v.src && v.dataset.src) v.src = v.dataset.src; }
  function playV(v) { if (still()) return; load(v); var p = v.play(); if (p && p.catch) p.catch(function () {}); v.closest('.sv').classList.add('playing'); }
  function pauseV(v) { v.pause(); v.closest('.sv').classList.remove('playing'); }
  function setupFeed() {
    var feed = document.getElementById('svfeed'); if (!feed) return;
    if (io) io.disconnect();
    io = new IntersectionObserver(function (en) {
      en.forEach(function (x) {
        var v = x.target.querySelector('video'); if (!v) return;
        if (x.isIntersecting && x.intersectionRatio >= 0.65) { playV(v); var m = MT.byId(x.target.dataset.sv); if (m && !x.target.dataset.seen) { x.target.dataset.seen = '1'; MT.track('play', 'short: ' + (m.title || '')); } }
        else pauseV(v);
        /* load the next clip's file shortly before it is needed */
        if (x.isIntersecting) { var nx = x.target.nextElementSibling; if (nx) { var nv = nx.querySelector('video'); if (nv) { nv.preload = 'metadata'; load(nv); } } }
      });
    }, { root: feed, threshold: [0, 0.65, 1] });
    feed.querySelectorAll('.sv').forEach(function (a) { io.observe(a); });
    refreshLikes();
  }
  function paintLike(id, n, on) {
    document.querySelectorAll('[data-sv-like="' + id + '"]').forEach(function (b) { b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
    document.querySelectorAll('[data-lc="' + id + '"]').forEach(function (i) { i.textContent = n; });
  }
  var counts = {};
  function refreshLikes() {
    Object.keys(liked).forEach(function (id) { paintLike(id, counts[id] || 1, true); });
    if (window.MTDB && MTDB.on) MTDB.likeCounts().then(function (rows) {
      (rows || []).forEach(function (r) { counts[r.short_id] = Number(r.n) || 0; counts['srv' + r.short_id] = 1; paintLike(r.short_id, counts[r.short_id], !!liked[r.short_id]); });
    }).catch(function () { /* likes stay on this device until the database function exists */ });
  }
  function like(id) {
    var on = !liked[id]; if (on) liked[id] = true; else delete liked[id]; LS.set('mt-likes', JSON.stringify(liked));
    var n = counts['srv' + id] ? Math.max(0, (counts[id] || 0) + (on ? 1 : -1)) : (on ? 1 : 0);
    counts[id] = n; paintLike(id, n, on);
    if (window.MTDB && MTDB.on) MTDB.toggleLike(id).then(function (r) {
      if (!r) return; var row = Array.isArray(r) ? r[0] : r;
      if (row && row.count != null) { counts[id] = Number(row.count); counts['srv' + id] = 1; paintLike(id, counts[id], !!row.liked); if (row.liked) liked[id] = true; else delete liked[id]; LS.set('mt-likes', JSON.stringify(liked)); }
    }).catch(function () {});
    if (MT.sfx) MT.sfx('click');
  }
  function sheet(id) {
    var sh = document.getElementById('svsheet'); if (!sh) return;
    var m = MT.byId(id);
    sh.hidden = false; sh.innerHTML = '<div class="sv-sh"><div class="sv-sh-h"><b>' + esc(MT.sec('sv_comment')) + '</b><button type="button" class="ibtn" data-sv-close="1" aria-label="' + esc(MT.sec('sv_close')) + '">' + MT.I.close + '</button></div><div class="sv-list" id="svlist" aria-live="polite"><p class="muted">…</p></div>' +
      '<form class="sv-form" id="svform" data-id="' + esc(id) + '" novalidate><p class="muted" style="margin:0;font-size:.85rem">' + esc(MT.sec('sv_pn')) + '</p><input class="in" id="svn" maxlength="40" placeholder="' + esc(MT.sec('sv_name')) + '" autocomplete="given-name"><textarea class="in" id="svm" rows="3" maxlength="300" placeholder="' + esc(MT.sec('sv_msg')) + '" required></textarea>' +
      '<label class="tog"><input type="checkbox" id="svc"><span>' + esc(MT.sec('sv_agree')) + '</span></label><button class="btn btn-b btn-sm" type="submit">' + esc(MT.sec('sv_send')) + '</button><p class="muted" id="svr" role="status" style="margin:0"></p></form></div>';
    var list = document.getElementById('svlist');
    if (window.MTDB && MTDB.on) MTDB.listShortComments(id).then(function (rows) {
      list.innerHTML = rows.length ? rows.map(function (r) { return '<div class="sv-c"><b>' + esc(r.name || '') + '</b><p>' + esc(r.message) + '</p></div>'; }).join('') : '<p class="muted">' + esc(MT.sec('sv_none')) + '</p>';
    }).catch(function () { list.innerHTML = '<p class="muted">' + esc(MT.sec('sv_off')) + '</p>'; });
    else list.innerHTML = '<p class="muted">' + esc(MT.sec('sv_none')) + '</p>';
    setTimeout(function () { var t = document.getElementById('svm'); if (t && innerWidth > 720) t.focus(); }, 60);
  }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-sv-tap],[data-sv-like],[data-sv-com],[data-sv-share],[data-sv-mute],[data-sv-close],[data-film-play],.vposter[aria-label]'); if (!t) return;
    if (t.dataset.svTap !== undefined) { var a = t.closest('.sv'), v = a.querySelector('video'); load(v); if (v.paused) { v.play().catch(function () {}); a.classList.add('playing'); } else pauseV(v); return; }
    if (t.dataset.svLike) return like(t.dataset.svLike);
    if (t.dataset.svCom) return sheet(t.dataset.svCom);
    if (t.dataset.svClose !== undefined) { var sh = document.getElementById('svsheet'); if (sh) { sh.hidden = true; sh.innerHTML = ''; } return; }
    if (t.dataset.svMute !== undefined) { var v2 = t.closest('.sv').querySelector('video'); v2.muted = !v2.muted; document.querySelectorAll('#svfeed video').forEach(function (x) { x.muted = v2.muted; }); document.querySelectorAll('[data-sv-mute]').forEach(function (b) { b.setAttribute('aria-pressed', v2.muted ? 'true' : 'false'); }); return; }
    if (t.dataset.svShare) {
      var m = MT.byId(t.dataset.svShare), url = location.origin + location.pathname + '#shorts', data = { title: m && m.title || document.title, text: m && m.desc || '', url: url };
      if (navigator.share) navigator.share(data).catch(function () {}); else MT.copy(url, MT.sec('sv_copied'));
      MT.track('social', 'share short'); return;
    }
    if (t.dataset.filmPlay) {
      var box = t.closest('.film'), m2 = MT.byId(t.dataset.filmPlay); if (!m2) return;
      var vid = document.createElement('video'); vid.src = MT.urlOf(m2); vid.controls = true; vid.autoplay = true; vid.playsInline = true; vid.preload = 'auto'; vid.setAttribute('aria-label', m2.title || '');
      box.innerHTML = ''; box.appendChild(vid); vid.play().catch(function () {}); MT.track('play', 'film: ' + (m2.title || '')); return;
    }
    /* a link film: swap the stored poster for the real player, only now */
    var box2 = t.closest('.video[data-vsrc]');
    if (box2) { var f = document.createElement('iframe'); f.src = box2.dataset.vsrc + (box2.dataset.vsrc.indexOf('?') < 0 ? '?autoplay=1' : '&autoplay=1'); f.title = box2.dataset.vt || ''; f.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture'; f.allowFullscreen = true; box2.innerHTML = ''; box2.appendChild(f); }
  });
  document.addEventListener('submit', function (e) {
    var f = e.target.closest && e.target.closest('#svform'); if (!f) return; e.preventDefault();
    var msg = document.getElementById('svr'), text = document.getElementById('svm').value.trim();
    if (!text) { msg.textContent = MT.sec('sv_msg'); return; }
    if (!document.getElementById('svc').checked) { msg.textContent = MT.sec('sv_agree'); return; }
    if (!(window.MTDB && MTDB.on)) { msg.textContent = MT.sec('sv_off'); return; }
    var last = +LS.get('mt-svlast') || 0; if (Date.now() - last < 20000) { msg.textContent = '…'; return; }
    MTDB.submitShortComment(f.dataset.id, { name: document.getElementById('svn').value.trim(), message: text.slice(0, 300) }).then(function () { LS.set('mt-svlast', String(Date.now())); f.reset(); msg.textContent = MT.sec('sv_sent'); MT.track('comment', 'short'); }, function () { msg.textContent = MT.sec('sv_off'); });
  });
  MT.on('site:rendered', setupFeed);
})();
