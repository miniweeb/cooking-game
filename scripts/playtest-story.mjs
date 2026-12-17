// Story playtest: start day 1 on a fresh profile, screenshot the opening scene lines, skip, check brief appears.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const base = process.argv[2] ?? 'http://localhost:4173/';
const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await page.goto(base); await page.waitForTimeout(1500);
await page.evaluate(() => window.__app.startLevel('1-1')); await page.waitForTimeout(1200);
await page.screenshot({ path: 'playtest-out/story-1.png' });
for (let i = 0; i < 5; i++) { await page.keyboard.press('Enter'); await page.waitForTimeout(150); await page.keyboard.press('Enter'); await page.waitForTimeout(500); }
await page.screenshot({ path: 'playtest-out/story-2.png' });
await page.keyboard.press('Escape'); await page.waitForTimeout(800);
await page.screenshot({ path: 'playtest-out/story-3.png' });
await page.evaluate(() => window.__app.replayWorld(1)); await page.waitForTimeout(800);
console.log('mode', await page.evaluate(() => window.__app.mode), 'seen', await page.evaluate(() => JSON.parse(localStorage.getItem('cloud9.save')).slots[0].scenesSeen));
console.log('Console errors:', errs.length ? errs : 'none');
await b.close();
