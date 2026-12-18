import { describe, it, expect } from 'vitest';
import { cycleChar, resolveChars, unlockedChars } from '../src/game/chars';
import { emptySlot } from '../src/core/save';

describe('character pick', () => {
  const fresh = emptySlot();
  const later = emptySlot();
  later.levels['1-4'] = { stars: 1, best: 1, plays: 1 };
  it('unlocks with the story', () => {
    expect(unlockedChars(fresh)).toEqual(['may', 'khoi']);
    expect(unlockedChars(later)).toEqual(['may', 'khoi', 'vy']);
  });
  it('never needs Mây and never duplicates', () => {
    expect(resolveChars(['khoi', 'vy'], 2, later)).toEqual(['khoi', 'vy']);
    expect(resolveChars(['vy', 'vy'], 2, later)).toEqual(['vy', 'may']);
    expect(resolveChars(['vy'], 1, fresh)).toEqual(['may']);
    expect(resolveChars(['khoi'], 1, fresh)).toEqual(['khoi']);
  });
  it('cycles past the partner and locked ones', () => {
    expect(cycleChar('may', 1, ['khoi'], later)).toBe('vy');
    expect(cycleChar('may', 1, ['khoi'], fresh)).toBe('may');
  });
});
