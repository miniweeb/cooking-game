// Typed access to the JSON data files (foods, rules, recipes, legend).
import foodsJson from '../data/foods.json';
import recipesJson from '../data/recipes.json';
import legendJson from '../data/legend.json';
import type { ContainerType, Item, StationType } from './types';

export interface FoodDef {
  raw?: boolean;
  plate?: boolean;
  burnt?: boolean;
  /** mixer output picked up with bare hands */
  hand?: boolean;
}
export type ToolId = StationType | 'torch';
export interface ProcessRule {
  tool: ToolId;
  from: string | string[];
  to: string;
  time: number;
  mode: 'hold' | 'mash' | 'auto';
  hits?: number;
  burn?: number;
}
export interface MixRule {
  inputs: string[];
  out: string;
  time: number;
}
export interface CookRule {
  tool: StationType;
  from: string | string[];
  to: string;
  time: number;
  burn?: number;
  burnTo?: string;
  flip?: boolean;
  container?: ContainerType;
}
export interface ProduceRule {
  tool: StationType;
  container: ContainerType;
  out: string;
  time: number;
}
export interface CombineRule {
  inputs: string[];
  out: string;
}
export interface PipeRule {
  fill: string;
  add: string;
  onto?: ContainerType;
  time: number;
}
export interface ContainerDef {
  accepts: string[] | 'plate';
  max: number;
  charges?: number;
}
export interface StationDef {
  accepts: string[];
  hot?: boolean;
}
/** A recipe slot is a fixed part, or a list of alternatives (null = "nothing"). */
export type RecipeSlot = string | (string | null)[];
export interface RecipeDef {
  parts: RecipeSlot[];
  price: number;
  time: number;
}
export interface LegendEntry {
  station?: StationType;
  food?: string;
  spawn?: number;
}

export const FOODS: Record<string, FoodDef> = foodsJson.foods;
export const PROCESS = foodsJson.process as ProcessRule[];
export const MIX = foodsJson.mix as MixRule[];
export const COOK = foodsJson.cook as CookRule[];
export const PRODUCE = foodsJson.produce as ProduceRule[];
export const COMBINE = foodsJson.combine as CombineRule[];
export const PIPE = foodsJson.pipe as PipeRule[];
export const CONTAINERS = foodsJson.containers as Record<ContainerType, ContainerDef>;
export const STATION_DEFS = foodsJson.stations as Partial<Record<StationType, StationDef>>;
export const RECIPES: Record<string, RecipeDef> = { ...(recipesJson.recipes as Record<string, RecipeDef>) };
export const LEGEND: Record<string, LegendEntry> = legendJson as Record<string, LegendEntry>;

export const CONTAINER_TYPES = Object.keys(CONTAINERS) as ContainerType[];
export const isContainerType = (t: string): t is ContainerType => (CONTAINER_TYPES as string[]).includes(t);

const sorted = (a: string[]) => [...a].sort();
export const sameSet = (a: string[], b: string[]): boolean =>
  a.length === b.length && sorted(a).join('|') === sorted(b).join('|');
const asList = (f: string | string[]) => (Array.isArray(f) ? f : [f]);

/** Foods currently "in" an item: the food itself or a container's contents. */
export function itemFoods(it: Item): string[] {
  if (it.type === 'food') return [it.food!];
  return it.contents;
}

export function processFor(tool: ToolId, it: Item): ProcessRule | undefined {
  const foods = itemFoods(it);
  if (!foods.length) return undefined;
  return PROCESS.find((p) => p.tool === tool && sameSet(asList(p.from), foods));
}

/** Process rule whose output is what the item holds (for continued burning, e.g. torch). */
export function processByOutput(tool: ToolId, it: Item): ProcessRule | undefined {
  const foods = itemFoods(it);
  if (foods.length !== 1) return undefined;
  return PROCESS.find((p) => p.tool === tool && p.to === foods[0] && p.burn);
}

export function cookFor(tool: StationType, it: Item): CookRule | undefined {
  const foods = itemFoods(it);
  if (!foods.length) return undefined;
  return COOK.find(
    (c) => c.tool === tool && sameSet(asList(c.from), foods) && (!c.container || c.container === it.type),
  );
}

export function cookByOutput(tool: StationType, it: Item): CookRule | undefined {
  const foods = itemFoods(it);
  if (foods.length !== 1) return undefined;
  return COOK.find((c) => c.tool === tool && c.to === foods[0]);
}

/** Can `food` be added to the mixer currently holding `contents`? */
export function mixerAccepts(contents: string[], food: string): boolean {
  const next = [...contents, food];
  return MIX.some((m) => {
    const pool = [...m.inputs];
    for (const f of next) {
      const i = pool.indexOf(f);
      if (i < 0) return false;
      pool.splice(i, 1);
    }
    return true;
  });
}

export function mixMatch(contents: string[]): MixRule | undefined {
  return MIX.find((m) => sameSet(m.inputs, contents));
}

export function containerAccepts(container: ContainerType, food: string): boolean {
  const def = CONTAINERS[container];
  if (!def) return false;
  if (def.accepts === 'plate') return !!FOODS[food]?.plate;
  return def.accepts.includes(food);
}

export function combineMatch(contents: string[]): CombineRule | undefined {
  return COMBINE.find((c) => sameSet(c.inputs, contents));
}

export function stationAcceptsItem(station: StationType, it: Item): boolean {
  const def = STATION_DEFS[station];
  if (!def) return false;
  return def.accepts.includes(it.type === 'food' ? 'food' : it.type);
}

// ------------------------------------------------------------------ recipes
/** Expand all concrete part lists of a recipe. */
export function recipeVariants(recipe: string): string[][] {
  const r = RECIPES[recipe];
  let out: string[][] = [[]];
  for (const slot of r.parts) {
    const opts = Array.isArray(slot) ? slot : [slot];
    const next: string[][] = [];
    for (const base of out) for (const o of opts) next.push(o ? [...base, o] : base);
    out = next;
  }
  return out;
}

/** Default variant: first option of each slot. */
export function defaultParts(recipe: string): string[] {
  return recipeVariants(recipe)[0];
}

export function registerRecipe(id: string, def: RecipeDef): void {
  RECIPES[id] = def;
}
