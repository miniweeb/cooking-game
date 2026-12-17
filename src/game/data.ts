// Typed access to the JSON data files (recipes, foods, legend).
import foodsJson from '../data/foods.json';
import recipesJson from '../data/recipes.json';
import legendJson from '../data/legend.json';
import type { StationType } from './types';

export interface FoodDef {
  raw?: boolean;
  plate?: boolean;
  burnt?: boolean;
}
export interface ProcessRule {
  tool: StationType;
  from: string;
  to: string;
  time: number;
}
export interface MixRule {
  tool: StationType;
  inputs: string[];
  out: string;
  time: number;
}
export interface CookRule {
  tool: StationType;
  from: string;
  to: string;
  time: number;
  burn: number;
}
export interface ContainerDef {
  accepts: string[] | 'plate';
  max: number;
}
export interface RecipeDef {
  parts: string[];
  price: number;
  time: number;
}
export interface LegendEntry {
  station?: StationType;
  food?: string;
  spawn?: number;
}

export const FOODS: Record<string, FoodDef> = foodsJson.foods;
export const PROCESS: ProcessRule[] = foodsJson.process as ProcessRule[];
export const MIX: MixRule[] = foodsJson.mix as MixRule[];
export const COOK: CookRule[] = foodsJson.cook as CookRule[];
export const CONTAINERS: Record<string, ContainerDef> = foodsJson.containers as Record<string, ContainerDef>;
export const RECIPES: Record<string, RecipeDef> = recipesJson.recipes;
export const LEGEND: Record<string, LegendEntry> = legendJson as Record<string, LegendEntry>;

export const processRule = (tool: StationType, food: string): ProcessRule | undefined =>
  PROCESS.find((p) => p.tool === tool && p.from === food);

export const cookRule = (tool: StationType, food: string): CookRule | undefined =>
  COOK.find((c) => c.tool === tool && c.from === food);

/** Cook rule whose output is `food` (used to keep burning a finished item). */
export const cookRuleByOutput = (tool: StationType, food: string): CookRule | undefined =>
  COOK.find((c) => c.tool === tool && c.to === food);

const sorted = (a: string[]) => [...a].sort();

/** Can `food` be added to the mixer currently holding `contents`? */
export function mixerAccepts(contents: string[], food: string): boolean {
  const next = sorted([...contents, food]);
  return MIX.some((m) => {
    const need = sorted(m.inputs);
    // next must be a sub-multiset of need
    const pool = [...need];
    for (const f of next) {
      const i = pool.indexOf(f);
      if (i < 0) return false;
      pool.splice(i, 1);
    }
    return true;
  });
}

export function mixMatch(contents: string[]): MixRule | undefined {
  const s = sorted(contents).join('|');
  return MIX.find((m) => sorted(m.inputs).join('|') === s);
}

export function containerAccepts(container: string, food: string): boolean {
  const def = CONTAINERS[container];
  if (!def) return false;
  if (def.accepts === 'plate') return !!FOODS[food]?.plate;
  return def.accepts.includes(food);
}

export function recipeMatches(recipe: string, contents: string[]): boolean {
  const r = RECIPES[recipe];
  if (!r) return false;
  return sorted(r.parts).join('|') === sorted(contents).join('|');
}

/** Whether `contents` is a step on the way to some recipe in `pool` (used for plate acceptance). */
export function plateCanHold(contents: string[], food: string, max = CONTAINERS.plate.max): boolean {
  if (contents.length >= max) return false;
  if (!FOODS[food]?.plate) return false;
  return true;
}
