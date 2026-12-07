/* ARTEN SHELL: position, triggers and UI of the assistant. NO content, NO Chama code.
   Extracted from assets/arten/arten-ui.js (cloud.md 10.2 to 10.4, Appendix A). Zero dependencies, one global: window.ArtenShell.

   The shell owns:  the floating ASK button (strip, halo, flower, ASK typing nudge), when it shows and hides, the zoom open and
                    close, the panel frame (header, context pill, Ask/Do switch, body, composer), the thinking state.
   The host owns:   everything that goes INSIDE the body (answers, commands, cards) and what happens on submit.
   Hook points:     config.renderBody(mode), config.onSubmit(q, api), config.onBodyClick(event, api). See ARTEN_SHELL_SPEC.md. */
(function () {
  'use strict';
  if (window.ArtenShell) return;

  const DEFAULTS = {
    name: 'ARTEN',
    askLabel: 'Ask ARTEN',                 /* accessible name of the floating button */
    closeLabel: 'Close ARTEN',
    modes: [{ id: 'ask', label: 'Ask' }, { id: 'do', label: 'Do' }],   /* one entry hides the switch */
    defaultMode: 'ask',
    composerModes: ['ask'],                /* modes that show the composer */
    placeholder: 'Ask, or type / for a task',
    sendLabel: 'Send',
    thinkingLabel: 'Thinking…',
    offlineLabel: 'Offline.',
    nudgeWord: 'ASK',                      /* the word the button types */
    iconSrc: 'assets/flower.jpg',          /* the image: swap this for the new image */
    ringColor: '40, 90, 255',              /* "r, g, b" of the breathing rings and thinking rings */
    ready: () => true,                     /* false hides the button (signed out, loading) */
    blocked: () => false,                  /* extra reason to hide the button right now (a host gate, a tour, a lock) */
    hideBodyClasses: [],                   /* body classes that hide the button, e.g. ['no-tabs','gate-on','menu-open'] */
    overlaySelector: '[aria-modal="true"], dialog[open]',   /* anything matching this on screen hides the button */
    nudgeAllowed: () => true,              /* gate for the idle ASK nudge (the Chama app only allows it beside the app guide) */
    subline: () => '',                     /* header subtitle, e.g. "Chama name · role" */
    pill: () => '',                        /* html for the row under the header, '' hides it */
    renderBody: () => '',                  /* (mode) => html string. THE CONTENT HOOK. */
    onSubmit: null,                        /* (q, api) => html string | Promise<html string> | undefined */
    onBodyClick: null,                     /* (event, api) for clicks inside the body */
    onModeChange: null, onOpen: null, onClose: null,
    rightButton: null,                     /* { label, html, onTap(api) } optional 44px button at the right of the header */
    idleMs: 3000, minThinkMs: 450
  };

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ICON = {
    back: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    send: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
  };
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('a-rm');

  /* ---------- colour helpers (the theme is derived from CSS variables --brand, --brand-deep, --surface) ---------- */
  const hexToRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const toHex = arr => '#' + arr.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, k) => { const X = hexToRgb(a), Y = hexToRgb(b); return toHex(X.map((v, i) => v + (Y[i] - v) * k)); };
  const hexOf = v => { v = String(v || '').trim(); if (/^#[0-9a-f]{6}$/i.test(v)) return v.toLowerCase(); const m = /^rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(v); return m ? toHex([+m[1], +m[2], +m[3]]) : null; };
  const lum = hex => { const c = hexToRgb(hex).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
  const contrast = (a, b) => { const X = lum(a), Y = lum(b); return (Math.max(X, Y) + .05) / (Math.min(X, Y) + .05); };

  function mount(userCfg) {
    const C = Object.assign({}, DEFAULTS, userCfg || {});
    const OVERLAY_Q = C.overlaySelector;
    let strip, fab, canvas, typedEl, advText, haloBody, unit;

    /* ================= the floating button =================
       POSITION: fixed, centred, app-frame wide, 64 px high strip, button flush RIGHT, 10 px above the bottom navigation
       (bottom = --nav-h + 10px + safe area). The strip itself ignores pointer events; only the button takes taps. */
    function build() {
      strip = document.createElement('div'); strip.className = 'adv-strip'; strip.hidden = true;
      strip.innerHTML = `<button class="fab" id="advisor" type="button" aria-label="${esc(C.askLabel)}"><span class="halo-body" aria-hidden="true"></span><span class="halo-cap" aria-hidden="true"></span><span class="unit"><canvas id="flower" width="240" height="240" aria-hidden="true"></canvas><span class="adv-text" aria-hidden="true"><span id="typed"></span></span></span></button>`;
      document.body.appendChild(strip);
      fab = strip.querySelector('#advisor'); canvas = strip.querySelector('#flower'); typedEl = strip.querySelector('#typed');
      advText = fab.querySelector('.adv-text'); haloBody = fab.querySelector('.halo-body'); unit = fab.querySelector('.unit');
      fab.addEventListener('click', () => { if (UI.animating) return; UI.open({ mode: C.defaultMode }); });
    }

    function themeFromHost() {
      const cs = getComputedStyle(document.documentElement), g = n => hexOf(cs.getPropertyValue(n));
      const brand = g('--brand') || '#0b6b4d', deep = g('--brand-deep') || '#06402e', surface = g('--surface') || '#ffffff';
      return { dark: document.documentElement.dataset.mode === 'dark', surface, brand, deep, fl: hexToRgb(mix(brand, '#ffffff', .45)), fd: hexToRgb(deep) };
    }
    function applyTheme() {
      const th = themeFromHost(), r = document.documentElement.style, body = th.dark ? th.deep : th.brand;
      let ask = '#ffffff';
      for (let k = .35; k <= 1.001; k += .05) { const c = mix(toHex(th.fl), '#ffffff', k); if (contrast(c, body) >= 4.5) { ask = c; break; } }
      r.setProperty('--body', body); r.setProperty('--ask', ask); r.setProperty('--halo', mix(th.surface, th.brand, th.dark ? .18 : .12));
      window.__flowerPalette = { light: th.fl, dark: th.fd };
      if (window.__setFlowerPalette) window.__setFlowerPalette(window.__flowerPalette);
    }

    /* ================= the flower: background removal, petal ripple, breathing rings, theme recolour ================= */
    const Flower = {
      ready: false, paletteKey: '', phase: 0, running: false, raf: 0, last: 0, speed: 1, target: 1,
      init() {
        const px = Math.min(240, Math.max(104, Math.ceil(52 * (window.devicePixelRatio || 1))));
        canvas.width = canvas.height = px;
        const ctx = canvas.getContext('2d'), S = canvas.width, half = S / 2, R_OUT = half * 0.72, ROT = (Math.PI * 2) / 30, BREATH_PERIOD = 3.2,
          OMEGA = (Math.PI * 2) / BREATH_PERIOD, BREATH_AMOUNT = 0.17, RIPPLE = 2, PETAL_OFFSET = Math.PI / 8, RING_LIFE = 1.6;
        const img = new Image();
        img.onload = () => {
          const w = img.naturalWidth, h = img.naturalHeight, tmp = document.createElement('canvas'); tmp.width = w; tmp.height = h;
          const tctx = tmp.getContext('2d'); tctx.drawImage(img, 0, 0); const d = tctx.getImageData(0, 0, w, h).data;
          const src = new Uint8ClampedArray(w * h * 4); let minx = w, maxx = 0, miny = h, maxy = 0;
          /* white (or near white) background becomes transparent */
          for (let i = 0, p = 0; i < w * h; i++, p += 4) {
            const m = Math.min(d[p], d[p + 1], d[p + 2]), a = Math.max(0, Math.min(1, (232 - m) / 36));
            src[p] = d[p]; src[p + 1] = d[p + 1]; src[p + 2] = d[p + 2]; src[p + 3] = a * 255;
            if (a > 0.5) { const x = i % w, y = (i / w) | 0; if (x < minx) minx = x; if (x > maxx) maxx = x; if (y < miny) miny = y; if (y > maxy) maxy = y; }
          }
          const cxs = (minx + maxx) / 2, cys = (miny + maxy) / 2, Rs = Math.max(maxx - minx, maxy - miny) / 2, limit = Rs * 1.02;
          for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (Math.hypot(x - cxs, y - cys) > limit) src[(y * w + x) * 4 + 3] = 0;
          const srcBase = src.slice(); let palette = window.__flowerPalette || null;
          const recolor = p => {
            if (p) palette = p; if (!palette) return; const L_ = palette.light, D_ = palette.dark;
            for (let i = 0; i < w * h * 4; i += 4) {
              const al = srcBase[i + 3]; if (al === 0) { src[i + 3] = 0; continue; }
              const L = (0.3 * srcBase[i] + 0.59 * srcBase[i + 1] + 0.11 * srcBase[i + 2]) / 255, k = Math.round(Math.min(1, Math.max(0, (L - 0.3) / 0.4)) * 15) / 15;
              src[i] = D_[0] + (L_[0] - D_[0]) * k; src[i + 1] = D_[1] + (L_[1] - D_[1]) * k; src[i + 2] = D_[2] + (L_[2] - D_[2]) * k; src[i + 3] = al;
            }
            this.render(this.phase, true); this.paletteKey = String(palette.light) + '|' + String(palette.dark);
          };
          window.__setFlowerPalette = p => { window.__flowerPalette = p; recolor(p); };
          const out = ctx.createImageData(S, S), o = out.data, rings = []; let lastPeakIndex = -1;
          /* polar position of every pixel computed once; sin/cos from a table; pixels outside the flower skipped */
          const N = 4096, TWO_PI = Math.PI * 2, K = N / TWO_PI, SIN = new Float32Array(N), COS = new Float32Array(N);
          for (let i = 0; i < N; i++) { SIN[i] = Math.sin(i / K); COS[i] = Math.cos(i / K); }
          const lut = (T, a) => T[((a * K) | 0) & (N - 1)];
          const idx = [], RR = [], TH = [], EDGE = [];
          for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
            const dx = x + 0.5 - half, dy = y + 0.5 - half, r = Math.hypot(dx, dy) / R_OUT;
            if (r > 1.25) continue;
            idx.push((y * S + x) * 4); RR.push(r); TH.push(Math.atan2(dy, dx) + TWO_PI * 8); EDGE.push(Math.max(0, Math.min(1, (1.25 - r) / 0.1)));
          }
          const nIdx = idx.length, I = Int32Array.from(idx), Rr = Float32Array.from(RR), Th = Float32Array.from(TH), Ed = Float32Array.from(EDGE);
          const drawRings = phase => {
            const peakIndex = Math.floor((phase - BREATH_PERIOD / 4) / BREATH_PERIOD);
            if (peakIndex !== lastPeakIndex && phase >= BREATH_PERIOD / 4) { lastPeakIndex = peakIndex; rings.push(phase); }
            while (rings.length && phase - rings[0] > RING_LIFE) rings.shift();
            for (const born of rings) { const age = (phase - born) / RING_LIFE; ctx.beginPath(); ctx.arc(half, half, R_OUT * (1.0 + 0.22 * age), 0, Math.PI * 2); ctx.strokeStyle = `rgba(${C.ringColor}, ${0.55 * (1 - age)})`; ctx.lineWidth = 1.8 * S / 240; ctx.stroke(); }
          };
          this.render = (phase, still) => {
            const rot = (phase * ROT) % TWO_PI, breathG = 0.03 * Math.sin(OMEGA * phase), base = (OMEGA * phase) % TWO_PI + TWO_PI * 8, scaleK = Rs;
            for (let j = 0; j < nIdx; j++) {
              const th = Th[j] - rot, oi = I[j];
              const p = (lut(COS, 8 * (th - PETAL_OFFSET) + TWO_PI * 64) + 1) / 2;
              const wave = lut(SIN, base - RIPPLE * th + TWO_PI * 16);
              const srcR = (Rr[j] * scaleK) / (1 + breathG + BREATH_AMOUNT * wave * p * p);
              const sx = (cxs + srcR * lut(COS, th) + .5) | 0, sy = (cys + srcR * lut(SIN, th) + .5) | 0;
              if (sx < 0 || sy < 0 || sx >= w || sy >= h) { o[oi + 3] = 0; continue; }
              const si = (sy * w + sx) * 4;
              o[oi] = src[si]; o[oi + 1] = src[si + 1]; o[oi + 2] = src[si + 2]; o[oi + 3] = src[si + 3] * Ed[j];
            }
            ctx.putImageData(out, 0, 0); if (!still) drawRings(phase);
          };
          recolor(); this.paletteKey = this.paletteKey || 'base'; this.ready = true; this.render(0, true); UI.paintMarks(true); this.sync();
        };
        img.src = C.iconSrc;
        /* a touch startles the flower: instant 12x speed, then it settles by itself (~3 s) */
        const startle = () => { this.speed = Math.max(this.speed, 12); };
        fab.addEventListener('pointerenter', startle); fab.addEventListener('pointerdown', startle);
      },
      /* no frames while the app is hidden, while the panel is open, or while the button is not on screen */
      sync() {
        const want = this.ready && !reduce() && !document.hidden && !UI.isOpen && strip && !strip.hidden && !fab.classList.contains('away');
        if (want && !this.running) { this.running = true; this.last = performance.now(); this.raf = requestAnimationFrame(n => this.loop(n)); }
        if (!want && this.running) { this.running = false; cancelAnimationFrame(this.raf); }
      },
      loop(now) {
        if (!this.running) return;
        const dt = Math.min(0.05, (now - this.last) / 1000);
        if (dt >= 1 / 30) {   /* 30 frames a second cap */
          this.last = now; this.speed += (this.target - this.speed) * Math.min(1, dt * (this.speed > this.target ? 1.1 : 3)); this.phase += dt * this.speed; this.render(this.phase);
        }
        this.raf = requestAnimationFrame(n => this.loop(n));
      }
    };

    /* ================= TRIGGER 1: the idle ASK nudge =================
       3 s quiet -> halo stretches (380 ms) -> the word types (3 x 150 ms) -> word and caret hold 2000 ms -> ONE swap: the caret
       goes as the text fades (200 ms) while the halo contracts (260 ms). Restarts on ANY activity. Never plays while the panel is
       open, the app is hidden, the button is hidden or 'away', or reduced motion is on. */
    const Ask = {
      curW: 56, busy: false, idleT: 0, lastQuiet: Date.now(), L: 96, STRETCH: 380, TYPE: 150, HOLD: 2000, FADE: 200, CONTRACT: 260, measure: null,
      widthFor(s) { if (!this.measure) { const c = document.createElement('canvas').getContext('2d'); this.measure = x => { const cs = getComputedStyle(advText); c.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; return c.measureText(x).width + 4; }; } return s ? 58 + this.measure(s) + 14 : 56; },
      setWidth(w) { this.curW = w; const s = Math.max(0, Math.min(1, (w - 56) / this.L)); haloBody.style.transform = `scaleX(${s})`; unit.style.transform = `translate3d(${-this.L * s}px, 0, 0)`; },
      tween(to, ms, ease) { return new Promise(res => { const from = this.curW, t0 = performance.now(); const step = now => { const k = Math.min(1, (now - t0) / ms); this.setWidth(from + (to - from) * ease(k)); if (k < 1) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); }); },
      sleep: ms => new Promise(r => setTimeout(r, ms)),
      async play() {
        if (reduce() || this.busy || UI.isOpen || strip.hidden || fab.classList.contains('away') || document.hidden) return;
        if (!C.nudgeAllowed()) { this.lastQuiet = Date.now(); this.schedule(); return; }
        this.busy = true; const word = C.nudgeWord;
        await this.tween(this.widthFor(word), this.STRETCH, k => 1 - Math.pow(1 - k, 3));
        await this.sleep(60);
        for (let i = 1; i <= word.length; i++) { typedEl.textContent = word.slice(0, i); if (i < word.length) await this.sleep(this.TYPE); }
        advText.classList.add('blink'); await this.sleep(this.HOLD); advText.classList.remove('blink');
        typedEl.classList.add('nocaret'); typedEl.style.transition = `opacity ${this.FADE}ms ease-out`; typedEl.style.opacity = '0';
        await this.tween(56, this.CONTRACT, k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2));
        typedEl.textContent = ''; typedEl.style.transition = 'none'; typedEl.style.opacity = '1'; typedEl.classList.remove('nocaret');
        this.busy = false; this.lastQuiet = Date.now(); this.schedule();
      },
      schedule() {
        clearTimeout(this.idleT); if (this.busy || document.hidden) return;
        this.idleT = setTimeout(() => { if (this.busy) return; if (Date.now() - this.lastQuiet >= C.idleMs) this.play(); else this.schedule(); }, Math.max(0, C.idleMs - (Date.now() - this.lastQuiet)));
      },
      poke() { this.lastQuiet = Date.now(); this.schedule(); }
    };

    /* ================= WHEN THE BUTTON SHOWS =================
       Shown only while: the host is ready, the panel is closed, no host gate, no body class from hideBodyClasses, no overlay on
       screen, no other modal dialog. Hidden while a text field has focus (the 'away' rule, below). */
    function shouldShow() {
      if (!C.ready() || UI.isOpen || C.blocked()) return false;
      const b = document.body.classList;
      if (C.hideBodyClasses.some(c => b.contains(c))) return false;
      if (OVERLAY_Q && [...document.querySelectorAll(OVERLAY_Q)].some(el => !el.closest('#artenRoot') && el.offsetParent !== null)) return false;
      return true;
    }
    function shouldShowIgnoringOpen() { const o = UI.isOpen; UI.isOpen = false; const s = shouldShow(); UI.isOpen = o; return s; }
    function syncVisible() {
      if (!strip) return;
      const page = shouldShowIgnoringOpen();
      if (strip.hidden === page) { strip.hidden = !page; document.body.classList.toggle('arten-strip-on', page); if (page) Ask.poke(); }
      strip.classList.toggle('under-arten', UI.isOpen);   /* the page keeps its padding while open: only the icon turns invisible */
      Flower.sync(); UI.paintMarks();
    }

    /* ================= the panel ================= */
    const UI = {
      isOpen: false, animating: false, root: null, feed: [], anim: null, mode: C.defaultMode, pending: null, stale: true,
      get api() { return API; },
      ensure() {
        if (this.root) return this.root;
        const r = document.createElement('div'); r.id = 'artenRoot'; r.className = 'closed'; r.inert = true; r.setAttribute('aria-hidden', 'true');
        const multi = C.modes.length > 1, rb = C.rightButton;
        r.innerHTML = `<div class="ar-panel" role="dialog" aria-modal="true" aria-labelledby="arName"><div class="ar-content">
<header class="ar-head"><button type="button" class="ar-hb" data-arten="close" aria-label="${esc(C.closeLabel)}">${ICON.back}</button><span class="ar-mark" aria-hidden="true"><canvas width="80" height="80"></canvas></span><div class="ar-t"><b id="arName">${esc(C.name)}</b><small id="arSub"></small></div>${rb ? `<button type="button" class="ar-hb" data-arten="right" aria-label="${esc(rb.label || '')}">${rb.html || ''}</button>` : ''}</header>
<div class="ar-pill" id="arPill"></div>
${multi ? `<div class="ar-switch" role="tablist">${C.modes.map(m => `<button type="button" role="tab" data-arten="mode" data-v="${esc(m.id)}">${esc(m.label)}</button>`).join('')}<span class="ar-thumb" aria-hidden="true"></span></div>` : ''}
<p class="ar-offline" id="arOff" hidden>${esc(C.offlineLabel)}</p>
<div class="ar-body" id="arBody" aria-live="polite"></div>
<form class="ar-composer" id="arForm"><textarea id="arQ" rows="1" maxlength="400" placeholder="${esc(C.placeholder)}" aria-label="${esc(C.askLabel)}" enterkeyhint="send"></textarea><button type="submit" class="ar-send" aria-label="${esc(C.sendLabel)}">${ICON.send}</button></form>
</div></div>`;
        document.body.appendChild(r); this.root = r;
        const q = r.querySelector('#arQ'), body = r.querySelector('#arBody');
        r.querySelector('#arForm').addEventListener('submit', e => { e.preventDefault(); this.submit(); });
        q.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.submit(); } });
        q.addEventListener('input', e => { const el = e.target; el.style.height = 'auto'; el.style.height = Math.min(130, el.scrollHeight) + 'px'; });   /* grows to ~5 lines */
        /* swipe left or right on the body changes mode (60 px) */
        let x0 = null;
        body.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; }, { passive: true });
        body.addEventListener('touchend', e => { if (x0 == null || C.modes.length < 2) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 60) { const i = C.modes.findIndex(m => m.id === this.mode); this.setMode(C.modes[Math.max(0, Math.min(C.modes.length - 1, i + (dx < 0 ? 1 : -1)))].id); } }, { passive: true });
        body.addEventListener('click', e => { if (C.onBodyClick) C.onBodyClick(e, API); });
        return r;
      },
      paintMark() { const c = this.root && this.root.querySelector('.ar-mark canvas'); if (!c || !Flower.ready) return; const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(canvas, 0, 0, c.width, c.height); },
      /* any <canvas class="arten-mark"> the host places anywhere shows a still copy of the flower, repainted on theme change */
      paintMarks(force) {
        if (!Flower.ready) return;
        document.querySelectorAll('canvas.arten-mark').forEach(c => {
          if (!force && c.dataset.p === Flower.paletteKey) return;
          const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(canvas, 0, 0, c.width, c.height);
          c.dataset.p = Flower.paletteKey; if (c.parentElement) c.parentElement.classList.add('painted');
        });
      },
      paint() { this.paintHead(); this.paintBody(); },
      paintHead() {
        if (!this.root) return;
        const sub = this.root.querySelector('#arSub'); if (sub) sub.textContent = C.subline() || '';
        const pill = this.root.querySelector('#arPill'); if (pill) pill.innerHTML = C.pill() || '';
        this.root.querySelectorAll('[data-arten="mode"]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.v === this.mode)));
        const sw = this.root.querySelector('.ar-switch'); if (sw) sw.dataset.mode = this.mode, (sw.style.setProperty('--i', Math.max(0, C.modes.findIndex(m => m.id === this.mode))), sw.style.setProperty('--n', C.modes.length));
        this.root.querySelector('#arForm').hidden = !C.composerModes.includes(this.mode);
        this.root.querySelector('#arOff').hidden = navigator.onLine !== false;
        this.paintMark();
      },
      paintBody() {
        if (!this.root) return; const b = this.root.querySelector('#arBody'); this.stale = false;
        const feed = C.composerModes.includes(this.mode) ? this.feed.map(m => {
          if (m.who === 'me') return `<div class="ar-me${m.anim ? ' ar-in-me' : ''}">${esc(m.q)}</div>`;
          if (m.who === 'thinking') return `<div class="ar-thinking" role="status"><span class="ar-tf" aria-hidden="true"><i></i><i></i><canvas width="80" height="80"></canvas></span><span class="ar-tt">${esc(C.thinkingLabel)}</span></div>`;
          return `<div class="ar-ans${m.anim ? ' ar-in' : ''}">${m.html}</div>`;
        }).join('') : '';
        b.innerHTML = C.renderBody(this.mode) + feed;
        if (feed) b.scrollTop = b.scrollHeight;
        this.paintMarks(true); this.paintThinking();
      },
      paintThinking() { const c = this.root && this.root.querySelector('.ar-thinking canvas'); if (!c || !Flower.ready) return; const x = c.getContext('2d'); x.clearRect(0, 0, 80, 80); x.drawImage(canvas, 0, 0, 80, 80); },
      prewarm() {
        if (this.isOpen || !C.ready()) return;
        const run = () => { if (this.isOpen || !C.ready()) return; this.ensure(); if (this.stale !== false) this.paint(); };
        (window.requestIdleCallback || (f => setTimeout(f, 200)))(run, { timeout: 1500 });
      },
      /* ---------- the thinking state: question slides in, flower spins faster with rings, answer rises in ---------- */
      submit(qIn) {
        const el = this.root.querySelector('#arQ'), q = String(qIn != null ? qIn : el.value).trim(); if (!q) return;
        el.value = ''; el.style.height = '';
        this.settle();
        const id = Date.now().toString(36) + (this.seq = (this.seq || 0) + 1), still = reduce() || !this.isOpen;
        const me = { who: 'me', q, anim: !still }, think = { who: 'thinking', id };
        this.feed.push(me, think); if (this.feed.length > 100) this.feed.splice(0, this.feed.length - 100);
        this.paintBody();
        const t0 = performance.now(); let out;
        try { out = C.onSubmit ? C.onSubmit(q, API) : ''; } catch (e) { out = ''; }
        this.pending = { id, me };
        Promise.resolve(out).then(html => {
          if (!this.pending || this.pending.id !== id) return;
          setTimeout(() => this.answer(id, html), still ? 0 : Math.max(0, C.minThinkMs - (performance.now() - t0)));
        });
      },
      answer(id, html) {
        const k = this.feed.findIndex(m => m.who === 'thinking' && m.id === id); if (k < 0) return;
        if (this.pending && this.pending.id === id) this.pending = null;
        this.feed[k].who = 'ans'; this.feed[k].html = html == null ? '' : String(html); this.feed[k].anim = !(reduce() || !this.isOpen);
        this.paintBody(); this.feed.forEach(m => { m.anim = false; });
      },
      settle() { if (this.pending) { const p = this.pending; this.pending = null; const k = this.feed.findIndex(m => m.who === 'thinking' && m.id === p.id); if (k >= 0) this.feed.splice(k, 1); p.me.anim = false; } },
      setMode(m) {
        if (!C.modes.some(x => x.id === m)) return; const changed = this.mode !== m; this.mode = m; this.paint();
        if (changed) { if (C.onModeChange) C.onModeChange(m, API); if (this.root) this.root.querySelector('#arBody').scrollTop = 0; }
      },
      /* ---------- TRIGGER 2: tap. open and close are the zoom from / into the icon (cloud.md 10.3) ---------- */
      iconRect(from) {
        const src = from || null, u = src || (fab && !strip.hidden ? fab.querySelector('.unit') : null), r = u && u.getBoundingClientRect();
        if (!(r && r.width)) return { left: innerWidth - 72, top: innerHeight - 140, width: 56, height: 56, round: 28 };
        const side = Math.min(r.width, r.height, 56), round = !src || src.closest('#advisor') ? 28 : Math.min(28, r.height / 2);
        return { left: r.left, top: r.top, width: r.width, height: r.height, round, mark: { left: r.left + (r.width - side) / 2, top: r.top + (r.height - side) / 2, width: side, height: side } };
      },
      async open(opts) {
        if (!C.ready()) return; opts = opts || {};
        const r = this.ensure();
        if (this.isOpen) { if (opts.mode) this.setMode(opts.mode); if (opts.q) this.submit(opts.q); return; }
        if (this.animating) return;
        this.animating = true;
        this.mode = opts.mode && C.modes.some(m => m.id === opts.mode) ? opts.mode : C.defaultMode;
        const R0 = this.iconRect(opts.from); this.origin = R0;
        this.paint();
        const panel0 = r.querySelector('.ar-panel'), content0 = r.querySelector('.ar-content'), still = reduce() || !panel0.animate;
        const mk = r.querySelector('.ar-mark'), pr = panel0.getBoundingClientRect(), mr = mk ? mk.getBoundingClientRect() : null;
        this.markRect = mr ? { left: mr.left - pr.left, top: mr.top - pr.top, width: mr.width, height: mr.height } : null;
        if (!still) {   /* frame 1: the panel already sits on the icon, content transparent */
          const sx0 = R0.width / innerWidth, sy0 = R0.height / innerHeight;
          panel0.style.transform = `translate(${R0.left}px, ${R0.top}px) scale(${sx0}, ${sy0})`; panel0.style.borderRadius = `${R0.round / sx0}px / ${R0.round / sy0}px`; content0.style.opacity = '0';
        }
        this.isOpen = true; r.classList.remove('closed'); r.inert = false; r.removeAttribute('aria-hidden'); document.body.classList.add('arten-on');
        syncVisible();
        if (!still) await new Promise(res => requestAnimationFrame(() => requestAnimationFrame(res)));   /* frame 2: the zoom starts clean */
        if (opts.q) this.submit(opts.q);
        if (C.onOpen) C.onOpen(API);
        const panel = r.querySelector('.ar-panel'), content = r.querySelector('.ar-content');
        if (!panel.animate) { this.animating = false; this.afterOpen(); return; }
        if (reduce()) { this.anim = panel.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, easing: 'linear' }); }
        else {
          const sx = R0.width / innerWidth, sy = R0.height / innerHeight;
          panel.style.transform = ''; panel.style.borderRadius = ''; content.style.opacity = '';
          this.anim = panel.animate([
            { transform: `translate(${R0.left}px, ${R0.top}px) scale(${sx}, ${sy})`, borderRadius: `${R0.round / sx}px / ${R0.round / sy}px` },
            { transform: 'translate(0px, 0px) scale(1, 1)', borderRadius: '0px' }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' });
          content.animate([{ opacity: 0 }, { opacity: 0, offset: 120 / 320 }, { opacity: 1 }], { duration: 320, easing: 'linear', fill: 'backwards' });
          this.ghost(R0, true);
        }
        try { await this.anim.finished; } catch (e) {}
        this.animating = false; this.afterOpen();
      },
      afterOpen() { if (innerWidth > 720) { const q = this.root.querySelector('#arQ'); if (q && C.composerModes.includes(this.mode)) try { q.focus({ preventScroll: true }); } catch (e) {} } },
      /* the flower travels between the icon and the header mark */
      ghost(R0, opening) {
        const mark = this.root.querySelector('.ar-mark'); if (!mark || !Flower.ready) return;
        const M = (opening && this.markRect && this.markRect.width) ? this.markRect : mark.getBoundingClientRect(), g = document.createElement('canvas'); g.width = 80; g.height = 80; g.className = 'ar-ghost';
        g.getContext('2d').drawImage(canvas, 0, 0, 80, 80); document.body.appendChild(g);
        const G = R0.mark || R0, from = opening ? G : M, to = opening ? M : G; mark.style.visibility = 'hidden';
        const a = g.animate([{ transform: `translate(${from.left}px, ${from.top}px) scale(${from.width / 80}, ${from.height / 80})` }, { transform: `translate(${to.left}px, ${to.top}px) scale(${to.width / 80}, ${to.height / 80})` }],
          { duration: opening ? 380 : 320, easing: opening ? 'cubic-bezier(.16,1,.3,1)' : 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
        const done = () => { g.remove(); mark.style.visibility = ''; }; a.finished.then(done, done);
      },
      async close() {
        if (!this.isOpen) return;
        const r = this.root, panel = r.querySelector('.ar-panel'), content = r.querySelector('.ar-content');
        if (this.animating && this.anim) { try { this.anim.reverse(); await this.anim.finished; } catch (e) {} this.animating = false; return this.hide(); }   /* interrupted open reverses from the current frame */
        if (!panel.animate) return this.hide();
        this.animating = true;
        if (reduce()) { this.anim = panel.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120 }); }
        else {
          /* back into the icon where it is NOW (the page may have scrolled) */
          const page = shouldShowIgnoringOpen(), R0 = page ? this.iconRect(fab.querySelector('.unit')) : (this.origin || this.iconRect()), sx = R0.width / innerWidth, sy = R0.height / innerHeight;
          content.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 100, fill: 'forwards' });
          this.ghost(R0, false);
          this.anim = panel.animate([{ transform: 'translate(0px, 0px) scale(1, 1)', borderRadius: '0px' }, { transform: `translate(${R0.left}px, ${R0.top}px) scale(${sx}, ${sy})`, borderRadius: `${(R0.round || 28) / sx}px / ${(R0.round || 28) / sy}px` }],
            { duration: 320, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
        }
        try { await this.anim.finished; } catch (e) {}
        this.animating = false; this.hide();
        content.getAnimations().forEach(a => a.cancel()); panel.getAnimations().forEach(a => a.cancel());
      },
      hide() {
        this.settle(); this.isOpen = false;
        if (this.root) { this.root.classList.add('closed'); this.root.inert = true; this.root.setAttribute('aria-hidden', 'true'); }
        document.body.classList.remove('arten-on');
        if (C.onClose) C.onClose(API); syncVisible(); Ask.poke(); this.prewarm();
      }
    };

    /* what the host may call */
    const API = {
      open: o => UI.open(o), close: () => UI.close(), setMode: m => UI.setMode(m), refresh: () => UI.paint(),
      get isOpen() { return UI.isOpen; }, get mode() { return UI.mode; },
      answer: html => { UI.feed.push({ who: 'ans', html: String(html), anim: UI.isOpen && !reduce() }); UI.paintBody(); UI.feed.forEach(m => { m.anim = false; }); },
      clearFeed: () => { UI.feed.length = 0; UI.paintBody(); },
      sync: syncVisible, theme: applyTheme, el: () => UI.root, strip: () => strip, nudge: Ask, flower: Flower
    };

    /* ================= events ================= */
    document.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('[data-arten]'); if (!b || !b.closest('#artenRoot')) return;
      const k = b.dataset.arten;
      if (k === 'close') return UI.close();
      if (k === 'mode') return UI.setMode(b.dataset.v);
      if (k === 'right' && C.rightButton && C.rightButton.onTap) return C.rightButton.onTap(API);
    });
    /* Escape closes (the same zoom back) */
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && UI.isOpen) { e.preventDefault(); e.stopPropagation(); UI.close(); } }, true);
    addEventListener('online', () => UI.isOpen && UI.paintHead()); addEventListener('offline', () => UI.isOpen && UI.paintHead());
    /* any element with data-arten-open opens the panel from itself (the zoom starts from what was tapped) */
    document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('[data-arten-open]'); if (el) UI.open({ mode: el.dataset.artenOpen || C.defaultMode, from: el }); });

    /* ================= start ================= */
    build(); try { applyTheme(); } catch (e) {}
    Flower.init();
    new MutationObserver(() => { try { applyTheme(); } catch (e) {} }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode', 'data-accent', 'class'] });
    /* TRIGGER: activity of any kind restarts the 3 s quiet timer */
    ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'].forEach(ev => document.addEventListener(ev, () => Ask.poke(), { passive: true }));
    addEventListener('scroll', () => Ask.poke(), { passive: true });
    /* a text field gets focus: the button goes 'away' (the phone keyboard would sit on it); it returns 60 ms after typing ends */
    document.addEventListener('focusin', e => { if (e.target.matches && e.target.matches('input, textarea, select') && !e.target.closest('#artenRoot')) { fab.classList.add('away'); Flower.sync(); } });
    document.addEventListener('focusout', e => { if (!(e.target.matches && e.target.matches('input, textarea, select'))) return; setTimeout(() => { const a = document.activeElement; if (!(a && a.matches && a.matches('input, textarea, select'))) { fab.classList.remove('away'); Flower.sync(); } }, 60); });
    document.addEventListener('visibilitychange', () => { Flower.sync(); if (!document.hidden) Ask.poke(); });
    /* one cheap visibility check, only while the page is visible; it also heals a stuck 'away' state */
    setInterval(() => {
      if (document.hidden) return; syncVisible();
      const a = document.activeElement, typing = !!(a && a.matches && a.matches('input, textarea, select') && !a.closest('#artenRoot'));
      if (fab.classList.contains('away') && !typing) { fab.classList.remove('away'); Flower.sync(); }
    }, 300);
    syncVisible(); Ask.schedule();
    setTimeout(() => UI.prewarm(), 1500);
    window.ArtenShell.instance = API;
    return API;
  }

  window.ArtenShell = { mount, version: '1.0.0' };
})();
