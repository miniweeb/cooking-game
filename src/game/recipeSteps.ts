// Recipe graph helpers: how each food is produced, and visual step chains for briefings.
import { COMBINE, COOK, MIX, PIPE, PROCESS, PRODUCE, RECIPES, defaultParts } from './data';
import type { CombineRule, CookRule, MixRule, PipeRule, ProcessRule, ProduceRule } from './data';

export type Producer =
  | { kind: 'crate' }
  | { kind: 'process'; rule: ProcessRule }
  | { kind: 'mix'; rule: MixRule }
  | { kind: 'cook'; rule: CookRule }
  | { kind: 'produce'; rule: ProduceRule }
  | { kind: 'combine'; rule: CombineRule }
  | { kind: 'pipe'; rule: PipeRule };

export function producerOf(food: string): Producer {
  const cook = COOK.find((c) => c.to === food);
  if (cook) return { kind: 'cook', rule: cook };
  const mix = MIX.find((m) => m.out === food);
  if (mix) return { kind: 'mix', rule: mix };
  const proc = PROCESS.find((p) => p.to === food && p.mode !== 'auto');
  if (proc) return { kind: 'process', rule: proc };
  const prod = PRODUCE.find((p) => p.out === food);
  if (prod) return { kind: 'produce', rule: prod };
  const comb = COMBINE.find((c) => c.out === food);
  if (comb) return { kind: 'combine', rule: comb };
  const pipe = PIPE.find((p) => p.add === food);
  if (pipe) return { kind: 'pipe', rule: pipe };
  return { kind: 'crate' };
}

export type StepToken = { kind: 'food'; id: string } | { kind: 'tool'; id: string } | { kind: 'plus' };

const list = (f: string | string[]) => (Array.isArray(f) ? f : [f]);

function joined(inputs: string[]): StepToken[] {
  const sortedIn = [...inputs].sort((a, b) => foodChain(b).length - foodChain(a).length);
  const out: StepToken[] = [];
  sortedIn.forEach((f, i) => {
    if (i) out.push({ kind: 'plus' });
    out.push(...foodChain(f));
  });
  return out;
}

export function foodChain(food: string, depth = 0): StepToken[] {
  if (depth > 12) return [{ kind: 'food', id: food }];
  const p = producerOf(food);
  const me: StepToken = { kind: 'food', id: food };
  switch (p.kind) {
    case 'crate':
      return [me];
    case 'process':
      return [...joined(list(p.rule.from)), { kind: 'tool', id: p.rule.tool }, me];
    case 'mix':
      return [...joined(p.rule.inputs), { kind: 'tool', id: 'mixer' }, me];
    case 'cook':
      return [...joined(list(p.rule.from)), { kind: 'tool', id: p.rule.tool }, me];
    case 'produce':
      return [{ kind: 'food', id: p.rule.container }, { kind: 'tool', id: p.rule.tool }, me];
    case 'combine':
      return [...joined(p.rule.inputs), { kind: 'tool', id: 'combine' }, me];
    case 'pipe':
      return [...foodChain(p.rule.fill, depth + 1), { kind: 'tool', id: 'piping' }, me];
  }
}

/** One chain per plated part (default variant), longest first. */
export function recipeChains(recipe: string, parts = defaultParts(recipe)): StepToken[][] {
  void RECIPES;
  return parts.map((f) => foodChain(f)).sort((a, b) => b.length - a.length);
}
