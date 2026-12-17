// Meta playtest: name prompt, wardrobe purchase, achievements board, 3D skin in kitchen.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const base = process.argv[2] ?? 'http://localhost:4173/';
const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await page.goto(base); await page.waitForTimeout(1500);
await page.keyboard.press('Enter'); await page.waitForTimeout(500); // Play -> name prompt
await page.keyboard.type('Ngọc Sương'); await page.waitForTimeout(200);
await page.screenshot({ path: 'playtest-out/mt-1-name.png' });
await page.keyboard.press('Enter'); await page.waitForTimeout(600);
// give coins and open wardrobe
await page.evaluate(() => { const a = window.__app; a.save.current().coins = 300; a.save.persist(); a.showTitle(); });
await page.waitForTimeout(300);
await page.click('text=Tủ đồ'); await page.waitForTimeout(400); await page.mouse.move(5, 5); await page.waitForTimeout(100);
await page.click('.skin-card >> nth=1'); await page.waitForTimeout(400);
await page.screenshot({ path: 'playtest-out/mt-2-shop.png' });
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
await page.click('text=Thành tích'); await page.waitForTimeout(400);
await page.screenshot({ path: 'playtest-out/mt-3-ach.png' });
await page.keyboard.press('Escape'); await page.waitForTimeout(300);
await page.screenshot({ path: 'playtest-out/mt-4-title.png' });
console.log(await page.evaluate(() => JSON.stringify({ name: window.__app.save.current().name, coins: window.__app.save.current().coins, eq: window.__app.save.current().equipped })));
console.log('Console errors:', errs.length ? errs : 'none');
await b.close();
