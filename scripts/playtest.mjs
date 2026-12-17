// Playwright smoke playtest: opens the game, screenshots key screens, reports console errors.
// Usage: node scripts/playtest.mjs [baseUrl] [outDir]
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
import fs from 'node:fs';

const base = process.argv[2] ?? 'http://localhost:4173/';
const out = process.argv[3] ?? 'playtest-out';
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));

const shot = async (name) => page.screenshot({ path: `${out}/${name}.png` });
const wait = (ms) => page.waitForTimeout(ms);

await page.goto(base);
await wait(1500);
await shot('01-title');
await page.keyboard.press('Enter'); // -> level select
await wait(600);
await page.keyboard.press('Enter'); // -> 1-1 brief
await wait(800);
await shot('02-brief');
await page.keyboard.press('Enter');
await wait(2500);
// walk around a bit
await page.keyboard.down('KeyD');
await wait(600);
await page.keyboard.up('KeyD');
await page.keyboard.down('KeyW');
await wait(500);
await page.keyboard.up('KeyW');
await page.keyboard.press('Space');
await wait(300);
await shot('03-play-manual');
// bot run
await page.goto(base + '?bot&level=1-1');
for (let i = 0; i < 4; i++) {
  await wait(9000);
  await shot(`04-bot-${i}`);
}
// language switch via pause
await page.keyboard.press('Escape');
await wait(500);
await shot('05-pause');
const calls = await page.evaluate(() => window.__app.view.renderer.info.render.calls);
console.log('Draw calls:', calls);
const fps = await page.evaluate(
  () =>
    new Promise((res) => {
      let n = 0;
      const t0 = performance.now();
      const f = () => (++n < 120 ? requestAnimationFrame(f) : res((n / (performance.now() - t0)) * 1000));
      requestAnimationFrame(f);
    }),
);
console.log('FPS (headless, approx):', Math.round(fps));
console.log('Console errors:', errors.length ? errors : 'none');
await browser.close();
