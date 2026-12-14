/* Miale ya Tumaini · tools/shoot.js  (development only; never loaded by the site, not in sw.js SHELL)
   Visual and safety harness for REDESIGN-PLAN.md section 7. Node + the Playwright that ships on the dev machines.

   node tools/shoot.js --smoke                 390 + 1440, light, still + rich, en, no photos + seeded photos
   node tools/shoot.js --full                  the whole matrix (slow)
   node tools/shoot.js --baseline              write tools/baseline/ (Classic reference: #main html + two viewport shots)
   node tools/shoot.js --check-classic         compare Classic against tools/baseline/ (html must match, pixels <= 0.5 %)
   Options: --phase <name>   output folder name under the scratch dir (default "adhoc")
            --out <dir>      output root (default: $SHOTS or /tmp/mt-shots)
            --design signature|classic   (default: whatever the site defaults to)
            --only <w>x<theme>x<motion>x<lang>x<photos>   run one case, e.g. 390xlightxrichxenxseed
   Exit code 1 when any assertion fails. */
const { chromium } = require('playwright');
const { spawn, spawnSync } = require('child_process');
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const arg = (k, d) => { const i = process.argv.indexOf('--' + k); return i < 0 ? d : (process.argv[i + 1] && !process.argv[i + 1].startsWith('--') ? process.argv[i + 1] : true); };
const PORT = +arg('port', 8123), BASE = 'http://localhost:' + PORT + '/index.html';
const OUT = path.join(arg('out', process.env.SHOTS || '/tmp/mt-shots'), String(arg('phase', 'adhoc')));
const DESIGN = arg('design', '');
const BASEDIR = path.join(__dirname, 'baseline');
fs.mkdirSync(OUT, { recursive: true });

/* ---------- seed: runs inside the page. Every programme and pillar gets a consented photo; one extra photo has NO consent ---------- */
const SEED = async () => {
  const mk = (txt, col) => new Promise(res => { const c = document.createElement('canvas'); c.width = 1200; c.height = 1500; const x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, 1200, 1500); x.fillStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(600, 620, 260, 0, 7); x.fill(); x.fillStyle = '#222'; x.font = 'bold 90px sans-serif'; x.textAlign = 'center'; x.fillText(txt, 600, 1320); c.toBlob(b => res(b), 'image/jpeg', .85); });
  const cols = ['#7a9e7e', '#c98b5d', '#5d7fa6', '#a66d8a', '#8a8f4a', '#b3564f'];
  const S = MT.S(); const P = MT.get('programmes'), PL = MT.get('pillars'); const ids = {};
  let n = 0;
  async function put(label, cat, consent) { const id = 'seed-' + (++n) + '-' + label.replace(/\W/g, ''); await MT.mPut({ id, kind: 'image', cat, consent, title: label, desc: label, blob: await mk(label, cols[n % cols.length]), date: Date.now() }); return id; }
  for (let i = 0; i < P.length; i++) MT.setItemImg('programmes', i, await put('Programme ' + (i + 1), 'programmes', true));
  for (let i = 0; i < PL.length; i++) MT.setItemImg('pillars', i, await put('Pillar ' + (i + 1), 'programmes', true));
  const hero = await put('Hero', 'programmes', true); S.slots.hero = hero;
  S.cats.kids = []; S.cats.moments = [];
  for (let i = 0; i < 4; i++) { const g = await put('Moment ' + (i + 1), 'moments', true); S.cats.moments.push(g); }
  const secret = await put('NOCONSENT', 'kids', false); S.cats.kids.push(secret); /* a child photo without consent: must never reach the public page */
  MT.saveS(); await MT.loadMedia();
  return { secret };
};

/* ---------- assertions, run inside the page ---------- */
const CHECK = (opts) => {
  const out = [], vw = innerWidth;
  const add = (ok, msg) => { if (!ok) out.push(msg); };
  const de = document.documentElement;
  add(de.scrollWidth <= vw + 1, 'horizontal scroll: scrollWidth ' + de.scrollWidth + ' > ' + vw);
  const over = [...document.querySelectorAll('#main h1, #main h2, #main h3, .btn')].filter(e => e.offsetParent && e.scrollWidth > e.clientWidth + 2).map(e => (e.id || e.className || e.tagName) + ':' + e.textContent.trim().slice(0, 24));
  add(!over.length, 'text overflows its box: ' + over.slice(0, 4).join(' | '));
  const zero = [...document.querySelectorAll('.count')].filter(e => /^0(\D|$)/.test(e.textContent.trim()) && e.dataset.count !== '0').map(e => e.dataset.count);
  add(!zero.length, '.count shows 0: ' + zero.join(','));
  if (opts.secret) add(!document.documentElement.outerHTML.includes(opts.secret) && ![...document.images].some(i => i.src && i.dataset && i.dataset.id === opts.secret), 'un-consented photo id appears in the page');
  if (opts.secretBlob) add(![...document.querySelectorAll('img')].some(i => i.alt === 'NOCONSENT'), 'un-consented photo rendered');
  const help = document.getElementById('help');
  if (document.getElementById('main') && !opts.maint) add(!!help && help.offsetHeight > 0 && getComputedStyle(help).visibility !== 'hidden', '#help missing or hidden');
  const q = document.getElementById('qexit');
  if (q) { const r = q.getBoundingClientRect(); add(Math.max(r.width, r.height) >= 44 && Math.min(r.width, r.height) >= 24, 'Leave quickly too small ' + Math.round(r.width) + 'x' + Math.round(r.height)); const el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); add(!!el && (el === q || q.contains(el)), 'Leave quickly covered by ' + (el && (el.id || el.className))); } else add(false, 'Leave quickly (#qexit) missing');
  const noalt = [...document.querySelectorAll('#main img, #site img')].filter(i => !i.hasAttribute('alt')).length; add(!noalt, noalt + ' images without alt');
  const nameless = [...document.querySelectorAll('button, a[href], input, select, textarea')].filter(e => e.offsetParent && !(e.getAttribute('aria-label') || e.getAttribute('aria-labelledby') || e.textContent.trim() || e.title || (e.labels && e.labels.length) || e.getAttribute('placeholder'))).map(e => e.id || e.className || e.tagName);
  add(!nameless.length, 'no accessible name: ' + nameless.slice(0, 5).join(' | '));
  return out;
};

/* ---------- helpers ---------- */
let server;
async function up() { server = spawn('node', [path.join(__dirname, 'serve.js'), String(PORT)], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 900)); }
async function ctx(b, c) {
  const x = await b.newContext({ viewport: { width: c.w, height: c.w < 600 ? 844 : 900 }, colorScheme: c.theme, reducedMotion: 'no-preference', deviceScaleFactor: 1 });
  await x.route('**/config.js', r => r.fulfill({ body: 'window.MT_CONFIG={devOpenAdmin:true}', contentType: 'application/javascript' }));
  await x.addInitScript(({ c, design }) => {
    try {
      if (!sessionStorage.getItem('mt-seeded-init')) { sessionStorage.setItem('mt-seeded-init', '1'); }
      let s = {}; try { s = JSON.parse(localStorage.getItem('mt-s') || '{}') || {}; } catch (e) {}
      s.look = Object.assign({}, s.look || {}, { motion: c.motion }); if (design) s.look.design = Object.assign({}, s.look.design || {}, { system: design });
      localStorage.setItem('mt-s', JSON.stringify(s)); localStorage.setItem('mt-theme', c.theme); localStorage.setItem('mt-lang', c.lang);
      localStorage.setItem('mt-welcomed', '1'); localStorage.setItem('mt-motion-asked', '1');
    } catch (e) {}
  }, { c, design: DESIGN === 'classic' ? 'classic' : DESIGN === 'signature' ? 'signature' : '' });
  return x;
}
async function open(b, c) {
  const x = await ctx(b, c), p = await x.newPage(), errs = [];
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errs.push('console.' + m.type() + ': ' + m.text().slice(0, 160)); });
  p.on('requestfailed', r => errs.push('requestfailed: ' + r.url().slice(-60)));
  p.on('console', m => { const t = m.text(); if (m.type() === 'error' && /Content Security Policy|Refused to/.test(t)) errs.push('CSP: ' + t.slice(0, 140)); });
  await p.goto(BASE); await p.waitForFunction(() => window.MT && document.querySelector('#main section'), null, { timeout: 15000 });
  let secret = null;
  if (c.photos === 'seed') { secret = (await p.evaluate(SEED)).secret; await p.reload(); await p.waitForFunction(() => window.MT && document.querySelector('#main section')); }
  /* ready = the safety button exists and the DOM has been quiet for 400 ms (modules add their parts after the first render) */
  await p.waitForFunction(() => document.getElementById('qexit'), null, { timeout: 8000 }).catch(() => {});
  await p.evaluate(() => new Promise(res => { let t = setTimeout(done, 400); const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(done, 400); }); mo.observe(document.body, { childList: true, subtree: true }); setTimeout(done, 5000); function done() { mo.disconnect(); res(); } }));
  await p.waitForTimeout(c.motion === 'off' ? 100 : 1200);
  /* reveal everything so a full-page capture is honest (scroll through, as a visitor would) */
  await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 450) { scrollTo(0, y); await new Promise(r => setTimeout(r, 40)); } scrollTo(0, 0); });
  await p.waitForTimeout(600);
  return { x, p, errs, secret };
}
const name = c => [c.w, c.theme, c.motion, c.lang, c.photos].join('x');

async function runCase(b, c, results) {
  const { x, p, errs, secret } = await open(b, c);
  const fails = errs.slice().concat(await p.evaluate(CHECK, { secret, secretBlob: c.photos === 'seed' }));
  if (fails.length) fails.push('state: ' + JSON.stringify(await p.evaluate(() => ({ main: document.querySelector('#main').children.length, sections: [...document.querySelectorAll('#main > section')].map(s => s.id).join(','), qexit: !!document.getElementById('qexit'), ready: document.readyState, hash: location.hash }))));
  const f = path.join(OUT, name(c));
  await p.screenshot({ path: f + '-top.png' });
  await p.screenshot({ path: f + '-full.png', fullPage: true });
  results.push({ c: name(c), fails });
  console.log((fails.length ? 'FAIL ' : 'ok   ') + name(c) + (fails.length ? '\n   - ' + fails.join('\n   - ') : ''));
  await x.close();
}

/* Classic reference. #main HTML is normalised (dates, random ids) so a diff means a real change. */
const norm = h => h.replace(/\s+/g, ' ').replace(/data-id="[^"]*"/g, 'data-id=""').replace(/\b(blob:[^"')]+)/g, 'blob:').replace(/\d{1,2}:\d{2}/g, 'hh:mm').replace(/> </g, '><');
async function classicState(b, w) {
  const { x, p } = await open(b, { w, theme: 'light', motion: 'off', lang: 'en', photos: 'none' });
  await p.evaluate(() => { document.documentElement.dataset.design = 'classic'; });
  const html = norm(await p.evaluate(() => document.querySelector('#main').innerHTML));
  const shot = path.join(OUT, 'classic-' + w + '.png'); await p.screenshot({ path: shot });
  await x.close(); return { html, shot };
}
const diffPct = (a, b2) => { const r = spawnSync('python3', ['-I', '-c', 'import sys\nfrom PIL import Image, ImageChops\na=Image.open(sys.argv[1]).convert("RGB");b=Image.open(sys.argv[2]).convert("RGB")\nif a.size!=b.size: print(100.0)\nelse:\n  d=ImageChops.difference(a,b).convert("L").point(lambda v:255 if v>8 else 0);print(100.0*sum(d.histogram()[255:])/(a.size[0]*a.size[1]))', a, b2]); return parseFloat(r.stdout.toString()); };

(async () => {
  await up();
  const b = await chromium.launch(); const results = [];
  try {
    if (arg('baseline', false)) {
      fs.mkdirSync(BASEDIR, { recursive: true });
      for (const w of [1440, 390]) { const s = await classicState(b, w); fs.writeFileSync(path.join(BASEDIR, 'classic-main-' + w + '.html'), s.html); fs.copyFileSync(s.shot, path.join(BASEDIR, 'classic-' + w + '.png')); console.log('baseline written for', w, s.html.length, 'chars'); }
    } else if (arg('check-classic', false)) {
      for (const w of [1440, 390]) {
        const s = await classicState(b, w), want = fs.readFileSync(path.join(BASEDIR, 'classic-main-' + w + '.html'), 'utf8');
        const same = s.html === want; const pct = diffPct(path.join(BASEDIR, 'classic-' + w + '.png'), s.shot);
        const ok = same && pct <= 0.5; results.push({ c: 'classic-' + w, fails: ok ? [] : [(same ? '' : 'html differs; ') + 'pixel diff ' + pct.toFixed(2) + '%'] });
        console.log((ok ? 'ok   ' : 'FAIL ') + 'classic ' + w + ' html ' + (same ? 'same' : 'DIFFERENT') + ', pixels ' + pct.toFixed(2) + '%');
        if (!same) { fs.writeFileSync(path.join(OUT, 'classic-' + w + '.now.html'), s.html); }
      }
    } else {
      let cases = [];
      const ws = arg('full', false) ? [320, 390, 768, 1024, 1440, 1920] : [390, 1440];
      const themes = arg('full', false) ? ['light', 'dark'] : ['light'], motions = arg('full', false) ? ['off', 'rich'] : ['off', 'rich'], langs = arg('full', false) ? ['en', 'sw'] : ['en'];
      for (const w of ws) for (const theme of themes) for (const motion of motions) for (const lang of langs) for (const photos of ['none', 'seed']) cases.push({ w, theme, motion, lang, photos });
      const only = arg('only', ''); if (only) { const [w, theme, motion, lang, photos] = only.split('x'); cases = [{ w: +w, theme, motion, lang, photos }]; }
      for (const c of cases) await runCase(b, c, results);
    }
  } finally { await b.close(); server.kill(); }
  const bad = results.filter(r => r.fails.length); console.log('\n' + (results.length - bad.length) + '/' + results.length + ' passed; screenshots in ' + OUT); process.exit(bad.length ? 1 : 0);
})();
