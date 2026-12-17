// Market street + home garden: pure rules (unlocks, layout, planting, harvest).
// Rendering lives in src/render/market.ts, the UI in src/ui/marketView.ts.
import data from '../data/market.json';
import type { SlotData, GardenPlot } from '../core/save';
import { Game } from './sim';
import { LEVELS, levelIds } from './levels';

export interface Nutrition {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  approx?: boolean;
  extra?: { vi: string; en: string };
}
export interface StallData {
  food: string;
  color: string;
  n: Nutrition;
  dishes: { vi: string[]; en: string[] };
  fact: { vi: string; en: string };
}
export interface PlantData {
  id: string;
  minutes: number;
  seed: number;
  coins: number;
  color: string;
}

export const STALLS: StallData[] = data.stalls as StallData[];
export const PLANTS: PlantData[] = data.plants;
export const PLOT_PRICES: number[] = data.plotPrices;
export const MAX_PLOTS = PLOT_PRICES.length;
export const START_PLOTS = PLOT_PRICES.filter((p) => p === 0).length;
/** clearing this day opens the garden gate */
export const GARDEN_LEVEL = '1-3';

let firstUse: Record<string, string> | null = null;
/** The first day (in play order) whose kitchen has a crate of this food, or null. */
export function stallLevel(food: string): string | null {
  if (!firstUse) {
    firstUse = {};
    for (const id of levelIds()) {
      if (id === 'lab') continue;
      const g = new Game(LEVELS[id], { seed: 1 });
      for (const st of g.stations) if (st.type === 'crate' && st.food && !firstUse[st.food]) firstUse[st.food] = id;
    }
  }
  return firstUse[food] ?? null;
}

/** A stall opens once the player can play the day that first uses its ingredient. */
export function stallOpen(food: string, isUnlocked: (levelId: string) => boolean): boolean {
  const lv = stallLevel(food);
  return !!lv && isUnlocked(lv);
}

// ------------------------------------------------------------------ street layout (world units)
// One row of stalls along the back (z = STALL_Z) facing the camera, walkway in front.
// The garden sits left of the entrance (negative x) behind a gate.
export const STALL_GAP = 2.9;
export const STALL_Z = -2.6;
/** locked stalls shown after the open ones (the rest of the street is "under construction") */
export const TEASE = 3;
export interface Spot {
  kind: 'stall' | 'plot' | 'gate';
  /** stall: index into STALLS; plot: plot number */
  index: number;
  x: number;
  z: number;
}

/** STALLS indices in street order: open ones by the day they open, then a few locked teasers. */
export function streetStalls(isUnlocked: (levelId: string) => boolean): number[] {
  const order = levelIds();
  const rank = (i: number) => {
    const lv = stallLevel(STALLS[i].food);
    return lv ? order.indexOf(lv) : 1e6 + i;
  };
  const all = STALLS.map((_s, i) => i).sort((a, b) => rank(a) - rank(b));
  const open = all.filter((i) => stallOpen(STALLS[i].food, isUnlocked));
  const locked = all.filter((i) => !open.includes(i)).slice(0, TEASE);
  return [...open, ...locked];
}

export const GATE_X = -2.2;
export function streetLayout(stalls: number[]): { spots: Spot[]; endX: number; gardenEndX: number } {
  const spots: Spot[] = stalls.map((index, k) => ({ kind: 'stall' as const, index, x: k * STALL_GAP, z: STALL_Z }));
  spots.push({ kind: 'gate', index: 0, x: GATE_X, z: 0 });
  for (let i = 0; i < MAX_PLOTS; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    spots.push({ kind: 'plot', index: i, x: GATE_X - 2.4 - col * 2.5, z: row === 0 ? -2.4 : 2.4 });
  }
  return { spots, endX: Math.max(0, stalls.length - 1) * STALL_GAP + 1.2, gardenEndX: GATE_X - 2.4 - 2 * 2.5 - 1.6 };
}

// ------------------------------------------------------------------ garden
export const gardenUnlocked = (slot: SlotData | null): boolean => (slot?.levels[GARDEN_LEVEL]?.stars ?? 0) > 0;
export const plantById = (id: string): PlantData | undefined => PLANTS.find((p) => p.id === id);

export function ripeAt(p: GardenPlot): number {
  return p.at + (plantById(p.plant)?.minutes ?? 0) * 60_000;
}
/** 0..1 growth; 1 means ready to harvest */
export function growth(p: GardenPlot, now: number): number {
  const total = (plantById(p.plant)?.minutes ?? 1) * 60_000;
  return Math.max(0, Math.min(1, (now - p.at) / total));
}

export type GardenResult = { ok: true; coins: number } | { ok: false; reason: 'locked' | 'busy' | 'empty' | 'unripe' | 'coins' | 'max' | 'unknown' };

export function plant(slot: SlotData, plot: number, plantId: string, now: number): GardenResult {
  const pd = plantById(plantId);
  if (!pd) return { ok: false, reason: 'unknown' };
  if (plot < 0 || plot >= slot.garden.size) return { ok: false, reason: 'locked' };
  if (slot.garden.plots[plot]) return { ok: false, reason: 'busy' };
  if (slot.coins < pd.seed) return { ok: false, reason: 'coins' };
  slot.coins -= pd.seed;
  slot.garden.plots[plot] = { plant: plantId, at: now };
  return { ok: true, coins: -pd.seed };
}

export function harvest(slot: SlotData, plot: number, now: number): GardenResult {
  const p = slot.garden.plots[plot];
  if (!p) return { ok: false, reason: 'empty' };
  if (growth(p, now) < 1) return { ok: false, reason: 'unripe' };
  const coins = plantById(p.plant)?.coins ?? 0;
  slot.coins += coins;
  slot.garden.plots[plot] = null;
  slot.stats.harvests = (slot.stats.harvests ?? 0) + 1;
  return { ok: true, coins };
}

export function buyPlot(slot: SlotData): GardenResult {
  if (slot.garden.size >= MAX_PLOTS) return { ok: false, reason: 'max' };
  const price = PLOT_PRICES[slot.garden.size];
  if (slot.coins < price) return { ok: false, reason: 'coins' };
  slot.coins -= price;
  slot.garden.size++;
  while (slot.garden.plots.length < slot.garden.size) slot.garden.plots.push(null);
  return { ok: true, coins: -price };
}

/** "3:05" style countdown */
export function fmtLeft(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}
