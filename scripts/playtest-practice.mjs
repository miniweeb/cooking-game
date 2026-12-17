// Practice/tutorial playtest: run the 1-1 tutorial with the bot, screenshot guide states, confirm return to brief.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const base = process.argv[2] ?? 'http://localhost:4173/';
const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1280, height: 720 } });
const errs = []; page.on('pageerror', (e) => errs.push(String(e))); page.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
await page.goto(base); await page.waitForTimeout(1500);
await page.evaluate(() => { localStorage.clear(); window.__app.levelId = '1-1'; window.__app.startBrief(); });
await page.waitForTimeout(600);
await page.screenshot({ path: 'playtest-out/pr-0-brief.png' });
await page.evaluate(() => window.__app.startPractice('cream_cake')); await page.waitForTimeout(2600);
await page.screenshot({ path: 'playtest-out/pr-1-move.png' });
await page.keyboard.down('KeyD'); await page.waitForTimeout(900); await page.keyboard.up('KeyD'); await page.waitForTimeout(400);
await page.screenshot({ path: 'playtest-out/pr-2-crate.png' });
console.log('Console errors:', errs.length ? errs : 'none');
await b.close();
