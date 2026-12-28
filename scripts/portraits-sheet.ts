// Renders every character × emotion portrait into playtest-out/portraits.html for visual review.
import fs from 'node:fs';
import { EMOTIONS, portrait } from '../src/ui/portraits';
const chars = ['may', 'khoi', 'vy', 'teo', 'suong', 'bot'];
const html = `<html><body style="margin:0;background:#fff3e0;display:grid;grid-template-columns:repeat(8,180px);gap:4px">${chars
  .map((c) => EMOTIONS.map((e) => `<div style="width:180px;height:216px">${portrait(c, e)}</div>`).join(''))
  .join('')}</body></html>`;
fs.mkdirSync('playtest-out', { recursive: true });
fs.writeFileSync('playtest-out/portraits.html', html.replace(/class="portrait[^"]*"/g, 'width="180" height="216"'));
