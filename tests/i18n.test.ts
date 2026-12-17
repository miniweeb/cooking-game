import { describe, expect, it } from 'vitest';
import en from '../src/data/i18n/en.json';
import vi from '../src/data/i18n/vi.json';
import { FOODS, RECIPES } from '../src/game/data';

const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join(',');

describe('i18n', () => {
  it('EN and VI have identical key sets', () => {
    const a = Object.keys(en).sort();
    const b = Object.keys(vi).sort();
    expect(a.filter((k) => !b.includes(k))).toEqual([]);
    expect(b.filter((k) => !a.includes(k))).toEqual([]);
  });
  it('no empty strings and same placeholders', () => {
    for (const k of Object.keys(en) as (keyof typeof en)[]) {
      expect(en[k].trim().length, k).toBeGreaterThan(0);
      expect(vi[k].trim().length, k).toBeGreaterThan(0);
      expect(placeholders(vi[k]), k).toBe(placeholders(en[k]));
    }
  });
  it('every food and recipe has a name', () => {
    for (const f of Object.keys(FOODS)) expect(en, f).toHaveProperty(`food.${f}`);
    for (const r of Object.keys(RECIPES)) expect(en, r).toHaveProperty(`recipe.${r}`);
  });
});
