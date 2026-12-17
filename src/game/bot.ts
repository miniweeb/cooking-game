// Scripted bot used by tests (and attract mode) to prove levels are winnable.
// Uses generators: each yield is the input for one simulation step.
import { COOK, MIX, PROCESS, RECIPES } from './data';
import { Game, isContainer } from './sim';
import type { Chef, PlayerInput, Station } from './types';
import { emptyInput } from './types';

type Script = Generator<PlayerInput, boolean, void>;

export class Bot {
  private gen: Script;
  private done = false;
  constructor(
    private game: Game,
    private chefId: number,
  ) {
    this.gen = this.main();
  }

  get chef(): Chef {
    return this.game.chefs[this.chefId];
  }

  next(): PlayerInput {
    if (this.done) return emptyInput();
    const r = this.gen.next();
    if (r.done) {
      this.done = true;
      return emptyInput();
    }
    return r.value;
  }

  // ------------------------------------------------------------ helpers
  private *wait(cond: () => boolean, max = 60 * 30): Script {
    for (let i = 0; i < max; i++) {
      if (cond()) return true;
      yield emptyInput();
    }
    return false;
  }

  private *press(kind: 'pick' | 'throw'): Script {
    const inp = emptyInput();
    inp[kind] = true;
    yield inp;
    return true;
  }

  private neighbors(st: Station): { x: number; y: number }[] {
    const g = this.game;
    return [
      { x: st.x + 1, y: st.y },
      { x: st.x - 1, y: st.y },
      { x: st.x, y: st.y + 1 },
      { x: st.x, y: st.y - 1 },
    ].filter((p) => !g.solid(p.x, p.y));
  }

  private path(goals: { x: number; y: number }[]): { x: number; y: number }[] | null {
    const g = this.game;
    const sx = Math.round(this.chef.x);
    const sy = Math.round(this.chef.y);
    const other = g.chefs.find((c) => c.id !== this.chefId);
    const blocked = (x: number, y: number) =>
      g.solid(x, y) || (!!other && Math.round(other.x) === x && Math.round(other.y) === y);
    const key = (x: number, y: number) => y * g.width + x;
    const prev = new Map<number, number>();
    const q: [number, number][] = [[sx, sy]];
    prev.set(key(sx, sy), -1);
    const goalSet = new Set(goals.map((p) => key(p.x, p.y)));
    while (q.length) {
      const [x, y] = q.shift()!;
      if (goalSet.has(key(x, y))) {
        const out: { x: number; y: number }[] = [];
        let k = key(x, y);
        while (k !== -1) {
          out.unshift({ x: k % g.width, y: Math.floor(k / g.width) });
          k = prev.get(k)!;
        }
        return out;
      }
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const nx = x + dx;
        const ny = y + dy;
        if (blocked(nx, ny) || prev.has(key(nx, ny))) continue;
        prev.set(key(nx, ny), key(x, y));
        q.push([nx, ny]);
      }
    }
    return null;
  }

  /** Walk next to `st` and face it. */
  private *goTo(st: Station): Script {
    for (let attempt = 0; attempt < 6; attempt++) {
      const p = this.path(this.neighbors(st));
      if (!p) {
        yield emptyInput();
        continue;
      }
      for (const node of p.slice(1)) {
        let guard = 0;
        while (Math.hypot(node.x - this.chef.x, node.y - this.chef.y) > 0.18 && guard++ < 120) {
          const inp = emptyInput();
          inp.moveX = node.x - this.chef.x;
          inp.moveY = node.y - this.chef.y;
          const m = Math.hypot(inp.moveX, inp.moveY);
          inp.moveX /= m;
          inp.moveY /= m;
          yield inp;
        }
      }
      // face the station
      for (let i = 0; i < 30; i++) {
        const want = Math.atan2(st.y - this.chef.y, st.x - this.chef.x);
        let diff = Math.abs(want - this.chef.face) % (Math.PI * 2);
        if (diff > Math.PI) diff = Math.PI * 2 - diff;
        if (diff < 0.2 && this.game.targetStation(this.chef) === st) return true;
        const inp = emptyInput();
        inp.moveX = Math.cos(want) * 0.3;
        inp.moveY = Math.sin(want) * 0.3;
        yield inp;
      }
      if (this.game.targetStation(this.chef) === st) return true;
    }
    return false;
  }

  private *interact(st: Station): Script {
    if (!(yield* this.goTo(st))) return false;
    yield* this.press('pick');
    return true;
  }

  private *holdUse(cond: () => boolean): Script {
    for (let i = 0; i < 60 * 20; i++) {
      if (cond()) return true;
      const inp = emptyInput();
      inp.use = true;
      yield inp;
    }
    return false;
  }

  private find(pred: (s: Station) => boolean): Station | undefined {
    const c = this.chef;
    return this.game.stations
      .filter(pred)
      .sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0];
  }

  private freeCounter(): Station | undefined {
    return this.find((s) => s.type === 'counter' && !s.item && s.fire <= 0 && this.neighbors(s).length > 0);
  }

  /** Put whatever is held on a free counter. */
  private *stash(): Script {
    if (!this.chef.held) return true;
    const c = this.freeCounter();
    if (!c) return false;
    return yield* this.interact(c);
  }

  // ------------------------------------------------------------ recipes
  /** Get a loose food item into the hand (crate or processing). */
  private *obtainFood(food: string): Script {
    const crate = this.find((s) => s.type === 'crate' && s.food === food && !s.item);
    if (crate) return yield* this.interact(crate);
    const rule = PROCESS.find((p) => p.to === food);
    if (!rule) return false;
    if (!(yield* this.obtainFood(rule.from))) return false;
    const tool = this.find((s) => s.type === rule.tool && !s.item && s.fire <= 0);
    if (!tool) return false;
    yield* this.interact(tool);
    yield* this.holdUse(() => tool.item?.food === food);
    return yield* this.interact(tool);
  }

  /** Fill the mixer with the inputs of the rule producing `out` and wait. */
  private *mix(out: string): Script {
    const rule = MIX.find((m) => m.out === out)!;
    const mixer = this.find((s) => s.type === 'mixer' && !s.mixer!.out && s.mixer!.contents.length === 0 && s.fire <= 0);
    if (!mixer) return false;
    for (const input of rule.inputs) {
      if (!(yield* this.obtainFood(input))) return false;
      yield* this.interact(mixer);
    }
    yield* this.wait(() => mixer.mixer!.out === out);
    return true;
  }

  private findItemStation(pred: (s: Station) => boolean): Station | undefined {
    return this.find((s) => !!s.item && s.fire <= 0 && pred(s));
  }

  /** Add `part` to the plate sitting on `plateSt`. */
  private *addPart(part: string, plateSt: Station): Script {
    const cook = COOK.find((c) => c.to === part);
    if (cook) {
      // batter -> tin -> oven
      if (!(yield* this.mix(cook.from))) return false;
      const mixer = this.find((s) => s.type === 'mixer' && s.mixer!.out === cook.from)!;
      const tinSt = this.findItemStation((s) => s.item!.type === 'tin' && s.type !== 'oven');
      if (!tinSt) return false;
      yield* this.interact(tinSt);
      if (this.chef.held?.contents.length) {
        const bin = this.find((s) => s.type === 'bin')!;
        yield* this.interact(bin);
      }
      yield* this.interact(mixer);
      const oven = this.find((s) => s.type === 'oven' && !s.item && s.fire <= 0)!;
      yield* this.interact(oven);
      yield* this.wait(() => oven.item?.contents[0] === part);
      yield* this.interact(oven); // take tin
      yield* this.interact(plateSt); // transfer onto plate
      yield* this.stash();
      return plateSt.item!.contents.includes(part);
    }
    const mixRule = MIX.find((m) => m.out === part);
    if (mixRule) {
      if (!(yield* this.mix(part))) return false;
      const mixer = this.find((s) => s.type === 'mixer' && s.mixer!.out === part)!;
      yield* this.interact(plateSt); // pick plate up
      yield* this.interact(mixer); // scoop into plate
      yield* this.interact(plateSt); // put plate back
      return true;
    }
    if (!(yield* this.obtainFood(part))) return false;
    yield* this.interact(plateSt);
    return true;
  }

  private *getPlate(): Script {
    const g = this.game;
    const stack = this.find((s) => s.type === 'plates' && s.plates > 0);
    if (stack) return yield* this.interact(stack);
    const sink = this.find((s) => s.type === 'sink')!;
    if (sink.clean > 0) return yield* this.interact(sink);
    if (sink.dirty === 0) {
      const ret = this.find((s) => s.type === 'return');
      if (!ret) return false;
      yield* this.wait(() => ret.plates > 0, 60 * 10);
      if (ret.plates === 0) return false;
      yield* this.interact(ret);
      yield* this.interact(sink);
    }
    yield* this.goTo(sink);
    yield* this.holdUse(() => sink.clean > 0);
    void g;
    return yield* this.interact(sink);
  }

  private *main(): Script {
    const g = this.game;
    while (!g.ended) {
      const order = g.orders[0];
      if (!order) {
        yield emptyInput();
        continue;
      }
      const recipe = RECIPES[order.recipe];
      // free hands
      yield* this.stash();
      if (!(yield* this.getPlate())) {
        yield emptyInput();
        continue;
      }
      const plateSt = this.freeCounter();
      if (!plateSt) return false;
      yield* this.interact(plateSt);
      // cook-based parts first (longest)
      const parts = [...recipe.parts].sort(
        (a, b) => Number(!!COOK.find((c) => c.to === b)) - Number(!!COOK.find((c) => c.to === a)),
      );
      for (const part of parts) {
        if (g.ended) return true;
        yield* this.addPart(part, plateSt);
      }
      // serve to any open order that matches
      yield* this.interact(plateSt);
      const serve = this.find((s) => s.type === 'serve')!;
      yield* this.interact(serve);
      if (this.chef.held && isContainer(this.chef.held)) {
        // order expired meanwhile: drop it in the bin and keep plate
        const bin = this.find((s) => s.type === 'bin')!;
        yield* this.interact(bin);
        yield* this.stash();
      }
    }
    return true;
  }
}

/** Run a level to the end with bots; returns the finished game. */
export function simulate(game: Game, dt = 1 / 60): Game {
  const bot = new Bot(game, game.control[0]);
  let guard = 0;
  while (!game.ended && guard++ < 60 * 60 * 20) {
    game.step(dt, [bot.next()]);
  }
  return game;
}
