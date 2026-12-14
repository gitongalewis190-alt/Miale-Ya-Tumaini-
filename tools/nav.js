/* Navigation acceptance (P2): keyboard-only run, and touch emulation on Pixel 7 and iPhone 14.
   Usage: node tools/nav.js     Serves the site on :8124 itself, so it can run beside shoot.js. */
const { chromium, devices } = require('playwright'), { spawn } = require('child_process');
const U = 'http://localhost:8124/?design=signature', fails = [];
const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
const open = async (ctx) => { const p = await ctx.newPage(); await p.addInitScript(() => { try { localStorage.setItem('mt-motion-asked', '1'); } catch (e) {} }); await p.goto(U); await p.waitForSelector('#qexit'); await p.waitForTimeout(900); return p; };
const exitFree = (p) => p.evaluate(() => { const q = document.getElementById('qexit'); if (!q) return false; const r = q.getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!e && (e === q || q.contains(e)); });
(async () => {
  const srv = spawn('node', ['tools/serve.js', '8124'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 900));
  const b = await chromium.launch();
  /* keyboard only, desktop */
  { const c = await b.newContext({ viewport: { width: 1440, height: 900 } }), p = await open(c);
    await p.focus('#a11ybtn'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => !document.getElementById('comfort').hidden), 'Enter on Comfort opens it');
    ok(await exitFree(p), 'Leave quickly uncovered with Comfort open');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => document.getElementById('comfort').hidden && document.activeElement.id === 'a11ybtn'), 'Esc closes Comfort and returns focus to its button');
    const trig = p.locator('.mg-trig').first(); await trig.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    ok(await p.evaluate(() => !document.getElementById('mega').hidden), 'Enter opens the mega menu');
    ok(await exitFree(p), 'Leave quickly uncovered with the mega menu open');
    await p.keyboard.press('Escape'); await p.waitForTimeout(300);
    ok(await p.evaluate(() => document.getElementById('mega').hidden), 'Esc closes the mega menu');
    const seq = []; await p.evaluate(() => document.activeElement.blur()); for (let i = 0; i < 6; i++) { await p.keyboard.press('Tab'); seq.push(await p.evaluate(() => { const e = document.activeElement, r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; })); }
    ok(seq.every(Boolean), 'the first six Tab stops are all visible');
    await c.close(); }
  /* touch: Pixel 7 and iPhone 14 */
  for (const name of ['Pixel 7', 'iPhone 14']) {
    const c = await b.newContext({ ...devices[name] }), p = await open(c);
    await p.tap('#burger, .burger'); await p.waitForTimeout(700);
    ok(await p.evaluate(() => document.getElementById('nav').classList.contains('open')), name + ': tap opens the menu');
    ok(await p.evaluate(() => document.querySelector('main').inert === true), name + ': page behind is inert');
    ok(await p.locator('.sig-menu-foot a[href^="tel:"]').count() > 0, name + ': help lines are in the menu');
    ok(await exitFree(p), name + ': Leave quickly uncovered with the menu open');
    const sz = await p.evaluate(() => [...document.querySelectorAll('#nav.open a, #nav.open .burger, .burger')].filter(e => e.offsetParent).map(e => Math.min(e.getBoundingClientRect().height)).filter(h => h < 44).length);
    ok(sz === 0, name + ': every menu target is at least 44px tall');
    await p.tap('.burger'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => !document.getElementById('nav').classList.contains('open') && !document.querySelector('main').inert), name + ': tapping the button closes it and frees the page');
    await p.tap('#a11ybtn'); await p.waitForTimeout(400);
    ok(await exitFree(p), name + ': Leave quickly uncovered with Comfort open');
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), name + ': no sideways scroll');
    await c.close();
  }
  await b.close(); srv.kill();
  console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\nnavigation checks passed'); process.exit(fails.length ? 1 : 0);
})();
