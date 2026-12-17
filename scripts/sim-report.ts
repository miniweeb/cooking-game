import { Game } from '../src/game/sim';
import { simulate } from '../src/game/bot';
import { LEVELS } from '../src/game/levels';
for (const seed of [1,2,3,7]) {
const g = simulate(new Game(LEVELS['1-1'], { seed }));
console.log(seed, 'score', g.score, 'delivered', g.delivered, 'failed', g.failed, 'stars', g.stars(), 'fires', g.stations.filter(s=>s.fire>0).length);
}
