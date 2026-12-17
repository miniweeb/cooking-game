import { describe, expect, it } from 'vitest';
import { SAVE_VERSION, emptySlot, migrateSlot, cleanName } from '../src/core/save';
import { ACHIEVEMENTS, SKINS, applyRun, buySkin, coinsFor, skinOf, type RunResult } from '../src/game/meta';
import en from '../src/data/i18n/en.json';

const run = (p: Partial<RunResult> = {}): RunResult => ({
  levelId: '1-1', score: 200, stars: 2, served: 5, tips: 30, washed: 4, fireOut: 0, catches: 0, burnt: 0, bestCombo: 2, players: 1, ...p,
});

describe('meta progression', () => {
  it('awards coins and first achievements once', () => {
    const s = emptySlot();
    s.levels['1-1'] = { stars: 2, best: 200, plays: 1 };
    const r1 = applyRun(s, run());
    expect(r1.coins).toBe(coinsFor(run()));
    expect(r1.unlocked.map((a) => a.id)).toContain('first_serve');
    expect(r1.unlocked.map((a) => a.id)).toContain('clean_run');
    const reward = r1.unlocked.reduce((a, x) => a + x.reward, 0);
    expect(s.coins).toBe(r1.coins + reward);
    const r2 = applyRun(s, run());
    expect(r2.unlocked.map((a) => a.id)).not.toContain('first_serve');
  });
  it('buying needs enough coins, then equips', () => {
    const s = emptySlot();
    const skin = SKINS.find((x) => x.price > 0)!;
    expect(buySkin(s, skin.id)).toBe(false);
    s.coins = skin.price;
    expect(buySkin(s, skin.id)).toBe(true);
    expect(s.coins).toBe(0);
    expect(skinOf(s, skin.char).id).toBe(skin.id);
    // re-equipping an owned skin is free
    expect(buySkin(s, skin.id)).toBe(true);
  });
  it('an equipped but unowned skin falls back to default', () => {
    const s = emptySlot();
    s.equipped.may = 'may_midnight';
    expect(skinOf(s, 'may').price).toBe(0);
  });
  it('every character has a free default skin and all texts exist', () => {
    for (const c of ['may', 'khoi', 'teo']) expect(SKINS.some((s) => s.char === c && s.price === 0)).toBe(true);
    const d = en as Record<string, string>;
    for (const s of SKINS) expect(d[`skin.${s.id}`], s.id).toBeTruthy();
    for (const a of ACHIEVEMENTS) expect(d[`ach.${a.id}.name`] && d[`ach.${a.id}.desc`], a.id).toBeTruthy();
  });
  it('v2 saves migrate to the current version with defaults; names are cleaned', () => {
    const s = migrateSlot({ v: 2, created: 1, levels: { '1-1': { stars: 1, best: 90, plays: 2 } }, coins: 'x', name: '<b>Mây</b>\u0007 rất rất rất dài dài' });
    expect(s?.v).toBe(SAVE_VERSION);
    expect(s?.garden.size).toBe(3);
    expect(s?.coins).toBe(0);
    expect(s?.name.includes('<')).toBe(false);
    expect([...(s?.name ?? '')].length).toBeLessThanOrEqual(16);
    expect(cleanName(42)).toBe('');
  });
});
