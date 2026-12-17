// Screenshots of special states: fire, held items, results. Usage: node scripts/playtest-states.mjs [baseUrl] [outDir]
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
import fs from 'node:fs';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');

const base = process.argv[2] ?? 'http://localhost:4173/';
const out = process.argv[3] ?? 'playtest-out';
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
page.on('pageerror', (e) => errors.push(String(e)));
const wait = (ms) => page.waitForTimeout(ms);

await page.goto(base + '?autostart&level=1-1');
await wait(2500);
// set up a burning oven and a plated cake
await page.evaluate(() => {
  const g = window.__app.game;
  const oven = g.stations.find((s) => s.type === 'oven');
  const tin = g.makeItem('tin');
  tin.contents = ['charred'];
  oven.item = tin;
  g.ignite(oven);
  oven.fire = 1;
  const c = g.stations.find((s) => s.type === 'counter' && !s.item && s.x === 4 && s.y === 3);
  const plate = g.makeItem('plate');
  plate.contents = ['sponge', 'cream_whipped', 'strawberry_sliced'];
  c.item = plate;
  g.chefs[0].held = g.makeItem('extinguisher');
});
await page.keyboard.down('KeyE');
await wait(1200);
await page.screenshot({ path: `${out}/10-fire.png` });
await page.keyboard.up('KeyE');
// jump to the end
await page.evaluate(() => {
  const g = window.__app.game;
  g.score = 190;
  g.delivered = 5;
  g.timeLeft = 0.5;
});
await wait(4500);
await page.screenshot({ path: `${out}/11-result.png` });
// english
await page.evaluate(() => document.documentElement.lang);
console.log('Console errors:', errors.length ? errors : 'none');
await browser.close();
