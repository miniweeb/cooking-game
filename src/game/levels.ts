// Level registry: every JSON file in src/data/levels is a level.
import type { LevelData } from './types';

const files = import.meta.glob('../data/levels/*.json', { eager: true, import: 'default' }) as Record<
  string,
  LevelData
>;

export const LEVELS: Record<string, LevelData> = Object.fromEntries(
  Object.values(files).map((l) => [l.id, l]),
);

/** 6 months x 4 levels (~1 week each); level 4 of a month is its event level. */
export const WORLDS = 6;
export const LEVELS_PER_WORLD = 4;

export const levelIds = (): string[] =>
  Object.keys(LEVELS).sort((a, b) => {
    const [aw, ai] = a.split('-').map(Number);
    const [bw, bi] = b.split('-').map(Number);
    return aw - bw || ai - bi;
  });
