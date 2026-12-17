import { describe, expect, it } from 'vitest';
import { Game } from '../src/game/sim';
import { simulate } from '../src/game/bot';
import { LEVELS, levelIds } from '../src/game/levels';
import { emptyInput, type LevelData, type PlayerInput } from '../src/game/types';

const lvl = (): LevelData => LEVELS['1-1'];
const steps = (g: Game, n: number, inp: Partial<PlayerInput> = {}) => {
  for (let i = 0; i < n; i++) g.step(1 / 60, [{ ...emptyInput(), ...inp }]);
};

describe('simulation basics', () => {
  it('loads level and spawns chefs', () => {
    const g = new Game(lvl());
    expect(g.chefs).toHaveLength(2);
    expect(g.stations.some((s) => s.type === 'oven')).toBe(true);
  });

  it('chef moves and collides with walls', () => {
    const g = new Game(lvl());
    const c = g.chefs[0];
    steps(g, 240, { moveX: -1 });
    expect(c.x).toBeGreaterThan(0.5); // stopped by wall/bin
    expect(c.x).toBeLessThan(1.2);
  });

  it('dash moves faster than walking', () => {
    const a = new Game(lvl());
    const b = new Game(lvl());
    steps(a, 1, { moveX: 1 });
    steps(b, 1, { moveX: 1, dash: true });
    steps(a, 10, { moveX: 1 });
    steps(b, 10, { moveX: 1 });
    expect(b.chefs[0].x).toBeGreaterThan(a.chefs[0].x + 0.3);
  });

  it('swap changes controlled chef in 1P', () => {
    const g = new Game(lvl());
    steps(g, 1, { swap: true });
    expect(g.control[0]).toBe(1);
  });

  it('orders spawn and expire with penalty', () => {
    const g = new Game(lvl());
    steps(g, 60 * 2);
    expect(g.orders.length).toBeGreaterThan(0);
    steps(g, 60 * 100);
    expect(g.failed).toBeGreaterThan(0);
    expect(g.combo).toBe(0);
  });

  it('oven burns batter into charred and catches fire', () => {
    const g = new Game(lvl());
    const oven = g.stations.find((s) => s.type === 'oven')!;
    const tin = g.makeItem('tin');
    tin.contents = ['batter'];
    oven.item = tin;
    steps(g, 60 * 10);
    expect(tin.contents[0]).toBe('sponge');
    steps(g, 60 * 9);
    expect(tin.contents[0]).toBe('charred');
    steps(g, 60 * 3);
    expect(oven.fire).toBeGreaterThan(0);
  });
});

describe('levels are winnable', () => {
  for (const id of levelIds()) {
    it(`bot earns at least 1 star on ${id} (3 of 4 seeds)`, () => {
      const wins = [1, 2, 3, 7].filter((seed) => {
        const g = simulate(new Game(LEVELS[id], { seed }));
        expect(g.ended).toBe(true);
        return g.stars() >= 1;
      });
      expect(wins.length).toBeGreaterThanOrEqual(3);
    });
  }
});

import { recipeChains } from '../src/game/recipeSteps';
describe('recipe steps', () => {
  it('builds a chain from crate to sponge', () => {
    const chains = recipeChains('strawberry_cake');
    const sponge = chains[0].map((t) => ('id' in t ? t.id : '+'));
    expect(sponge).toEqual(['flour', 'sifter', 'flour_sifted', '+', 'egg', 'mixer', 'batter', 'oven', 'sponge']);
  });
});

describe('party sizes', () => {
  it('solo with one chef has a single chef and no swap target', () => {
    const g = new Game(LEVELS['1-1'], { seed: 1, players: 1, chefs: 1 });
    expect(g.chefs).toHaveLength(1);
    g.step(1 / 60, [{ moveX: 0, moveY: 0, pick: false, use: false, useTap: false, dash: false, throw: false, swap: true }]);
    expect(g.control).toEqual([0]);
  });
  it('three players get three chefs on distinct tiles', () => {
    const g = new Game(LEVELS['1-1'], { seed: 1, players: 3 });
    expect(g.chefs).toHaveLength(3);
    expect(g.control).toEqual([0, 1, 2]);
    const tiles = new Set(g.chefs.map((c) => `${Math.round(c.x)},${Math.round(c.y)}`));
    expect(tiles.size).toBe(3);
    expect(g.chefs[2].character).toBe('teo');
  });
});

import { nextStep } from '../src/game/guide';
describe('practice & guide', () => {
  it('practice has no clock, one order, and ends after one delivery', () => {
    const g = new Game(LEVELS['1-1'], { seed: 3, practice: 'cream_cake' });
    steps(g, 60 * 5);
    expect(g.timeLeft).toBe(LEVELS['1-1'].duration);
    expect(g.orders.map((o) => o.recipe)).toEqual(['cream_cake']);
    const first = nextStep(g);
    expect(first?.kind).toBe('crate');
    const done = simulate(g);
    expect(done.ended).toBe(true);
    expect(done.delivered).toBe(1);
    expect(done.score).toBeGreaterThan(0);
  });
  it('guide points somewhere sensible for every new recipe of world 1', () => {
    for (const id of ['1-2', '1-3']) {
      for (const r of LEVELS[id].newRecipes ?? []) {
        const g = new Game(LEVELS[id], { seed: 1, practice: r });
        steps(g, 2);
        const s = nextStep(g);
        expect(s, `${id} ${r}`).not.toBeNull();
        expect(s && 'station' in s ? s.station : null, `${id} ${r}`).not.toBeNull();
      }
    }
  });
});
