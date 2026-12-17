// Market playtest: walk the street, read a stall card, open the garden, plant + harvest.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const base = process.argv[2] ?? 'http://localhost:4173/';
const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await page.goto(base); await page.waitForTimeout(1500);
await page.evaluate(() => { const a = window.__app; const s = a.save.current(); s.name = 'Test'; s.coins = 200; s.levels['1-1'] = { stars: 2, best: 200, plays: 1 }; a.save.persist(); a.showTitle(); });
await page.waitForTimeout(300);
await page.click('text=Đi chợ'); await page.waitForTimeout(800);
await page.screenshot({ path: 'playtest-out/mk-1-enter.png' });
const hold = async (k, ms) => { await page.keyboard.down(k); await page.waitForTimeout(ms); await page.keyboard.up(k); await page.waitForTimeout(250); };
await hold('KeyW', 400); // up to the stall row
await page.screenshot({ path: 'playtest-out/mk-2-stall.png' });
await hold('KeyD', 2200);
await page.screenshot({ path: 'playtest-out/mk-3-locked.png' });
await hold('KeyA', 3000); // back past the entrance to the (closed) garden gate
await page.screenshot({ path: 'playtest-out/mk-4-gate.png' });
await page.evaluate(() => { const a = window.__app; a.save.current().levels['1-3'] = { stars: 1, best: 1, plays: 1 }; a.save.persist(); a.market.refresh(a.marketState()); });
await hold('KeyA', 900);
await page.screenshot({ path: 'playtest-out/mk-5-garden.png' });
await page.keyboard.press('Space'); await page.waitForTimeout(400);
await page.screenshot({ path: 'playtest-out/mk-6-seeds.png' });
await page.keyboard.press('Enter'); await page.waitForTimeout(400); // mint
const st = await page.evaluate(() => JSON.stringify({ coins: window.__app.save.current().coins, garden: window.__app.save.current().garden }));
console.log(st);
// fast-forward: make the plant ripe, harvest
await page.evaluate(() => { const a = window.__app; const p = a.save.current().garden.plots.find((x) => x); if (p) p.at -= 3600_000; a.market.refresh(a.marketState()); });
await page.waitForTimeout(300);
await page.screenshot({ path: 'playtest-out/mk-7-ripe.png' });
await page.keyboard.press('Space'); await page.waitForTimeout(500);
console.log(await page.evaluate(() => JSON.stringify({ coins: window.__app.save.current().coins, h: window.__app.save.current().stats.harvests })));
await page.screenshot({ path: 'playtest-out/mk-8-harvest.png' });
await page.keyboard.press('Escape'); await page.waitForTimeout(500);
console.log('mode', await page.evaluate(() => window.__app.mode));
console.log('Console errors:', errs.length ? errs : 'none');
await b.close();
