// Level registry: every JSON file in src/data/levels is a level.
import type { LevelData } from './types';

const files = import.meta.glob('../data/levels/*.json', { eager: true, import: 'default' }) as Record<
  string,
  LevelData
>;

export const LEVELS: Record<string, LevelData> = Object.fromEntries(
  Object.values(files).map((l) => [l.id, l]),
);

export const levelIds = (): string[] =>
  Object.keys(LEVELS).sort((a, b) => {
    const [aw, ai] = a.split('-').map(Number);
    const [bw, bi] = b.split('-').map(Number);
    return aw - bw || ai - bi;
  });
