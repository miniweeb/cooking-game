// Turns recipe data into a visual step chain for briefings and the recipe book.
import { COOK, MIX, PROCESS, RECIPES } from './data';
import type { StationType } from './types';

export type StepToken = { kind: 'food'; id: string } | { kind: 'tool'; id: StationType } | { kind: 'plus' };

export function foodChain(food: string): StepToken[] {
  const p = PROCESS.find((r) => r.to === food);
  if (p) return [...foodChain(p.from), { kind: 'tool', id: p.tool }, { kind: 'food', id: food }];
  const c = COOK.find((r) => r.to === food);
  if (c) return [...foodChain(c.from), { kind: 'tool', id: c.tool }, { kind: 'food', id: food }];
  const m = MIX.find((r) => r.out === food);
  if (m) {
    const inputs = [...m.inputs].sort((a, b) => foodChain(b).length - foodChain(a).length);
    const out: StepToken[] = [];
    inputs.forEach((f, i) => {
      if (i) out.push({ kind: 'plus' });
      out.push(...foodChain(f));
    });
    return [...out, { kind: 'tool', id: m.tool }, { kind: 'food', id: food }];
  }
  return [{ kind: 'food', id: food }];
}

/** One chain per plated part, longest first. */
export function recipeChains(recipe: string): StepToken[][] {
  return RECIPES[recipe].parts.map(foodChain).sort((a, b) => b.length - a.length);
}
