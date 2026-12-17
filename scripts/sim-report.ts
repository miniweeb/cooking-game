// Bot score per level and seed (used to tune star thresholds). Usage: npx vite-node scripts/sim-report.ts [levelId...]
import { Game } from '../src/game/sim';
import { simulate } from '../src/game/bot';
import { LEVELS, levelIds } from '../src/game/levels';
const ids = process.argv.slice(2).length ? process.argv.slice(2) : levelIds();
for (const id of ids) {
  const rows: string[] = [];
  for (const seed of [1, 2, 3, 7]) {
    const g = simulate(new Game(LEVELS[id], { seed }));
    rows.push(`${g.score}/${g.delivered}d/${g.failed}f/${g.stars()}★`);
  }
  console.log(id, LEVELS[id].stars.join(','), '|', rows.join('  '));
}
