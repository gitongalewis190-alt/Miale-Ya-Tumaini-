/* Scroll-effect review: screenshots at several scroll depths for each scroll level. Usage: node tools/scrollshots.js [outdir]   (serves on :8125) */
const { chromium } = require('playwright'), { spawn } = require('child_process'), fs = require('fs');
const out = process.argv[2] || '/tmp/mt-shots/scroll'; fs.mkdirSync(out, { recursive: true });
(async () => {
  const srv = spawn('node', ['tools/serve.js', '8125'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 900));
  const b = await chromium.launch();
  for (const [motion, level] of [['max', 'extreme'], ['rich', 'immersive'], ['rich', 'refined'], ['off', 'extreme']]) {
    const c = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' });
    await c.route('**/config.js', r => r.fulfill({ body: 'window.MT_CONFIG={devOpenAdmin:true}', contentType: 'application/javascript' }));
    await c.addInitScript(({ motion, level }) => { try { const s = JSON.parse(localStorage.getItem('mt-s') || '{}'); s.look = { motion, design: { system: 'signature', scroll: level } }; localStorage.setItem('mt-s', JSON.stringify(s)); localStorage.setItem('mt-welcomed', '1'); localStorage.setItem('mt-motion-asked', '1'); } catch (e) {} }, { motion, level });
    const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.goto('http://localhost:8125/'); await p.waitForSelector('#qexit'); await p.waitForTimeout(1200);
    const lv = await p.evaluate(() => document.documentElement.dataset.scroll + '/' + document.documentElement.dataset.depth + '/' + document.querySelectorAll('.sig-ent').length);
    console.log(motion, level, '->', lv, 'errors:', errs.join('|') || 'none');
    for (const y of [0, 700, 1500, 2300]) { await p.evaluate(y => scrollTo({ top: y, behavior: 'instant' }), y); await p.waitForTimeout(500); await p.screenshot({ path: `${out}/${motion}-${level}-${y}.png` }); }
    await c.close();
  }
  await b.close(); srv.kill();
})();
