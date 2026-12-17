import { Game } from '../src/game/sim';
import { Bot } from '../src/game/bot';
import { labLevel } from '../tests/lab';
const id = process.argv[2] ?? 'cream_cake';
const g = new Game(labLevel([id], 240), { seed: 3 });
console.log(g.level.layout.join('\n'));
const bot = new Bot(g, 0);
let last = '';
for (let i = 0; i < 60 * 240 && !g.ended; i++) {
  g.step(1 / 60, [bot.next()]);
  const c = g.chefs[0];
  const h = c.held ? `${c.held.type}:${c.held.food ?? ''}[${c.held.contents}]` : '-';
  const ev = g.events.filter((e) => !['work'].includes(e.type)).map((e) => e.type).join(',');
  if (ev || h !== last) console.log((i / 60).toFixed(1), `(${c.x.toFixed(1)},${c.y.toFixed(1)})`, 'held', h, ev);
  last = h;
}
console.log('delivered', g.delivered, 'score', g.score);
