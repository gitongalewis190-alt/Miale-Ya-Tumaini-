/* Miale ya Tumaini · admin-modules/aihand.js
   "Open in an AI tool": under the prompt in Images > Altered version, one clear button per tool (ChatGPT, Gemini, Claude, Copilot, Grok,
   Perplexity, Meta AI). A click (1) copies the prompt and, where the browser allows, the picture too, and (2) opens the tool, with the
   prompt already typed in where that tool supports it. Pictures cannot travel inside a web address, so when the picture could not be
   copied the page says so plainly, saves it to Downloads and asks the person to attach it. On phones, "Share with the picture" opens the
   system share sheet with the picture and prompt together. The tool order is remembered on this device (most used first), and "My tools"
   hides the ones this person does not have. The PICTURE SENT is always the faces-hidden copy, as in the Download button next to it.
   Nothing is sent from this site to any AI company: the person's own browser opens their own account. */
(function () {
  'use strict';
  var MT = window.MT, A = MT && MT.adm; if (!A) return;
  var $ = MT.$, $$ = MT.$$, esc = MT.esc, LS = MT.LS, KEY = 'mt-ai';

  var TOOLS = [
    { id: 'chatgpt', n: 'ChatGPT', u: 'https://chatgpt.com/?q=', pre: 1, img: 1, note: 'Makes and edits pictures. Opens with the prompt typed in.' },
    { id: 'gemini', n: 'Gemini', u: 'https://gemini.google.com/app', pre: 0, img: 1, note: 'Makes and edits pictures. Paste the prompt in.' },
    { id: 'copilot', n: 'Copilot', u: 'https://copilot.microsoft.com/?q=', pre: 1, img: 1, note: 'Makes pictures. Opens with the prompt typed in.' },
    { id: 'grok', n: 'Grok', u: 'https://grok.com/?q=', pre: 1, img: 1, note: 'Makes pictures. Opens with the prompt typed in.' },
    { id: 'meta', n: 'Meta AI', u: 'https://www.meta.ai/', pre: 0, img: 1, note: 'Makes pictures. Paste the prompt in.' },
    { id: 'claude', n: 'Claude', u: 'https://claude.ai/new?q=', pre: 1, img: 0, note: 'Does not paint pictures. Good for improving the prompt or checking the result.' },
    { id: 'perplexity', n: 'Perplexity', u: 'https://www.perplexity.ai/?q=', pre: 1, img: 0, note: 'Does not paint pictures. Good for ideas and wording.' }
  ];
  function st() { var s; try { s = JSON.parse(LS.get(KEY) || '{}'); } catch (e) { s = {}; } s.use = s.use || {}; s.hide = s.hide || {}; return s; }
  function put(s) { LS.set(KEY, JSON.stringify(s)); }
  /* most used first; ties keep the default order; tools the person said they do not have are hidden */
  function ordered(all) { var s = st(); return TOOLS.map(function (t, i) { return { t: t, i: i, c: s.use[t.id] || 0 }; }).filter(function (x) { return all || !s.hide[x.t.id]; }).sort(function (a, b) { return b.c - a.c || a.i - b.i; }).map(function (x) { return x.t; }); }
  MT.aiOrder = function () { return ordered(false).map(function (t) { return t.n; }); };
  MT.aiTools = TOOLS;

  function block() {
    var s = st(), top = ordered(false), mine = ordered(true);
    return '<div class="ai-hand" id="aihand"><div class="ai-h"><b>Open it in an AI tool</b><span class="muted">One tap copies the prompt and opens the tool.</span></div>' +
      '<div class="ai-tools">' + top.map(function (t, i) { var c = s.use[t.id] || 0; return '<button type="button" class="ai-t' + (i === 0 && c ? ' fav' : '') + '" data-ai="' + t.id + '"><span class="ai-mk" aria-hidden="true">' + esc(t.n.charAt(0)) + '</span><span class="ai-n"><b>Open in ' + esc(t.n) + '</b><small>' + esc(t.pre ? 'Prompt pre-filled' : 'Prompt copied, you paste it') + (c ? ' · used ' + c + '×' : '') + '</small></span></button>'; }).join('') + '</div>' +
      (navigator.canShare ? '<div class="ai-share"><button type="button" class="btn btn-sm btn-ghost" data-ai-share>Share with the picture (phone share sheet)</button></div>' : '') +
      '<div class="ai-out" id="aiout" role="status" aria-live="polite" hidden></div>' +
      '<details class="ai-mine"><summary>My tools</summary><p class="muted">Untick the ones you do not use. The most used move to the top by themselves.</p>' + mine.map(function (t) { return '<label class="tog"><input type="checkbox" data-ai-have="' + t.id + '"' + (s.hide[t.id] ? '' : ' checked') + '><span>' + esc(t.n) + ' <small class="muted">' + esc(t.note) + '</small></span></label>'; }).join('') + '</details></div>';
  }
  function inject() {
    var d = $('#libdlg'); if (!d || $('#aihand', d)) return;
    var pr = $('#libprompt', d); if (!pr) return; var li = pr.closest('li'), act = $('.lib-actions', li); if (!act) return;
    act.insertAdjacentHTML('afterend', block());
  }
  new MutationObserver(function () { inject(); }).observe(document.body, { childList: true, subtree: true });

  /* the open photo's stored file: the same faces-hidden copy the Download button saves */
  function picBlob() { var m = A.lib && A.lib.openId && MT.byId(A.lib.openId()); if (!m) return Promise.reject(new Error('no picture')); if (m.blob instanceof Blob) return Promise.resolve(m.blob); return fetch(MT.urlOf(m)).then(function (r) { return r.blob(); }); }
  function picUrl() { var m = A.lib && A.lib.openId && MT.byId(A.lib.openId()); return m ? MT.urlOf(m) : ''; }
  function toPng(blob) {
    return new Promise(function (res, rej) { var u = URL.createObjectURL(blob), im = new Image(); im.onload = function () { var c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight; c.getContext('2d').drawImage(im, 0, 0); c.toBlob(function (b) { URL.revokeObjectURL(u); b ? res(b) : rej(new Error('png')); }, 'image/png'); }; im.onerror = function () { rej(new Error('img')); }; im.src = u; });
  }
  function say(html, bad) { var o = $('#aiout'); if (!o) return; o.hidden = false; o.className = 'ai-out' + (bad ? ' warn' : ''); o.innerHTML = html; }
  function save(blob, name) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 600); }

  function go(tool) {
    var pr = $('#libprompt'), text = pr ? pr.value : ''; if (!text) { MT.toast('Choose a style first', 'err'); return; }
    var imgP = picBlob(); imgP.catch(function () {});
    var pngP = imgP.then(toPng); pngP.catch(function () {});
    var s = st(); s.use[tool.id] = (s.use[tool.id] || 0) + 1; put(s);
    var link = tool.u + (tool.pre && text.length < 1800 ? encodeURIComponent(text) : '');
    var copied = 'none';
    /* both calls happen inside the click, so the browser treats them as the person's own action */
    var clip;
    try {
      if (navigator.clipboard && window.ClipboardItem) clip = navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([text], { type: 'text/plain' }), 'image/png': pngP })]).then(function () { copied = 'both'; });
      else if (navigator.clipboard) clip = navigator.clipboard.writeText(text).then(function () { copied = 'text'; });
    } catch (e) { clip = null; }
    var w = window.open(link, '_blank'); try { if (w) w.opener = null; } catch (e) {}
    var done = function () {
      var steps;
      if (copied === 'both') steps = '<b>Copied the prompt and the picture.</b> In ' + esc(tool.n) + ', ' + (tool.pre ? 'the prompt is already typed in. ' : '') + 'press paste (Ctrl+V, or hold and tap Paste) in the message box. If only one of them appears, use the Copy and Download buttons above.';
      else {
        /* the fallback: the picture could not be copied, so ask the person to attach it */
        steps = '<b>Almost there. Please add the picture yourself.</b> ' + (copied === 'text' ? 'The prompt is copied. ' : 'Copy the prompt with the button above. ') + 'This browser would not copy the picture, so it is saved to your Downloads as <i>faces-hidden.jpg</i>. In ' + esc(tool.n) + ', paste the prompt and attach that file.';
        imgP.then(function (b) { save(b, 'faces-hidden.jpg'); }, function () { say('<b>Could not read the picture.</b> Use “Download the picture with faces hidden” above, then attach it in ' + esc(tool.n) + '.', true); });
      }
      say(steps + (w ? '' : ' <br><b>The tool did not open.</b> Your browser blocked the new tab. <a href="' + esc(link) + '" target="_blank" rel="noopener noreferrer">Open ' + esc(tool.n) + '</a>.') + '<div class="ai-fine">The picture is the faces-hidden copy. ' + esc(tool.note) + '</div>', copied === 'none' && !w);
      MT.logAct && MT.logAct('Opened an altered-photo prompt in ' + tool.n); MT.toast('Opened ' + tool.n, 'ok');
      var o = $('#aihand'); if (o) { var keep = $('#aiout').innerHTML, cls = $('#aiout').className; o.outerHTML = block(); say(keep); $('#aiout').className = cls; }
    };
    (clip || Promise.resolve()).then(done, function () { done(); });
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ai],[data-ai-share]'); if (!b || !b.closest('#libdlg')) return;
    if (b.dataset.ai) { var t = TOOLS.filter(function (x) { return x.id === b.dataset.ai; })[0]; if (t) go(t); return; }
    var pr = $('#libprompt'); if (!pr) return;
    picBlob().then(function (bl) {
      var f = new File([bl], 'faces-hidden.jpg', { type: bl.type || 'image/jpeg' }), data = { files: [f], text: pr.value, title: 'Picture and prompt' };
      if (navigator.canShare && navigator.canShare(data)) return navigator.share(data).then(function () { MT.logAct && MT.logAct('Shared an altered-photo prompt'); });
      say('This device cannot share a picture together with text. Use one of the tool buttons.', true);
    }).catch(function () {});
  });
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el.dataset || el.dataset.aiHave === undefined) return;
    var s = st(); if (el.checked) delete s.hide[el.dataset.aiHave]; else s.hide[el.dataset.aiHave] = 1; put(s);
    var o = $('#aihand'); if (o) { var keep = $('#aiout') && !$('#aiout').hidden ? $('#aiout').innerHTML : ''; o.outerHTML = block(); if (keep) say(keep); var d = $('#aihand details'); if (d) d.open = true; }
  });
})();
