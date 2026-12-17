// Recipe guide: looks at the kitchen and says what to do next for an order (practice & tutorial).
import { RECIPES } from './data';
import { producerOf } from './recipeSteps';
import type { Game } from './sim';
import type { Item, Station } from './types';

export type GuideStep =
  | { kind: 'crate'; food: string; station: Station | null }
  | { kind: 'tool'; tool: string; food: string; station: Station | null }
  | { kind: 'plate'; foods: string[]; station: Station | null }
  | { kind: 'serve'; station: Station | null };

function itemFoods(it: Item | null | undefined, out: Set<string>) {
  if (!it) return;
  if (it.food) out.add(it.food);
  for (const f of it.contents) out.add(f);
}

/** Every food that currently exists somewhere in the kitchen. */
export function foodsInKitchen(g: Game): Set<string> {
  const out = new Set<string>();
  for (const c of g.chefs) itemFoods(c.held, out);
  for (const st of g.stations) {
    itemFoods(st.item, out);
    if (st.mixer) {
      st.mixer.contents.forEach((f) => out.add(f));
      if (st.mixer.out) out.add(st.mixer.out);
    }
  }
  for (const f of g.floorItems) itemFoods(f.item, out);
  out.delete('charred');
  return out;
}

const list = (f: string | string[]) => (Array.isArray(f) ? f : [f]);

function nearest(g: Game, pred: (s: Station) => boolean): Station | null {
  const c = g.chefs[g.control[0] ?? 0];
  let best: Station | null = null;
  let bd = Infinity;
  for (const s of g.stations)
    if (pred(s)) {
      const d = Math.hypot(s.x - c.x, s.y - c.y);
      if (d < bd) {
        bd = d;
        best = s;
      }
    }
  return best;
}

function need(g: Game, food: string, have: Set<string>, depth = 0): GuideStep | null {
  if (have.has(food) || depth > 10) return null;
  const p = producerOf(food);
  const sub = (inputs: string[]) => {
    for (const f of inputs) {
      const s = need(g, f, have, depth + 1);
      if (s) return s;
    }
    return null;
  };
  const toolStep = (tool: string): GuideStep => ({
    kind: 'tool',
    tool,
    food,
    station: tool === 'combine' || tool === 'piping' ? null : nearest(g, (s) => s.type === tool),
  });
  switch (p.kind) {
    case 'crate':
      return { kind: 'crate', food, station: nearest(g, (s) => s.type === 'crate' && s.food === food) };
    case 'process':
      return sub(list(p.rule.from)) ?? toolStep(p.rule.tool);
    case 'mix':
      return sub(p.rule.inputs) ?? toolStep('mixer');
    case 'cook':
      return sub(list(p.rule.from)) ?? toolStep(p.rule.tool);
    case 'pipe':
      return sub([p.rule.fill]) ?? toolStep('piping');
    case 'combine':
      return sub(p.rule.inputs) ?? toolStep('combine');
    case 'produce':
      return toolStep(p.rule.tool);
  }
}

/** Next step for the oldest order (or `recipe`), or null when nothing is pending. */
export function nextStep(g: Game): GuideStep | null {
  const order = g.orders[0];
  if (!order) return null;
  const parts = order.parts.filter((p): p is string => !!p);
  void RECIPES;
  const have = foodsInKitchen(g);
  // a plate already carrying the whole order -> serve it
  const plated = (it: Item | null | undefined) => !!it && it.type === 'plate' && parts.every((p) => it.contents.includes(p));
  if (g.chefs.some((c) => plated(c.held)) || g.stations.some((s) => s.type !== 'serve' && plated(s.item)))
    return { kind: 'serve', station: nearest(g, (s) => s.type === 'serve') };
  for (const part of parts) {
    const s = need(g, part, have);
    if (s) return s;
  }
  return { kind: 'plate', foods: parts, station: nearest(g, (s) => s.type === 'plates') };
}
