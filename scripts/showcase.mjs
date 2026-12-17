// Renders the lab kitchen with every food on counters for a visual check.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const base = process.argv[2] ?? 'http://localhost:4173/';
const out = process.argv[3] ?? 'playtest-out';
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(base + '?lab&autostart');
await page.waitForTimeout(2500);
await page.evaluate(() => {
  const g = window.__app.game;
  const foods = window.__foods;
  const free = g.stations.filter((s) => s.type === 'counter' && !s.item);
  // put plates with many foods on free counters
  let i = 0;
  for (const f of foods) {
    const s = free[i++];
    if (!s) break;
    s.item = g.makeItem('food', f);
  }
  for (const st of g.stations) {
    if (st.type === 'oven' && !st.item) { const t = g.makeItem('tin'); t.contents = ['batter']; st.item = t; }
    if (st.type === 'pizzaOven') { const t = g.makeItem('peel'); t.contents = ['dough_sheet', 'tomato_chopped', 'cheese_grated']; st.item = t; }
    if (st.type === 'stove') { const t = g.makeItem('pot'); t.contents = ['milk', 'egg']; st.item = t; }
    if (st.type === 'fryer') st.item = g.makeItem('food', 'donut_rings');
    if (st.type === 'coffee') { const t = g.makeItem('cup'); t.brewing = true; st.item = t; }
    if (st.type === 'turntable') { const t = g.makeItem('plate'); t.contents = ['sponge', 'cream_whipped']; st.item = t; t.progress = 1; }
  }
});
await page.waitForTimeout(1500);
await page.screenshot({ path: `${out}/20-showcase.png` });
console.log('errors', errors.length ? errors : 'none');
await browser.close();
