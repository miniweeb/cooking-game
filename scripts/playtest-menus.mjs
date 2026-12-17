// Menu playtest: title, level select, profiles, settings tabs, rebinding, fake gamepad.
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
// fake gamepad controllable from the test
await page.addInitScript(() => {
  const pad = { id: 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e)', index: 0, connected: false, mapping: 'standard', timestamp: 0,
    axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0, touched: false })) };
  window.__pad = pad;
  navigator.getGamepads = () => [pad.connected ? pad : null, null, null, null];
  window.__padPress = (i, v) => { pad.buttons[i].pressed = v; pad.buttons[i].value = v ? 1 : 0; };
  window.__padConnect = (c) => {
    pad.connected = c;
    const e = new Event(c ? 'gamepadconnected' : 'gamepaddisconnected');
    e.gamepad = pad;
    window.dispatchEvent(e);
  };
});
const shot = async (name) => page.screenshot({ path: `${out}/${name}.png` });
const wait = (ms) => page.waitForTimeout(ms);
const key = async (k, n = 1) => { for (let i = 0; i < n; i++) { await page.keyboard.press(k); await wait(120); } };
const padTap = async (b) => { await page.evaluate((b) => window.__padPress(b, true), b); await wait(300); await page.evaluate((b) => window.__padPress(b, false), b); await wait(300); };

await page.goto(base);
await wait(1500);
await shot('m01-title');
await key('Enter'); // play -> level select
await wait(500);
await shot('m02-levels');
await key('KeyE'); // next world tab
await wait(300);
await shot('m03-levels-w2');
await key('Escape');
await key('ArrowDown', 2); // profile
await key('Enter');
await wait(300);
await shot('m04-slots');
await key('Enter'); // slot 1 actions
await wait(300);
await shot('m05-slot-actions');
await key('Escape');
await key('Escape');
await key('ArrowDown'); // settings
await key('Enter');
await wait(300);
await shot('m06-settings-general');
await key('ArrowDown'); // text size
await key('ArrowRight');
await wait(300);
await shot('m07-textsize');
await key('ArrowLeft');
await key('KeyE');
await wait(200);
await shot('m08-audio');
await key('KeyE');
await wait(200);
await shot('m09-controls');
// rebind P1 pick (device row 0, actions start at 1: up,down,left,right,pick => index 5)
await key('ArrowDown', 5);
await key('Enter');
await wait(200);
await shot('m10-press');
await key('KeyW'); // conflict with up
await wait(300);
await shot('m11-conflict');
// reset defaults
const n = await page.evaluate(() => document.querySelectorAll('.panel .btn').length);
await key('ArrowDown', n - 6 - 1);
await key('Enter');
await wait(300);
await shot('m12-reset');
// gamepad
await page.evaluate(() => window.__padConnect(true));
await wait(300);
await padTap(0); // press A so device switches to gamepad -> also confirms focused (reset) again harmlessly
await wait(300);
await key('ArrowUp', 30);
await padTap(15); // device -> next
await padTap(15);
await wait(300);
await shot('m13-pad-controls');
const binds = await page.evaluate(() => JSON.parse(localStorage.getItem('cloud9.settings')).input.keys[0].pick);
console.log('P1 pick after reset:', binds);
await padTap(1); // back
await wait(300);
await shot('m14-title-pad');
// start a level with gamepad, then unplug
await padTap(0);
await wait(400);
await padTap(0);
await wait(600);
await shot('m15-brief-pad');
await padTap(0);
await wait(2500);
await page.evaluate(() => window.__padConnect(false));
await wait(500);
await shot('m16-unplug-pause');
const mode = await page.evaluate(() => window.__app.mode);
console.log('mode after unplug:', mode);
await key('KeyL'); // nothing
console.log('Console errors:', errors.length ? errors : 'none');
await browser.close();
