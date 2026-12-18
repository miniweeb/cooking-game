import { describe, expect, it } from 'vitest';
import { SCENES, scenesAfter, scenesBefore } from '../src/game/story';
import { EMOTIONS } from '../src/ui/portraits';
import en from '../src/data/i18n/en.json';

const SPEAKERS = ['narr', 'may', 'khoi', 'bach', 'vy', 'suong', 'teo', 'bot'];

describe('story data', () => {
  it('every line is bilingual, short and uses a known speaker/emotion', () => {
    for (const [id, sc] of Object.entries(SCENES)) {
      expect(sc.lines.length, id).toBeGreaterThan(0);
      for (const ln of sc.lines) {
        expect(SPEAKERS, `${id}: ${ln.s}`).toContain(ln.s);
        if (ln.e) expect(EMOTIONS, `${id}: ${ln.e}`).toContain(ln.e);
        for (const txt of [ln.vi, ln.en]) {
          expect(txt.trim().length, id).toBeGreaterThan(0);
          // "max 2 lines per turn": keep each turn short enough to fit two lines of the box
          expect(txt.length, `${id}: ${txt}`).toBeLessThanOrEqual(110);
        }
        if (ln.s !== 'narr') expect((en as Record<string, string>)[`char.${ln.s}`], ln.s).toBeTruthy();
      }
    }
  });
  it('month 1 has opening, wish list and closing', () => {
    expect(scenesBefore('1-1')).toContain('w1-open');
    expect(scenesAfter('1-4')).toEqual(['w1-close']);
    expect(scenesAfter('1-3')).toEqual([]);
    // month 1 introduces the wish list and closes with wish #1 crossed out
    expect(SCENES['1-1-pre'].lines.some((l) => l.vi.includes('Những điều bà chưa làm'))).toBe(true);
    expect(SCENES['w1-close'].lines.some((l) => l.vi.includes('gạch ngang'))).toBe(true);
  });
});
