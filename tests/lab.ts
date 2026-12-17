// A test-only kitchen with every station and crate, used to verify each recipe is cookable.
import { FOODS } from '../src/game/data';
import { producerOf } from '../src/game/recipeSteps';
import type { LevelData } from '../src/game/types';

export function labLevel(pool: string[], duration = 300): LevelData {
  const crateFoods = Object.keys(FOODS).filter((f) => producerOf(f).kind === 'crate' && !FOODS[f].burnt);
  const W = 18;
  const H = 12;
  const grid: string[][] = Array.from({ length: H }, (_, y) =>
    Array.from({ length: W }, (_, x) => (x === 0 || y === 0 || x === W - 1 || y === H - 1 ? '#' : '.')),
  );
  const crates: { x: number; y: number; food: string }[] = [];
  // crates along top and bottom walls
  const slots: [number, number][] = [];
  for (let x = 1; x < W - 1; x++) slots.push([x, 0]);
  for (let x = 1; x < W - 1; x++) slots.push([x, H - 1]);
  crateFoods.forEach((f, i) => {
    const [x, y] = slots[i];
    grid[y][x] = 'C';
    crates.push({ x, y, food: f });
  });
  // stations on the left / right walls
  const left = ['v', 'b', 'r', 'T', 'M', 'M', 'G', 'P', '#'];
  const right = ['O', 'O', 'Z', 'H', 'Y', 'L', 'I', 'J', 'U'];
  left.forEach((c, i) => (grid[1 + i][0] = c));
  right.forEach((c, i) => (grid[1 + i][W - 1] = c));
  grid[H - 1][W - 2] = 'W';
  grid[H - 2][W - 1] = 'R';
  // a work island with counters
  for (let x = 6; x <= 11; x++) {
    grid[4][x] = '#';
    grid[6][x] = '#';
  }
  grid[2][3] = '1';
  grid[8][14] = '2';
  const items: LevelData['items'] = [
    { x: 6, y: 4, type: 'tin' },
    { x: 7, y: 4, type: 'tray' },
    { x: 8, y: 4, type: 'pot' },
    { x: 9, y: 4, type: 'peel' },
    { x: 10, y: 4, type: 'dish' },
    { x: 11, y: 4, type: 'cup' },
    { x: 6, y: 6, type: 'piping' },
    { x: 7, y: 6, type: 'torch' },
    { x: 8, y: 6, type: 'extinguisher' },
    { x: 9, y: 6, type: 'tin' },
  ];
  return {
    id: 'lab',
    world: 0,
    index: 0,
    duration,
    layout: grid.map((r) => r.join('')),
    items,
    crates,
    plates: 6,
    orders: { pool, first: 1, interval: [400, 500], maxActive: 1, variants: false },
    stars: [1, 2, 3],
  };
}
