import { describe, expect, it } from 'vitest';
import { simulate } from '../src/game/bot';
import { RECIPES, recipeVariants } from '../src/game/data';
import { Game } from '../src/game/sim';
import { labLevel } from './lab';

describe('every recipe can be cooked by the bot in the lab kitchen', () => {
  for (const id of Object.keys(RECIPES)) {
    it(id, () => {
      const g = simulate(new Game(labLevel([id], 240), { seed: 3 }));
      expect(g.delivered, `${id} delivered`).toBeGreaterThanOrEqual(1);
    });
  }
});

describe('recipe variants', () => {
  it('expands slots with optional parts', () => {
    expect(recipeVariants('croissant')).toEqual([['croissant'], ['croissant', 'ganache']]);
    expect(recipeVariants('layer_cake')).toHaveLength(9);
  });
});
