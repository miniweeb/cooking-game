// Generic scripted bot used by tests (and attract mode) to prove levels are winnable.
// It reads the recipe graph, so new recipes need no bot changes.
// Generators: each yield is the input for one simulation step.
import { CONTAINERS, CONTAINER_TYPES, FOODS, MIX, STATION_DEFS, containerAccepts, itemFoods, stationAcceptsItem } from './data';
import { producerOf } from './recipeSteps';
import { Game, isContainer } from './sim';
import type { Chef, ContainerType, PlayerInput, Station, StationType } from './types';
import { emptyInput } from './types';

type Script = Generator<PlayerInput, boolean, void>;
const list = (f: string | string[]) => (Array.isArray(f) ? f : [f]);

export class Bot {
  private gen: Script;
  private done = false;
  /** stations the bot is using as assembly spots (avoid stashing there) */
  private reserved = new Set<number>();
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

  // ------------------------------------------------------------ movement
  private *wait(cond: () => boolean, max = 60 * 30): Script {
    for (let i = 0; i < max; i++) {
      if (cond()) return true;
      if (this.game.ended) return false;
      yield emptyInput();
    }
    return false;
  }

  private *press(kind: 'pick' | 'throw' | 'useTap'): Script {
    const inp = emptyInput();
    inp[kind] = true;
    if (kind === 'useTap') inp.use = true;
    yield inp;
    yield emptyInput();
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

  private path(goals: { x: number; y: number }[], avoidOther = true): { x: number; y: number }[] | null {
    const g = this.game;
    const sx = Math.round(this.chef.x);
    const sy = Math.round(this.chef.y);
    const other = g.chefs.find((c) => c.id !== this.chefId);
    const blocked = (x: number, y: number) =>
      g.solid(x, y) || (avoidOther && !!other && Math.round(other.x) === x && Math.round(other.y) === y);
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
    return avoidOther ? this.path(goals, false) : null;
  }

  reachable(st: Station): boolean {
    return this.neighbors(st).length > 0 && !!this.path(this.neighbors(st), false);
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

  private *holdUse(st: Station, cond: () => boolean, mash = false): Script {
    if (!(yield* this.goTo(st))) return false;
    for (let i = 0; i < 60 * 25; i++) {
      if (cond()) return true;
      if (this.game.ended) return false;
      if (mash) {
        yield* this.press('useTap');
      } else {
        const inp = emptyInput();
        inp.use = true;
        yield inp;
      }
    }
    return false;
  }

  private find(pred: (s: Station) => boolean): Station | undefined {
    const c = this.chef;
    return this.game.stations
      .filter((s) => s.fire <= 0 && pred(s) && this.neighbors(s).length > 0)
      .sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y))[0];
  }

  private freeCounter(): Station | undefined {
    return this.find((s) => s.type === 'counter' && !s.item && !this.reserved.has(s.id) && this.reachable(s));
  }

  private *stash(): Script {
    if (!this.chef.held) return true;
    const c = this.freeCounter();
    if (!c) return false;
    return yield* this.interact(c);
  }

  private *binHeld(): Script {
    const bin = this.find((s) => s.type === 'bin');
    if (bin) yield* this.interact(bin);
    return true;
  }

  // ------------------------------------------------------------ containers
  /** Pick up an empty container of `type` (emptying one if needed). */
  private *getContainer(type: ContainerType): Script {
    if (type === 'plate') return yield* this.getPlate();
    let st = this.find((s) => !!s.item && s.item.type === type && s.item.contents.length === 0 && !this.reserved.has(s.id));
    if (!st) st = this.find((s) => !!s.item && s.item.type === type && !this.reserved.has(s.id) && !s.item.brewing);
    if (!st) return false;
    yield* this.interact(st);
    if (this.chef.held?.contents.length) yield* this.binHeld();
    return this.chef.held?.type === type;
  }

  private *getPlate(): Script {
    const loose = this.find((s) => s.item?.type === 'plate' && s.item.contents.length === 0 && !this.reserved.has(s.id));
    if (loose) return yield* this.interact(loose);
    const stack = this.find((s) => s.type === 'plates' && s.plates > 0);
    if (stack) return yield* this.interact(stack);
    const sink = this.find((s) => s.type === 'sink');
    if (!sink) return false;
    if (sink.clean > 0) return yield* this.interact(sink);
    if (sink.dirty === 0) {
      const ret = this.find((s) => s.type === 'return');
      if (!ret) return false;
      yield* this.wait(() => ret.plates > 0, 60 * 10);
      if (ret.plates === 0) return false;
      yield* this.interact(ret);
      yield* this.interact(sink);
    }
    yield* this.holdUse(sink, () => sink.clean > 0);
    return yield* this.interact(sink);
  }

  /** Container type that can hold all of `foods` (and that `appliance` accepts). */
  private containerFor(foods: string[], appliance?: StationType, hint?: ContainerType): ContainerType | undefined {
    const ok = (c: ContainerType) =>
      foods.every((f) => containerAccepts(c, f)) &&
      CONTAINERS[c].max >= foods.length &&
      c !== 'piping' &&
      (!appliance || !STATION_DEFS[appliance] || STATION_DEFS[appliance]!.accepts.includes(c));
    if (hint && ok(hint)) return hint;
    const order: ContainerType[] = ['plate', 'tin', 'tray', 'pot', 'peel', 'dish', 'cup'];
    return order.filter((c) => CONTAINER_TYPES.includes(c)).find(ok);
  }

  /** Put an empty container of `type` on a free counter (or on `at`) and reserve it. */
  private *placeContainer(type: ContainerType, at?: Station): Generator<PlayerInput, Station | null, void> {
    yield* this.stash();
    if (!(yield* this.getContainer(type))) return null;
    const spot = at ?? this.freeCounter();
    if (!spot) return null;
    yield* this.interact(spot);
    if (spot.item?.type !== type) return null;
    this.reserved.add(spot.id);
    return spot;
  }

  // ------------------------------------------------------------ cooking
  /** Run the mixer until it holds `out`. */
  private *mix(out: string): Generator<PlayerInput, Station | null, void> {
    const rule = MIX.find((m) => m.out === out)!;
    let mixer = this.find((s) => s.type === 'mixer' && s.mixer!.out === out);
    if (mixer) return mixer;
    mixer = this.find((s) => s.type === 'mixer' && !s.mixer!.out && s.mixer!.contents.length === 0);
    if (!mixer) mixer = this.find((s) => s.type === 'mixer');
    if (!mixer) return null;
    // mixer products first (chain mixing), then loose ingredients
    const inputs = [...rule.inputs].sort((a, b) => Number(producerOf(b).kind === 'mix') - Number(producerOf(a).kind === 'mix'));
    for (const input of inputs) {
      if (producerOf(input).kind === 'mix') {
        if (!(yield* this.mix(input))) return null;
        continue;
      }
      yield* this.stash();
      if (!(yield* this.obtainHeld(input))) return null;
      yield* this.interact(mixer);
    }
    const m = mixer;
    yield* this.wait(() => m.mixer!.out === out);
    return m.mixer!.out === out ? m : null;
  }

  /** Make `food` end up inside the container sitting on `target`. */
  private *deliver(food: string, target: Station): Script {
    const p = producerOf(food);
    if (p.kind === 'mix' && !FOODS[food]?.hand) {
      const mixer = yield* this.mix(food);
      if (!mixer) return false;
      yield* this.stash();
      yield* this.interact(target); // pick container up
      yield* this.interact(mixer); // scoop
      yield* this.interact(target); // put back
      return !!target.item && itemFoods(target.item).includes(food);
    }
    if (p.kind === 'combine' && target.item && isContainer(target.item) && p.rule.inputs.every((f) => containerAccepts(target.item!.type as ContainerType, f))) {
      for (const f of p.rule.inputs) yield* this.deliver(f, target);
      return !!target.item && itemFoods(target.item).includes(food);
    }
    if (p.kind === 'pipe') {
      if (!(yield* this.fillPiping(p.rule.fill))) return false;
      const ok = yield* this.holdUse(target, () => !!target.item && target.item.contents.includes(food));
      yield* this.stash();
      return ok;
    }
    yield* this.stash();
    if (!(yield* this.obtainHeld(food, target.item && isContainer(target.item) ? (target.item.type as ContainerType) : undefined))) return false;
    yield* this.interact(target);
    if (this.chef.held && this.chef.held.type !== 'food' && this.chef.held.contents.length === 0) yield* this.stash();
    return !!target.item && itemFoods(target.item).includes(food);
  }

  private *fillPiping(fill: string): Script {
    // produce the filling somewhere we can scoop from
    const p = producerOf(fill);
    let source: Station | null;
    if (p.kind === 'mix') source = yield* this.mix(fill);
    else {
      yield* this.stash();
      if (!(yield* this.obtainHeld(fill))) return false;
      const spot = this.freeCounter();
      if (!spot) return false;
      yield* this.interact(spot);
      source = spot;
    }
    if (!source) return false;
    yield* this.stash();
    if (!(yield* this.getContainer('piping'))) return false;
    yield* this.interact(source);
    if (source.type === 'counter') {
      // leave the emptied container there
      this.reserved.delete(source.id);
    }
    return this.chef.held?.type === 'piping' && this.chef.held.contents[0] === fill;
  }

  /** End with the chef holding an item that contains exactly `food`. */
  private *obtainHeld(food: string, hint?: ContainerType): Script {
    const p = producerOf(food);
    const held = () => !!this.chef.held && itemFoods(this.chef.held).length === 1 && itemFoods(this.chef.held)[0] === food;
    switch (p.kind) {
      case 'crate': {
        const crate = this.find((s) => s.type === 'crate' && s.food === food && !s.item);
        if (!crate) return false;
        yield* this.interact(crate);
        return held();
      }
      case 'process': {
        const r = p.rule;
        const from = list(r.from);
        if (r.tool === 'torch') {
          if (!(yield* this.obtainHeld(from[0]))) return false;
          const spot = this.freeCounter();
          if (!spot) return false;
          yield* this.interact(spot);
          yield* this.getTool('torch');
          yield* this.holdUse(spot, () => !!spot.item && itemFoods(spot.item)[0] === food);
          yield* this.stash();
          yield* this.interact(spot);
          return held();
        }
        const tool = this.find((s) => s.type === r.tool && !s.item);
        if (!tool) return false;
        if (from.length > 1) {
          const type = this.containerFor(from, undefined, hint) ?? 'plate';
          const spot = yield* this.placeContainer(type, tool);
          if (!spot) return false;
          for (const f of from) if (!(yield* this.deliver(f, spot))) return false;
        } else {
          if (!(yield* this.obtainHeld(from[0]))) return false;
          yield* this.interact(tool);
        }
        yield* this.holdUse(tool, () => !!tool.item && itemFoods(tool.item)[0] === food, r.mode === 'mash');
        this.reserved.delete(tool.id);
        yield* this.interact(tool);
        return held();
      }
      case 'mix': {
        const mixer = yield* this.mix(food);
        if (!mixer) return false;
        if (FOODS[food]?.hand) {
          yield* this.stash();
          yield* this.interact(mixer);
          return held();
        }
        const type = this.containerFor([food], undefined, hint);
        if (!type) return false;
        yield* this.stash();
        if (!(yield* this.getContainer(type))) return false;
        yield* this.interact(mixer);
        return held();
      }
      case 'cook': {
        const r = p.rule;
        const from = list(r.from);
        let cooker = this.find((s) => s.type === r.tool && !s.item);
        if (!cooker) {
          const busy = this.find((s) => s.type === r.tool);
          if (!busy) return false;
          yield* this.wait(() => !busy.item, 60 * 20);
          cooker = busy;
        }
        if (from.length === 1) {
          if (!(yield* this.obtainHeld(from[0], r.container ?? hint))) return false;
          const h = this.chef.held!;
          const fits = stationAcceptsItem(r.tool, h) && (!r.container || h.type === r.container);
          if (!fits) {
            // move it into the right container first
            const type = r.container ?? this.containerFor(from, r.tool, hint);
            if (!type) return false;
            const a = this.freeCounter();
            if (!a) return false;
            yield* this.interact(a);
            const spot = yield* this.placeContainer(type);
            if (!spot) return false;
            yield* this.interact(a);
            yield* this.interact(spot);
            yield* this.stash();
            yield* this.interact(spot);
            this.reserved.delete(spot.id);
          }
        } else {
          const type = r.container ?? this.containerFor(from, r.tool, hint);
          if (!type) return false;
          const spot = yield* this.placeContainer(type);
          if (!spot) return false;
          for (const f of from) if (!(yield* this.deliver(f, spot))) return false;
          yield* this.interact(spot);
          this.reserved.delete(spot.id);
        }
        const c = cooker;
        yield* this.interact(c);
        if (r.flip) {
          yield* this.wait(() => !!c.item && c.item.flip === 1);
          yield* this.goTo(c);
          yield* this.press('useTap');
        }
        yield* this.wait(() => !!c.item && itemFoods(c.item)[0] === food);
        yield* this.interact(c);
        return held();
      }
      case 'produce': {
        const r = p.rule;
        const machine = this.find((s) => s.type === r.tool && !s.item);
        if (!machine) return false;
        yield* this.stash();
        if (!(yield* this.getContainer(r.container))) return false;
        yield* this.interact(machine);
        yield* this.goTo(machine);
        yield* this.press('useTap');
        yield* this.wait(() => !!machine.item && machine.item.contents[0] === food);
        yield* this.interact(machine);
        return held();
      }
      case 'combine': {
        const type = this.containerFor(p.rule.inputs, undefined, hint);
        if (!type) return false;
        const spot = yield* this.placeContainer(type);
        if (!spot) return false;
        for (const f of p.rule.inputs) yield* this.deliver(f, spot);
        this.reserved.delete(spot.id);
        yield* this.interact(spot);
        return held();
      }
      case 'pipe': {
        const onto = p.rule.onto ?? 'plate';
        const spot = yield* this.placeContainer(onto);
        if (!spot) return false;
        yield* this.deliver(food, spot);
        this.reserved.delete(spot.id);
        yield* this.interact(spot);
        return held();
      }
    }
  }

  private *getTool(type: 'torch' | 'extinguisher'): Script {
    if (this.chef.held?.type === type) return true;
    yield* this.stash();
    const st = this.find((s) => s.item?.type === type);
    if (!st) return false;
    return yield* this.interact(st);
  }

  // ------------------------------------------------------------ main loop
  private *fightFire(): Script {
    if (!this.game.stations.some((s) => s.fire > 0)) return true;
    yield* this.getTool('extinguisher');
    for (let i = 0; i < 10 && this.game.stations.some((s) => s.fire > 0); i++) {
      const fire = this.find((s) => s.fire > 0) ?? this.game.stations.find((s) => s.fire > 0);
      if (!fire) break;
      yield* this.holdUse(fire, () => fire.fire <= 0);
    }
    yield* this.stash();
    return true;
  }

  private *main(): Script {
    const g = this.game;
    while (!g.ended) {
      yield* this.fightFire();
      const order = g.orders[0];
      if (!order) {
        yield emptyInput();
        continue;
      }
      this.reserved.clear();
      yield* this.stash();
      const plateSt = yield* this.placeContainer('plate');
      if (!plateSt) {
        yield emptyInput();
        continue;
      }
      const parts = [...order.parts].sort((a, b) => depth(b) - depth(a));
      let ok = true;
      for (const part of parts) {
        if (g.ended) return true;
        yield* this.fightFire();
        if (!(yield* this.deliver(part, plateSt))) {
          ok = false;
          break;
        }
      }
      yield* this.stash();
      yield* this.interact(plateSt);
      this.reserved.delete(plateSt.id);
      if (ok) {
        const serve = this.find((s) => s.type === 'serve');
        if (serve) yield* this.interact(serve);
      }
      if (this.chef.held && isContainer(this.chef.held)) {
        yield* this.binHeld();
        yield* this.stash();
      }
    }
    return true;
  }
}

function depth(food: string, d = 0): number {
  if (d > 10) return d;
  const p = producerOf(food);
  switch (p.kind) {
    case 'crate':
      return 0;
    case 'mix':
      return 1 + Math.max(...p.rule.inputs.map((f) => depth(f, d + 1)));
    case 'cook':
    case 'process':
      return 2 + Math.max(...list(p.rule.from).map((f) => depth(f, d + 1)));
    case 'combine':
      return 1 + Math.max(...p.rule.inputs.map((f) => depth(f, d + 1)));
    case 'pipe':
      return 1 + depth(p.rule.fill, d + 1);
    case 'produce':
      return 2;
  }
}

/** Run a level to the end with a bot; returns the finished game. */
export function simulate(game: Game, dt = 1 / 60): Game {
  const bot = new Bot(game, game.control[0]);
  let guard = 0;
  while (!game.ended && guard++ < 60 * 60 * 30) {
    game.step(dt, [bot.next()]);
  }
  return game;
}

