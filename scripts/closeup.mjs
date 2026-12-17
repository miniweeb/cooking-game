// Close-up renders of kitchen details (crates, counters, chefs) for visual review.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const base = process.argv[2] ?? 'http://localhost:4173/';
const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
await page.goto(base + '?level=1-5&autostart'); await page.waitForTimeout(2500);
const look = async (name, px, py, pz, tx, ty, tz) => {
  await page.evaluate(([px, py, pz, tx, ty, tz]) => {
    const v = window.__app.view;
    v.camBase.set(px, py, pz); v.camTarget.set(tx, ty, tz);
    v.camera.clearViewOffset(); v.camera.position.set(px, py, pz); v.camera.lookAt(tx, ty, tz);
    v.screenShake = false;
    window.__app.mode = 'pause';
  }, [px, py, pz, tx, ty, tz]);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `playtest-out/cu-${name}.png` });
};
const g = await page.evaluate(() => ({ w: window.__app.game.width, h: window.__app.game.height, chefs: window.__app.game.chefs.map((c) => [c.x, c.y]) }));
await look('crates', 7, 3.2, 3.2, 7, 0.6, 0);
const [cx, cy] = g.chefs[0];
await look('chef', cx, 1.6, cy + 2.6, cx, 0.7, cy);
await look('floor', g.w / 2, 3, g.h / 2 + 3, g.w / 2, 0, g.h / 2);
await b.close();
