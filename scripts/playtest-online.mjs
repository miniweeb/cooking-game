// Online co-op playtest: two tabs swap codes, host picks 1-1, both move; checks the guest mirrors the host.
import { createRequire } from 'node:module';
import { execSync } from 'node:child_process';
const require = createRequire(execSync('npm root -g').toString().trim() + '/');
const { chromium } = require('playwright');
const base = process.argv[2] ?? 'http://localhost:4173/';
const b = await chromium.launch();
const ctxA = await b.newContext({ viewport: { width: 1280, height: 720 }, permissions: ['clipboard-read', 'clipboard-write'] });
const ctxB = await b.newContext({ viewport: { width: 1280, height: 720 } });
const A = await ctxA.newPage();
const B = await ctxB.newPage();
const errs = [];
const codeOf = async (p) => {
  for (let i = 0; i < 60; i++) {
    const v = await p.evaluate(() => document.querySelector('textarea.net-code[readonly]')?.value ?? '');
    if (v) return v;
    await p.waitForTimeout(500);
  }
  throw new Error('no code');
};
for (const [n, p] of [['host', A], ['guest', B]]) {
  p.on('pageerror', (e) => errs.push(`${n}: ${e}`));
  p.on('console', (m) => m.type() === 'error' && errs.push(`${n}: ${m.text()}`));
}
const prep = async (p, name, l2) => {
  await p.goto(base); await p.waitForTimeout(1500);
  await p.evaluate(([name, l2]) => { const a = window.__app; const s = a.save.current(); s.name = name; if (l2) s.levels['1-1'] = { stars: 3, best: 300, plays: 1 }; a.save.persist(); a.showTitle(); }, [name, l2]);
  await p.mouse.move(5, 5);
};
await prep(A, 'Host', true);
await A.click('text=Chơi online'); await A.click('text=Tạo phòng');
const offer = await codeOf(A);
console.log('link', offer.length, offer.split('#join=')[1].length, offer);
// the classic mistake: pasting your own room code where the reply goes
await A.fill('textarea.paste', offer); await A.click('button:has-text("Kết nối")'); await A.waitForTimeout(800);
console.log('wrong-paste notice:', await A.evaluate(() => document.querySelector('.notice')?.textContent));
// guest just opens the shared link: no clicks, no paste
if (!offer.includes('#join=PHONG-')) throw new Error('host did not show a join link');
await B.goto(offer); await B.waitForTimeout(1500);
await B.evaluate(() => { const s = window.__app.save.current(); s.name = 'Guest'; window.__app.save.persist(); });
console.log('guest url after open', await B.evaluate(() => location.href));
const reply = await codeOf(B);
console.log('reply', reply.slice(0, 7), reply.length);
if (process.env.DELAY) await A.waitForTimeout(+process.env.DELAY);
await A.fill('textarea.paste', reply); await A.click('button:has-text("Kết nối")');
await A.waitForTimeout(3000);
console.log('host mode', await A.evaluate(() => window.__app.mode), '| guest text', (await B.textContent('.panel'))?.slice(0, 60));
await A.screenshot({ path: 'playtest-out/net-1-host-levels.png' });
await A.evaluate(() => window.__app.startLevel('1-1'));
for (let i = 0; i < 40 && (await A.evaluate(() => window.__app.mode)) !== 'play'; i++) await A.waitForTimeout(500);
console.log('modes', await A.evaluate(() => window.__app.mode), await B.evaluate(() => window.__app.mode));
// host walks right, guest walks up
await A.keyboard.down('KeyD'); await B.keyboard.down('KeyW');
await A.waitForTimeout(4000);
await A.keyboard.up('KeyD'); await B.keyboard.up('KeyW');
await A.waitForTimeout(1200);
const sh = await A.evaluate(() => window.__app.game.chefs.map((c) => [c.x.toFixed(2), c.y.toFixed(2)]));
const sg = await B.evaluate(() => window.__app.game.chefs.map((c) => [c.x.toFixed(2), c.y.toFixed(2)]));
console.log('host chefs', JSON.stringify(sh), '| guest chefs', JSON.stringify(sg));
await A.screenshot({ path: 'playtest-out/net-2-host.png' }); await B.screenshot({ path: 'playtest-out/net-3-guest.png' });
console.log('Console errors:', errs.length ? errs : 'none');
await b.close();
