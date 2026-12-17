import { describe, expect, it } from 'vitest';
import { emptySlot, migrateSlot } from '../src/core/save';
import { QUIZ_REWARD, answerQuiz, quizDone, quizFor, water, MAX_PLOTS, PLANTS, STALLS, buyPlot, gardenUnlocked, growth, harvest, plant, stallLevel, stallOpen, streetLayout, streetStalls, TEASE } from '../src/game/market';
import { RAW_FOODS } from './helpers/foods';
import en from '../src/data/i18n/en.json';
import vi from '../src/data/i18n/vi.json';

const MIN = 60_000;

describe('market', () => {
  it('every stall sells a real ingredient and has bilingual info', () => {
    const E = en as Record<string, string>;
    const V = vi as Record<string, string>;
    for (const s of STALLS) {
      expect(RAW_FOODS.includes(s.food), s.food).toBe(true);
      expect(E[`food.${s.food}`] && V[`food.${s.food}`], s.food).toBeTruthy();
      expect(s.dishes.vi.length).toBe(s.dishes.en.length);
      expect(s.fact.vi && s.fact.en).toBeTruthy();
      // macros can't exceed 100 g per 100 g
      expect(s.n.protein + s.n.fat + s.n.carbs).toBeLessThanOrEqual(101);
    }
    for (const p of PLANTS) expect(E[`plant.${p.id}`] && V[`plant.${p.id}`], p.id).toBeTruthy();
  });
  it('stalls open with the first day that uses them', () => {
    expect(stallLevel('flour')).toBe('1-1');
    expect(stallLevel('salted_egg')).toBe('1-2');
    expect(stallOpen('flour', (id) => id === '1-1')).toBe(true);
    expect(stallOpen('salted_egg', (id) => id === '1-1')).toBe(false);
    expect(stallOpen('mascarpone', () => true)).toBe(stallLevel('mascarpone') !== null);
  });
  it('street shows open stalls first plus a few locked teasers; layout has a spot per stall and plot', () => {
    const only11 = (id: string) => id === '1-1';
    const street = streetStalls(only11);
    const open = street.filter((i) => stallOpen(STALLS[i].food, only11));
    expect(open.length).toBe(4); // flour, egg, strawberry, cream
    expect(street.length).toBe(open.length + TEASE);
    expect(street.slice(0, open.length).every((i) => stallOpen(STALLS[i].food, only11))).toBe(true);
    const l = streetLayout(street);
    expect(l.spots.filter((s) => s.kind === 'stall').length).toBe(street.length);
    expect(l.spots.filter((s) => s.kind === 'plot').length).toBe(MAX_PLOTS);
  });
});

describe('garden', () => {
  it('opens after day 1-3', () => {
    const s = emptySlot();
    expect(gardenUnlocked(s)).toBe(false);
    s.levels['1-3'] = { stars: 1, best: 100, plays: 1 };
    expect(gardenUnlocked(s)).toBe(true);
  });
  it('plant costs a seed, grows in real time, harvest pays out once', () => {
    const s = emptySlot();
    s.coins = 10;
    const mint = PLANTS.find((p) => p.id === 'mint')!;
    expect(plant(s, 0, 'mint', 0).ok).toBe(true);
    expect(s.coins).toBe(10 - mint.seed);
    expect(plant(s, 0, 'mint', 0)).toEqual({ ok: false, reason: 'busy' });
    expect(harvest(s, 0, mint.minutes * MIN - 1)).toEqual({ ok: false, reason: 'unripe' });
    expect(growth(s.garden.plots[0]!, mint.minutes * MIN)).toBe(1);
    expect(harvest(s, 0, mint.minutes * MIN)).toEqual({ ok: true, coins: mint.coins });
    expect(s.garden.plots[0]).toBeNull();
    expect(s.stats.harvests).toBe(1);
    expect(harvest(s, 0, 10 * MIN).ok).toBe(false);
  });
  it('cannot plant without coins or on locked plots; buying plots grows the garden', () => {
    const s = emptySlot();
    expect(plant(s, 0, 'mango', 0)).toEqual({ ok: false, reason: 'coins' });
    expect(plant(s, 4, 'mint', 0)).toEqual({ ok: false, reason: 'locked' });
    expect(buyPlot(s)).toEqual({ ok: false, reason: 'coins' });
    s.coins = 1000;
    while (buyPlot(s).ok);
    expect(s.garden.size).toBe(MAX_PLOTS);
    expect(s.garden.plots.length).toBe(MAX_PLOTS);
  });
  it('garden data survives save round trip and junk is dropped', () => {
    const s = emptySlot();
    s.garden.plots[1] = { plant: 'mango', at: 123 };
    const back = migrateSlot(JSON.parse(JSON.stringify(s)))!;
    expect(back.garden.plots[1]).toEqual({ plant: 'mango', at: 123 });
    const junk = migrateSlot({ ...s, garden: { size: 99, plots: [{ plant: '<x>' }, 5] } })!;
    expect(junk.garden.size).toBe(MAX_PLOTS);
    expect(junk.garden.plots.every((p) => p === null)).toBe(true);
  });
});

describe('vendors', () => {
  it('quiz has 3 distinct options and exactly one dish of this stall', () => {
    for (let i = 0; i < STALLS.length; i++)
      for (const lang of ['vi', 'en'] as const) {
        const q = quizFor(i, lang, 20261217);
        expect(new Set(q.options).size).toBe(3);
        const mine = STALLS[i].dishes[lang].map((x) => x.toLowerCase());
        expect(q.options.filter((o) => mine.includes(o.toLowerCase())).length).toBe(1);
        expect(mine.includes(q.options[q.answer].toLowerCase())).toBe(true);
      }
  });
  it('one quiz per stall per day; only right answers pay', () => {
    const s = emptySlot();
    const day = new Date(2026, 11, 17, 10).getTime();
    const q = quizFor(0, 'vi', 1);
    expect(answerQuiz(s, 0, q, q.answer, day)).toBe(true);
    expect(s.coins).toBe(QUIZ_REWARD);
    expect(quizDone(s, 0, day)).toBe(true);
    expect(answerQuiz(s, 0, q, q.answer, day)).toBe(false);
    expect(quizDone(s, 0, day + 86_400_000)).toBe(false);
    expect(answerQuiz(s, 1, quizFor(1, 'vi', 1), (quizFor(1, 'vi', 1).answer + 1) % 3, day)).toBe(false);
    expect(s.coins).toBe(QUIZ_REWARD);
  });
  it('watering once cuts the remaining time by a quarter', () => {
    const s = emptySlot();
    s.coins = 100;
    plant(s, 0, 'mango', 0);
    const mango = PLANTS.find((p) => p.id === 'mango')!;
    expect(water(s, 0, 0).ok).toBe(true);
    expect(water(s, 0, 0).ok).toBe(false);
    expect(growth(s.garden.plots[0]!, mango.minutes * MIN * 0.75)).toBe(1);
  });
});
