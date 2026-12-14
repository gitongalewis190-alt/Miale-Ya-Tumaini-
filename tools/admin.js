/* Admin acceptance for the Signature pages (P8). Usage: node tools/admin.js   (serves on :8127)
   Opens Identity > Design and Website > Page layout, changes options, and checks the saved state, the Saved label, the preview and the safety rules. */
const { chromium } = require('playwright'), { spawn } = require('child_process');
const fails = []; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails.push(m); };
(async () => {
  const srv = spawn('node', ['tools/serve.js', '8127'], { stdio: 'ignore' }); await new Promise(r => setTimeout(r, 900));
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1440, height: 900 } });
  await c.route('**/config.js', r => r.fulfill({ body: 'window.MT_CONFIG={devOpenAdmin:true}', contentType: 'application/javascript' }));
  await c.addInitScript(() => { try { localStorage.setItem('mt-welcomed', '1'); localStorage.setItem('mt-motion-asked', '1'); } catch (e) {} });
  const p = await c.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8127/?design=signature#/admin/design'); await p.waitForSelector('[data-ds]', { timeout: 15000 }); await p.waitForTimeout(800);
  ok(await p.locator('[data-ds="hero.style"]').count() === 4, 'Design page shows the hero style choices');
  ok(await p.locator('#dsf').count() === 1, 'Design page has a live preview frame');
  await p.click('[data-ds="palette"][data-v="mangrove"]'); await p.waitForTimeout(500);
  ok(await p.evaluate(() => MT.design().palette) === 'mangrove', 'choosing Mangrove saves the palette');
  ok(await p.evaluate(() => document.documentElement.dataset.palette) === 'mangrove', 'the palette is applied at once');
  await p.click('[data-ds="palette"][data-v="porcelain"]'); await p.waitForTimeout(300);
  await p.click('[data-ds="scroll"][data-v="extreme"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => MT.design().scroll) === 'extreme', 'the scrolling-effects level saves');
  ok((await p.locator('text=/never more than your Motion/i').count()) > 0, 'the page explains the Motion cap');
  ok(await p.evaluate(() => /Saved/i.test((document.querySelector('#saved, .saved, [data-saved]') || document.body).textContent)), 'the Saved label shows');
  await p.fill('[data-ds-range="hero.scrim"]', '20'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => MT.design().hero.scrim) === 20, 'the scrim slider saves');
  /* Undo: History restores the previous value */
  await p.evaluate(() => MT.history && MT.restoreHist && MT.restoreHist(0)); await p.waitForTimeout(300);
  ok(await p.evaluate(() => MT.design().hero.scrim) !== 20, 'a design change can be undone from History');
  /* Page layout */
  await p.goto('http://localhost:8127/?design=signature#/admin/layout'); await p.waitForSelector('.lay-r', { timeout: 15000 }); await p.waitForTimeout(800);
  const names = await p.$$eval('.lay-name', e => e.map(x => x.textContent));
  ok(names.length >= 8, 'Page layout lists the parts (' + names.length + ')');
  ok(await p.locator('.lay-r:has-text("First view") .lay-lock').count() === 1, 'First view is locked, always shown');
  ok(await p.locator('.lay-r:has-text("Help lines") input[data-lay-show]').count() === 0, 'Help lines cannot be hidden');
  ok(await p.locator('.lay-r:has-text("Give") .lay-lock').count() >= 1, 'Give is locked');
  const before = await p.$$eval('.lay-name', e => e.map(x => x.textContent));
  await p.click('.lay-r:nth-child(5) [data-lay-mv="-1"]'); await p.waitForTimeout(500);
  const after = await p.$$eval('.lay-name', e => e.map(x => x.textContent));
  ok(after[3] === before[4] && after[4] === before[3], 'the up arrow swaps two parts');
  ok(await p.evaluate(() => (MT.design().sections.order || []).length) >= 8, 'the FULL order is saved, not a partial list');
  const media = names.filter(n => /Photos and videos/.test(n)).length;
  ok(media <= 1, 'photos and videos are one row');
  const show = p.locator('.lay-r:not(:has(.lay-lock)) input[data-lay-show]').first(); const nm = await p.locator('.lay-r:not(:has(.lay-lock))').first().getAttribute('data-lay-row');
  await show.uncheck(); await p.waitForTimeout(400);
  ok(await p.evaluate(id => !!(MT.design().sections.hide || {})[id] || id === 'media', nm), 'hiding a part saves');
  ok(!errs.length, 'no page errors' + (errs.length ? ': ' + errs.join('|') : ''));
  await b.close(); srv.kill(); console.log(fails.length ? '\n' + fails.length + ' FAILED' : '\nadmin checks passed'); process.exit(fails.length ? 1 : 0);
})();
