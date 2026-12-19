import { describe, it, expect } from 'vitest';
import { emptySlot } from '../src/core/save';
import { PLANTS, plant } from '../src/game/market';
import { LOAN, REPAY, answerLoan, hireTeo, loanAsk, repayLoan, teoTick, teoWorking } from '../src/game/helpers';

const H = 3_600_000;
describe('Tèo garden hire', () => {
  it('charges 25/day or 150/week and stacks time', () => {
    const s = emptySlot();
    s.coins = 200;
    expect(hireTeo(s, 1, 0)).toBe(true);
    expect(s.coins).toBe(175);
    expect(hireTeo(s, 7, 0)).toBe(true);
    expect(s.coins).toBe(25);
    expect(s.helpers.teoUntil).toBe(8 * 24 * H);
    expect(hireTeo(s, 7, 0)).toBe(false);
  });
  it('waters, harvests and replants while hired, and stops after', () => {
    const s = emptySlot();
    const pd = PLANTS[0];
    s.coins = 1000;
    const t0 = 1000;
    plant(s, 0, pd.id, t0);
    hireTeo(s, 1, t0);
    const before = s.coins;
    const r = teoTick(s, 3 * 24 * H);
    expect(r.harvests).toBeGreaterThan(0);
    expect(s.coins - before).toBe(r.coins);
    expect(s.garden.plots[0]?.plant).toBe(pd.id);
    expect(r.harvests).toBeLessThanOrEqual(9); // one visit per 3 h for a day
    expect(teoWorking(s, 3 * 24 * H)).toBe(false);
    expect(teoTick(s, 9 * 24 * H).harvests).toBe(0);
  });
});

describe("Vy's loan", () => {
  it('asks once after 2-4, pays back double after 5-4', () => {
    const s = emptySlot();
    s.coins = LOAN;
    expect(loanAsk(s, '2-3')).toBe(false);
    expect(loanAsk(s, '2-4')).toBe(true);
    expect(answerLoan(s, true)).toBe(true);
    expect(s.coins).toBe(0);
    expect(loanAsk(s, '2-4')).toBe(false);
    expect(repayLoan(s, '4-4')).toBe(0);
    expect(repayLoan(s, '5-4')).toBe(REPAY);
    expect(repayLoan(s, '5-4')).toBe(0);
    expect(s.coins).toBe(REPAY);
  });
  it('refusing costs nothing; lending needs the coins', () => {
    const s = emptySlot();
    s.coins = 10;
    expect(answerLoan(s, true)).toBe(false);
    expect(answerLoan(s, false)).toBe(true);
    expect(s.helpers.vyLoan).toBe('refused');
    expect(repayLoan(s, '5-4')).toBe(0);
  });
});
