// Core gameplay simulation. Deterministic, fixed-step, renderer-agnostic.
import {
  CONTAINERS,
  FOODS,
  LEGEND,
  PIPE,
  PRODUCE,
  RECIPES,
  STATION_DEFS,
  combineMatch,
  containerAccepts,
  cookByOutput,
  cookFor,
  defaultParts,
  isContainerType,
  mixMatch,
  mixerAccepts,
  processByOutput,
  processFor,
  recipeVariants,
  sameSet,
  stationAcceptsItem,
} from './data';
import { Rng } from './rng';
import type {
  Chef,
  FloorItem,
  GameEvent,
  Item,
  ItemType,
  LevelData,
  Order,
  PlayerInput,
  Projectile,
  Station,
  StationType,
} from './types';

export const PROCESS_TOOLS: StationType[] = ['sifter', 'board', 'roller', 'turntable'];
export const COOKERS: StationType[] = ['oven', 'pizzaOven', 'stove', 'fryer', 'fridge', 'freezer'];

export const TUNING = {
  chefRadius: 0.34,
  speed: 4.6,
  accel: 18,
  dashSpeed: 13,
  dashTime: 0.16,
  dashCooldown: 0.45,
  throwSpeed: 9,
  gravity: 16,
  fireGrow: 0.6,
  fireSpreadEvery: 6,
  smoulderToFire: 2.5,
  sprayRate: 1.6,
  sprayRange: 2.8,
  washTime: 1.8,
  plateReturnDelay: 6,
  tipMax: 12,
  timeWarn: 30,
};


export interface GameOptions {
  seed?: number;
  /** number of human players (1–3); each controls one chef, except 1P which can swap */
  players?: number;
  /** chefs in the kitchen (default: max(2, players)); 1 = solo chef */
  chefs?: number;
  characters?: string[];
  /** untimed practice of one recipe: no clock, no expiry, ends after one delivery */
  practice?: string;
}

export interface Snapshot {
  chefs: Chef[];
  stations: Station[];
  floorItems: FloorItem[];
  projectiles: Projectile[];
  orders: Order[];
  control: number[];
  score: number;
  combo: number;
  delivered: number;
  failed: number;
  tipsTotal: number;
  time: number;
  timeLeft: number;
  ended: boolean;
}

export class Game {
  readonly level: LevelData;
  readonly practice: string | null;
  readonly width: number;
  readonly height: number;
  readonly grid: (Station | null)[][];
  readonly stations: Station[] = [];
  readonly chefs: Chef[] = [];
  floorItems: FloorItem[] = [];
  projectiles: Projectile[] = [];
  orders: Order[] = [];
  /** which chef each player controls */
  control: number[];
  score = 0;
  combo = 0;
  delivered = 0;
  failed = 0;
  tipsTotal = 0;
  time = 0;
  timeLeft: number;
  ended = false;
  events: GameEvent[] = [];
  private uid = 1;
  private rng: Rng;
  private nextOrderIn = 1;
  private pendingReturns: number[] = [];

  constructor(level: LevelData, opts: GameOptions = {}) {
    this.level = level;
    this.practice = opts.practice ?? null;
    this.rng = new Rng(opts.seed ?? 1234);
    this.height = level.layout.length;
    this.width = Math.max(...level.layout.map((r) => r.length));
    this.timeLeft = level.duration;
    this.grid = [];
    const spawns: { x: number; y: number; i: number }[] = [];
    for (let y = 0; y < this.height; y++) {
      const row: (Station | null)[] = [];
      for (let x = 0; x < this.width; x++) {
        const ch = level.layout[y][x] ?? '.';
        const lg = LEGEND[ch];
        if (!lg) throw new Error(`Unknown tile '${ch}' at ${x},${y} in level ${level.id}`);
        if (lg.spawn !== undefined) spawns.push({ x, y, i: lg.spawn });
        if (lg.station) {
          const st: Station = {
            id: this.stations.length,
            type: lg.station,
            x,
            y,
            item: null,
            food: lg.food,
            dirty: 0,
            clean: 0,
            plates: 0,
            fire: 0,
            spreadTimer: 0,
            smoulder: 0,
            work: 0,
            busy: 0,
          };
          if (st.type === 'mixer') st.mixer = { contents: [], out: null, progress: 0, time: 0 };
          this.stations.push(st);
          row.push(st);
        } else row.push(null);
      }
      this.grid.push(row);
    }
    const plateStack = this.stations.find((s) => s.type === 'plates');
    if (plateStack) plateStack.plates = level.plates;
    for (const c of level.crates ?? []) {
      const st = this.stationAt(c.x, c.y);
      if (!st || st.type !== 'crate') throw new Error(`No crate at ${c.x},${c.y} in ${level.id}`);
      st.food = c.food;
    }
    for (const st of this.stations)
      if (st.type === 'crate' && !st.food) throw new Error(`Crate without food at ${st.x},${st.y} in ${level.id}`);
    for (const it of level.items) {
      const st = this.stationAt(it.x, it.y);
      if (!st) throw new Error(`Item placed on floor at ${it.x},${it.y}`);
      st.item = this.makeItem(it.type, it.food);
      if (it.contents) st.item.contents = [...it.contents];
      if (it.type === 'piping' && it.contents?.length) st.item.count = CONTAINERS.piping.charges ?? 3;
    }
    spawns.sort((a, b) => a.i - b.i);
    const chars = opts.characters ?? ['may', 'khoi', 'teo'];
    const players = Math.max(1, Math.min(3, opts.players ?? 1));
    const nChefs = Math.max(players, Math.min(3, opts.chefs ?? Math.max(2, players)));
    for (let i = 0; i < nChefs; i++) {
      const sp = spawns[i] ?? this.freeSpot(spawns[0] ?? { x: 1, y: 1 });
      this.chefs.push({
        id: i,
        x: sp.x,
        y: sp.y,
        vx: 0,
        vy: 0,
        face: Math.PI / 2,
        px: sp.x,
        py: sp.y,
        pface: Math.PI / 2,
        held: null,
        dashTime: 0,
        dashCooldown: 0,
        working: false,
        spraying: false,
        moveAmt: 0,
        character: chars[i] ?? 'may',
      });
    }
    this.control = Array.from({ length: players }, (_, i) => i);
  }

  /** Nearest walkable tile to `from` not used by another chef (for extra players). */
  private freeSpot(from: { x: number; y: number }): { x: number; y: number } {
    let best = from;
    let bd = Infinity;
    for (let y = 0; y < this.height; y++)
      for (let x = 0; x < this.width; x++) {
        if (this.solid(x, y) || this.chefs.some((c) => Math.round(c.x) === x && Math.round(c.y) === y)) continue;
        const d = Math.hypot(x - from.x, y - from.y);
        if (d < bd) {
          bd = d;
          best = { x, y };
        }
      }
    return best;
  }

  // ------------------------------------------------------------ online (host-authoritative)
  /**
   * Plain-data copy of everything that changes during play. Stations are sent only when they
   * differ from `prev` (pass the same map each call): a kitchen barely changes between snapshots.
   */
  snapshot(prev: Map<number, string>): Snapshot {
    const stations: Station[] = [];
    for (const st of this.stations) {
      const j = JSON.stringify(st);
      if (prev.get(st.id) !== j) {
        prev.set(st.id, j);
        stations.push(st);
      }
    }
    return {
      chefs: this.chefs,
      stations,
      floorItems: this.floorItems,
      projectiles: this.projectiles,
      orders: this.orders,
      control: this.control,
      score: this.score,
      combo: this.combo,
      delivered: this.delivered,
      failed: this.failed,
      tipsTotal: this.tipsTotal,
      time: this.time,
      timeLeft: this.timeLeft,
      ended: this.ended,
    };
  }

  /** Guest side: take the host's state. Station objects are updated in place (the grid points at them). */
  applySnapshot(s: Snapshot): void {
    for (const st of s.stations) Object.assign(this.stations[st.id], st);
    s.chefs.forEach((c, i) => {
      const mine = this.chefs[i];
      if (!mine) return;
      // keep the last position as the interpolation start so movement stays smooth between snapshots
      const px = mine.x;
      const py = mine.y;
      const pface = mine.face;
      Object.assign(mine, c, { px, py, pface });
    });
    this.floorItems = s.floorItems;
    this.projectiles = s.projectiles;
    this.orders = s.orders;
    this.control = s.control;
    this.score = s.score;
    this.combo = s.combo;
    this.delivered = s.delivered;
    this.failed = s.failed;
    this.tipsTotal = s.tipsTotal;
    this.time = s.time;
    this.timeLeft = s.timeLeft;
    this.ended = s.ended;
  }

  makeItem(type: ItemType, food?: string): Item {
    return { uid: this.uid++, type, food, contents: [], progress: 0, cook: 0, count: 1, flip: 0 };
  }

  stationAt(x: number, y: number): Station | null {
    if (y < 0 || y >= this.height || x < 0 || x >= this.width) return null;
    return this.grid[y][x];
  }

  /** Solid = any station or outside the map. */
  solid(x: number, y: number): boolean {
    if (y < 0 || y >= this.height || x < 0 || x >= this.width) return true;
    return this.grid[y][x] !== null;
  }

  // ---------------------------------------------------------------- step
  step(dt: number, inputs: PlayerInput[]): void {
    if (this.ended) return;
    this.events = [];
    this.time += dt;
    const prevLeft = this.timeLeft;
    if (!this.practice) this.timeLeft = Math.max(0, this.timeLeft - dt);
    if (prevLeft > TUNING.timeWarn && this.timeLeft <= TUNING.timeWarn) this.emit({ type: 'timeWarn' });

    // player -> chef mapping & swap
    const driven = new Map<number, PlayerInput>();
    inputs.forEach((inp, p) => {
      if (p >= this.control.length) return;
      if (inp.swap && this.control.length === 1) {
        this.control[0] = (this.control[0] + 1) % this.chefs.length;
        this.emit({ type: 'swap', player: p, chef: this.control[0] });
      }
      driven.set(this.control[p], inp);
    });

    for (const chef of this.chefs) {
      const inp = driven.get(chef.id);
      this.updateChef(chef, inp, dt);
    }
    this.separateChefs();
    this.updateProjectiles(dt);
    this.updateStations(dt);
    this.updateOrders(dt);
    this.updateReturns(dt);

    if (this.timeLeft <= 0) {
      this.ended = true;
      this.emit({ type: 'end' });
    }
  }

  private emit(e: GameEvent) {
    this.events.push(e);
  }

  // ---------------------------------------------------------------- chefs
  private updateChef(chef: Chef, inp: PlayerInput | undefined, dt: number) {
    chef.px = chef.x;
    chef.py = chef.y;
    chef.pface = chef.face;
    let mx = inp?.moveX ?? 0;
    let my = inp?.moveY ?? 0;
    const mag = Math.hypot(mx, my);
    if (mag > 1) {
      mx /= mag;
      my /= mag;
    }
    chef.dashCooldown = Math.max(0, chef.dashCooldown - dt);
    if (inp?.dash && chef.dashCooldown <= 0) {
      chef.dashTime = TUNING.dashTime;
      chef.dashCooldown = TUNING.dashCooldown;
      this.emit({ type: 'dash', chef: chef.id });
    }
    if (mag > 0.15) {
      const target = Math.atan2(my, mx);
      chef.face = lerpAngle(chef.face, target, 1 - Math.exp(-dt * 22));
    }
    const k = 1 - Math.exp(-dt * TUNING.accel);
    chef.vx += (mx * TUNING.speed - chef.vx) * k;
    chef.vy += (my * TUNING.speed - chef.vy) * k;
    if (chef.dashTime > 0) {
      chef.dashTime -= dt;
      chef.vx = Math.cos(chef.face) * TUNING.dashSpeed;
      chef.vy = Math.sin(chef.face) * TUNING.dashSpeed;
    }
    chef.x += chef.vx * dt;
    chef.y += chef.vy * dt;
    this.collideChef(chef);
    chef.moveAmt = Math.min(1, Math.hypot(chef.vx, chef.vy) / TUNING.speed);

    chef.working = false;
    chef.spraying = false;
    if (!inp) return;

    const target = this.targetStation(chef);
    if (inp.pick) this.doPick(chef, target);
    if (inp.throw) this.doThrow(chef);
    const held = chef.held?.type;
    const carriedTool = held === 'extinguisher' || held === 'torch' || held === 'piping';
    if (inp.use || inp.useTap) {
      this.doUse(chef, target, dt, inp.useTap);
      // one press is enough: latch onto the station's timed work
      if (inp.useTap && chef.working && target && !carriedTool) chef.latch = target.id;
    } else if (chef.latch != null) {
      if (mag > 0.15 || !target || target.id !== chef.latch || carriedTool) chef.latch = null;
      else {
        this.doUse(chef, target, dt, false);
        if (!chef.working) chef.latch = null;
      }
    }
  }

  private collideChef(chef: Chef) {
    const r = TUNING.chefRadius;
    for (let iter = 0; iter < 3; iter++) {
      const cx = Math.round(chef.x);
      const cy = Math.round(chef.y);
      for (let ty = cy - 1; ty <= cy + 1; ty++) {
        for (let tx = cx - 1; tx <= cx + 1; tx++) {
          if (!this.solid(tx, ty)) continue;
          const px = clamp(chef.x, tx - 0.5, tx + 0.5);
          const py = clamp(chef.y, ty - 0.5, ty + 0.5);
          const dx = chef.x - px;
          const dy = chef.y - py;
          const d2 = dx * dx + dy * dy;
          if (d2 < r * r) {
            const d = Math.sqrt(d2) || 0.0001;
            const push = r - d;
            chef.x += (dx / d) * push;
            chef.y += (dy / d) * push;
            // kill velocity into the wall
            const nx = dx / d;
            const ny = dy / d;
            const vn = chef.vx * nx + chef.vy * ny;
            if (vn < 0) {
              chef.vx -= vn * nx;
              chef.vy -= vn * ny;
            }
          }
        }
      }
    }
  }

  private separateChefs() {
    const [a, b] = this.chefs;
    if (!a || !b) return;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const d = Math.hypot(dx, dy);
    const min = TUNING.chefRadius * 2;
    if (d < min && d > 0.0001) {
      const p = (min - d) / 2;
      a.x -= (dx / d) * p;
      a.y -= (dy / d) * p;
      b.x += (dx / d) * p;
      b.y += (dy / d) * p;
      this.collideChef(a);
      this.collideChef(b);
    }
  }

  /** The station the chef is facing (best candidate among nearby tiles). */
  targetStation(chef: Chef): Station | null {
    const fx = Math.cos(chef.face);
    const fy = Math.sin(chef.face);
    const cx = Math.round(chef.x);
    const cy = Math.round(chef.y);
    let best: Station | null = null;
    let bestScore = Infinity;
    for (let ty = cy - 1; ty <= cy + 1; ty++) {
      for (let tx = cx - 1; tx <= cx + 1; tx++) {
        const st = this.stationAt(tx, ty);
        if (!st) continue;
        const dx = tx - chef.x;
        const dy = ty - chef.y;
        const d = Math.hypot(dx, dy);
        if (d > 1.35) continue;
        const cos = (dx * fx + dy * fy) / (d || 1);
        if (cos < 0.45) continue;
        const score = d * (2 - cos);
        if (score < bestScore) {
          bestScore = score;
          best = st;
        }
      }
    }
    return best;
  }

  private floorItemInFront(chef: Chef): FloorItem | null {
    const fx = chef.x + Math.cos(chef.face) * 0.55;
    const fy = chef.y + Math.sin(chef.face) * 0.55;
    let best: FloorItem | null = null;
    let bd = 0.75;
    for (const f of this.floorItems) {
      const d = Math.hypot(f.x - fx, f.y - fy);
      if (d < bd) {
        bd = d;
        best = f;
      }
    }
    return best;
  }

  // ---------------------------------------------------------------- actions
  private doPick(chef: Chef, st: Station | null) {
    if (!chef.held) {
      // floor items first if they are closer than the station
      const fl = this.floorItemInFront(chef);
      if (fl && (!st || !this.canTake(st))) {
        chef.held = fl.item;
        this.floorItems = this.floorItems.filter((f) => f !== fl);
        this.emit({ type: 'pick', chef: chef.id });
        return;
      }
      if (st && this.take(chef, st)) {
        st.busy = 0.25;
        this.emit({ type: 'pick', chef: chef.id });
      }
      return;
    }
    if (st) {
      // dirty plates stack up in your hands: grab the pile on the counter or the whole return shelf at once
      const h = chef.held;
      if (h.type === 'dirty' && st.fire <= 0) {
        if (st.item?.type === 'dirty') {
          h.count += st.item.count;
          st.item = null;
          st.busy = 0.25;
          this.emit({ type: 'pick', chef: chef.id });
          return;
        }
        if (st.type === 'return' && st.plates > 0) {
          h.count += st.plates;
          st.plates = 0;
          st.busy = 0.25;
          this.emit({ type: 'pick', chef: chef.id });
          return;
        }
      }
      if (this.place(chef, st)) {
        st.busy = 0.25;
        this.emit({ type: 'place', chef: chef.id });
      }
      return;
    }
    // drop on the floor in front
    const fx = chef.x + Math.cos(chef.face) * 0.6;
    const fy = chef.y + Math.sin(chef.face) * 0.6;
    if (!this.solid(Math.round(fx), Math.round(fy))) {
      this.floorItems.push({ item: chef.held, x: fx, y: fy });
      chef.held = null;
      this.emit({ type: 'place', chef: chef.id });
    }
  }

  canTake(st: Station): boolean {
    if (st.fire > 0) return false;
    if (st.item) return true;
    switch (st.type) {
      case 'mixer': {
        const m = st.mixer;
        return !!m && !m.away && (!!m.out || m.contents.length > 0);
      }
      case 'crate':
        return true;
      case 'plates':
        return st.plates > 0;
      case 'return':
        return st.plates > 0;
      case 'sink':
        return st.clean > 0;
      default:
        return false;
    }
  }

  private take(chef: Chef, st: Station): boolean {
    if (!this.canTake(st)) return false;
    if (st.item) {
      chef.held = st.item;
      st.item = null;
      return true;
    }
    switch (st.type) {
      case 'mixer': {
        const m = st.mixer!;
        if (m.out && FOODS[m.out]?.hand) {
          chef.held = this.makeItem('food', m.out);
          m.out = null;
          m.progress = 0;
          return true;
        }
        // lift the whole bowl off the stand, mid-mix or finished
        const b = this.makeItem('bowl');
        b.mix = { contents: [...m.contents], out: m.out, progress: m.progress, time: m.time };
        syncBowl(b);
        chef.held = b;
        m.contents = [];
        m.out = null;
        m.progress = 0;
        m.away = true;
        return true;
      }
        return true;
      case 'crate':
        chef.held = this.makeItem('food', st.food);
        return true;
      case 'plates':
        st.plates--;
        chef.held = this.makeItem('plate');
        return true;
      case 'return': {
        const d = this.makeItem('dirty');
        d.count = st.plates;
        st.plates = 0;
        chef.held = d;
        return true;
      }
      case 'sink':
        st.clean--;
        chef.held = this.makeItem('plate');
        return true;
    }
    return false;
  }

  private place(chef: Chef, st: Station): boolean {
    const h = chef.held!;
    if (st.fire > 0) return false;
    if (st.type === 'serve') return this.serve(chef, st);
    if (h.type === 'bowl') return this.placeBowl(chef, h, st);
    if (st.item?.type === 'bowl' && isContainer(h)) {
      // scoop the finished mix from a bowl on the counter
      const mx = st.item.mix!;
      if (mx.out && this.containerTake(h, mx.out)) {
        mx.out = null;
        mx.progress = 0;
        syncBowl(st.item);
        return true;
      }
      return false;
    }
    if (st.type === 'mixer' && isContainer(h)) {
      const m = st.mixer!;
      if (m.out && this.containerTake(h, m.out)) {
        m.out = null;
        m.progress = 0;
        return true;
      }
      return false;
    }
    if (st.item && isContainer(h)) {
      // container in hand interacting with an item on the station
      const t = st.item;
      if (t.type === 'food' && this.containerTake(h, t.food!)) {
        st.item = null;
        return true;
      }
      if (isContainer(t)) return this.transfer(h, t) || this.transfer(t, h);
      return false;
    }
    if (this.insert(st, h)) {
      chef.held = null;
      return true;
    }
    return false;
  }

  private placeBowl(chef: Chef, b: Item, st: Station): boolean {
    const mx = b.mix!;
    if (st.type === 'mixer') {
      const m = st.mixer!;
      if (!m.away) return false;
      Object.assign(m, { contents: [...mx.contents], out: mx.out, progress: mx.progress, time: mx.time, away: false });
      chef.held = null;
      return true;
    }
    if (st.type === 'bin') {
      if (!mx.out && !mx.contents.length) return false;
      mx.contents = [];
      mx.out = null;
      mx.progress = 0;
      syncBowl(b);
      this.emit({ type: 'trash', station: st.id });
      return false;
    }
    if (st.item) {
      // pour the finished mix into a tin/pot sitting there, or tip a loose ingredient in
      const t = st.item;
      if (isContainer(t) && mx.out && this.containerTake(t, mx.out)) {
        mx.out = null;
        mx.progress = 0;
        syncBowl(b);
        return true;
      }
      if (t.type === 'food' && bowlAdd(b, t.food!)) {
        st.item = null;
        return true;
      }
      return false;
    }
    if (st.type === 'counter') {
      st.item = b;
      chef.held = null;
      return true;
    }
    return false;
  }

  /** Move all contents of `from` into `to` if `to` accepts them. */
  private transfer(from: Item, to: Item): boolean {
    if (from.contents.length === 0 || !isContainer(to)) return false;
    const def = CONTAINERS[to.type as keyof typeof CONTAINERS];
    if (to.contents.length + from.contents.length > def.max) return false;
    if (!from.contents.every((f) => containerAccepts(to.type as never, f))) return false;
    if (to.type === 'plate' && from.contents.some((f) => to.contents.includes(f))) return false;
    to.contents.push(...from.contents);
    this.containerChanged(to, from.type === 'piping' ? 1 : from.count);
    from.contents = [];
    from.cook = 0;
    from.progress = 0;
    if (from.type === 'piping') from.count = 0;
    return true;
  }

  private containerTake(c: Item, food: string): boolean {
    if (!isContainer(c)) return false;
    const def = CONTAINERS[c.type as keyof typeof CONTAINERS];
    if (c.contents.length >= def.max) return false;
    if (!containerAccepts(c.type as never, food)) return false;
    if (c.contents.includes(food) && c.type === 'plate') return false;
    c.contents.push(food);
    this.containerChanged(c);
    return true;
  }

  /** Reset timers and apply instant combine rules after a container's contents changed. */
  private containerChanged(c: Item, charges?: number) {
    c.cook = 0;
    c.progress = 0;
    c.flip = 0;
    c.brewing = false;
    const comb = combineMatch(c.contents);
    if (comb) c.contents = [comb.out];
    if (c.type === 'piping') c.count = charges && charges > 1 ? charges : (CONTAINERS.piping.charges ?? 3);
  }

  /** Put an item into a station without a chef (also used for thrown items). */
  insert(st: Station, it: Item): boolean {
    if (st.fire > 0) return false;
    // food onto a container sitting on the station
    if (st.item?.type === 'bowl' && it.type === 'food') return bowlAdd(st.item, it.food!);
    if (st.item && it.type === 'food' && isContainer(st.item)) {
      return this.containerTake(st.item, it.food!);
    }
    if (PROCESS_TOOLS.includes(st.type)) {
      if (st.item || !(it.type === 'food' || isContainer(it))) return false;
      st.item = it;
      return true;
    }
    if (STATION_DEFS[st.type]) {
      if (st.item || !stationAcceptsItem(st.type, it)) return false;
      st.item = it;
      st.smoulder = 0;
      it.brewing = false;
      return true;
    }
    switch (st.type) {
      case 'counter':
      case 'crate':
        if (st.item) return false;
        st.item = it;
        return true;
      case 'mixer': {
        const m = st.mixer!;
        if (it.type !== 'food' || m.away) return false;
        if (m.out) {
          // chain mixing: a finished product can be mixed further (meringue + almond...)
          if (!mixerAccepts([m.out], it.food!)) return false;
          m.contents = [m.out, it.food!];
          m.out = null;
          m.progress = 0;
          return true;
        }
        if (!mixerAccepts(m.contents, it.food!)) return false;
        m.contents.push(it.food!);
        m.progress = 0;
        return true;
      }
      case 'bin':
        if (it.type === 'food') {
          this.emit({ type: 'trash', station: st.id });
          return true;
        }
        if (isContainer(it) && it.contents.length) {
          it.contents = [];
          it.cook = 0;
          it.progress = 0;
          it.count = 0;
          this.emit({ type: 'trash', station: st.id });
        }
        return false;
      case 'sink':
        if (it.type !== 'dirty') return false;
        st.dirty += it.count;
        return true;
      case 'return':
        if (it.type !== 'dirty') return false;
        st.plates += it.count;
        return true;
      case 'plates':
        if (it.type !== 'plate' || it.contents.length) return false;
        st.plates++;
        return true;
      default:
        return false;
    }
  }

  private serve(chef: Chef, st: Station): boolean {
    const h = chef.held!;
    if (h.type !== 'plate' || h.contents.length === 0) return false;
    const order = this.orders.find((o) => sameSet(o.parts, h.contents));
    if (!order) {
      this.emit({ type: 'reject', station: st.id });
      return false;
    }
    const r = RECIPES[order.recipe];
    const mult = Math.min(1 + this.combo, 4);
    const tip = Math.ceil((order.timeLeft / order.timeTotal) * TUNING.tipMax) * mult;
    this.combo++;
    this.delivered++;
    this.tipsTotal += tip;
    this.score += r.price + tip;
    this.orders = this.orders.filter((o) => o !== order);
    chef.held = null;
    this.pendingReturns.push(TUNING.plateReturnDelay);
    this.emit({ type: 'serve', order: order.uid, recipe: order.recipe, points: r.price, tip, combo: this.combo, station: st.id });
    if (this.orders.length === 0) this.nextOrderIn = Math.min(this.nextOrderIn, 2);
    return true;
  }

  private doThrow(chef: Chef) {
    const h = chef.held;
    if (!h || h.type !== 'food' || !FOODS[h.food!]?.raw) return;
    const fx = Math.cos(chef.face);
    const fy = Math.sin(chef.face);
    this.projectiles.push({
      item: h,
      x: chef.x + fx * 0.45,
      y: chef.y + fy * 0.45,
      vx: fx * TUNING.throwSpeed,
      vy: fy * TUNING.throwSpeed,
      h: 0.9,
      vh: 3,
      owner: chef.id,
      age: 0,
    });
    chef.held = null;
    this.emit({ type: 'throw', chef: chef.id });
  }

  private setFoods(it: Item, foods: string[]) {
    if (it.type === 'food') it.food = foods[0];
    else it.contents = foods;
  }

  private doUse(chef: Chef, st: Station | null, dt: number, tap: boolean) {
    const h = chef.held;
    if (h && h.type === 'extinguisher') {
      chef.spraying = true;
      this.spray(chef, dt);
      return;
    }
    if (!st || st.fire > 0) return;
    const it = st.item;
    // carried tools used on the item in front
    if (h && h.type === 'torch') {
      if (!it) return;
      const rule = processFor('torch', it);
      const done = rule ? undefined : processByOutput('torch', it);
      if (!rule && !done) return;
      chef.working = true;
      it.progress += dt;
      this.emit({ type: 'work', chef: chef.id, tool: 'torch' });
      if (rule && it.progress >= rule.time) {
        this.setFoods(it, [rule.to]);
        this.emit({ type: 'processed', station: st.id });
      } else if (done && it.progress >= done.time + (done.burn ?? 0)) {
        this.setFoods(it, ['charred']);
        it.progress = 0;
        this.emit({ type: 'burnt', station: st.id });
      }
      return;
    }
    if (h && h.type === 'piping' && h.contents.length && h.count > 0) {
      const rule = PIPE.find((p) => p.fill === h.contents[0]);
      if (!rule || !it || !isContainer(it)) return;
      const def = CONTAINERS[it.type as keyof typeof CONTAINERS];
      const ok = rule.onto
        ? it.type === rule.onto && it.contents.length === 0
        : containerAccepts(it.type as never, rule.add) && !it.contents.includes(rule.add) && it.contents.length < def.max;
      if (!ok) return;
      chef.working = true;
      it.progress += dt;
      this.emit({ type: 'work', chef: chef.id, tool: 'piping' });
      if (it.progress >= rule.time) {
        it.contents.push(rule.add);
        this.containerChanged(it);
        h.count--;
        if (h.count <= 0) h.contents = [];
        this.emit({ type: 'piped', station: st.id });
      }
      return;
    }
    if (PROCESS_TOOLS.includes(st.type) && it) {
      const rule = processFor(st.type, it);
      if (!rule) return;
      if (rule.mode === 'mash') {
        chef.working = true;
        if (!tap) return;
        it.progress += 1;
      } else {
        chef.working = true;
        it.progress += dt;
      }
      this.emit({ type: 'work', chef: chef.id, tool: st.type });
      const need = rule.mode === 'mash' ? (rule.hits ?? 6) : rule.time;
      if (it.progress >= need) {
        this.setFoods(it, [rule.to]);
        it.progress = 0;
        this.emit({ type: 'processed', station: st.id });
      }
      return;
    }
    if (st.type === 'fryer' && it && it.flip === 1 && tap) {
      it.flip = 2;
      this.emit({ type: 'flipped', station: st.id });
      return;
    }
    if (st.type === 'coffee' && it && it.type === 'cup' && it.contents.length === 0 && !it.brewing && tap) {
      it.brewing = true;
      it.cook = 0;
      this.emit({ type: 'brew', station: st.id });
      return;
    }
    if (st.type === 'sink' && st.dirty > 0) {
      chef.working = true;
      st.work += dt;
      this.emit({ type: 'work', chef: chef.id, tool: 'sink' });
      if (st.work >= TUNING.washTime) {
        st.work = 0;
        st.dirty--;
        st.clean++;
        this.emit({ type: 'washed', station: st.id });
      }
    }
  }

  private spray(chef: Chef, dt: number) {
    const fx = Math.cos(chef.face);
    const fy = Math.sin(chef.face);
    for (const st of this.stations) {
      if (st.fire <= 0) continue;
      const dx = st.x - chef.x;
      const dy = st.y - chef.y;
      const d = Math.hypot(dx, dy);
      if (d > TUNING.sprayRange) continue;
      const cos = (dx * fx + dy * fy) / (d || 1);
      if (cos < 0.75) continue;
      st.fire -= dt * TUNING.sprayRate;
      st.spreadTimer = 0;
      if (st.fire <= 0) {
        st.fire = 0;
        this.emit({ type: 'fireOut', station: st.id });
      }
    }
  }

  // ---------------------------------------------------------------- world
  private updateProjectiles(dt: number) {
    const keep: Projectile[] = [];
    for (const p of this.projectiles) {
      p.age += dt;
      const ox = p.x;
      const oy = p.y;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vh -= TUNING.gravity * dt;
      p.h += p.vh * dt;
      // catch
      const catcher = this.chefs.find(
        (c) => !c.held && (c.id !== p.owner || p.age > 0.3) && Math.hypot(c.x - p.x, c.y - p.y) < 0.55,
      );
      if (catcher) {
        catcher.held = p.item;
        this.emit({ type: 'catch', chef: catcher.id });
        continue;
      }
      const tx = Math.round(p.x);
      const ty = Math.round(p.y);
      if (this.solid(tx, ty)) {
        const st = this.stationAt(tx, ty);
        if (!(st && this.insert(st, p.item))) {
          this.floorItems.push({ item: p.item, x: ox, y: oy });
        }
        this.emit({ type: 'land', x: tx, y: ty });
        continue;
      }
      if (p.h <= 0.1) {
        this.floorItems.push({ item: p.item, x: p.x, y: p.y });
        this.emit({ type: 'land', x: p.x, y: p.y });
        continue;
      }
      keep.push(p);
    }
    this.projectiles = keep;
  }

  private updateStations(dt: number) {
    for (const st of this.stations) {
      st.busy = Math.max(0, st.busy - dt);
      if (st.type === 'mixer') this.updateMixer(st, dt);
      else if (COOKERS.includes(st.type)) this.updateCooker(st, dt);
      else if (st.type === 'coffee') this.updateCoffee(st, dt);
      else if (st.item && st.fire <= 0) {
        const auto = processFor(st.type, st.item);
        if (auto && auto.mode === 'auto') {
          st.item.progress += dt;
          if (st.item.progress >= auto.time) {
            this.setFoods(st.item, [auto.to]);
            st.item.progress = 0;
          }
        }
      }
      if (st.fire > 0) this.updateFire(st, dt);
    }
  }

  private updateMixer(st: Station, dt: number) {
    const m = st.mixer!;
    if (m.out || m.away || st.fire > 0) return;
    const rule = mixMatch(m.contents);
    if (!rule) return;
    m.time = rule.time;
    m.progress += dt;
    if (m.progress >= rule.time) {
      m.out = rule.out;
      m.contents = [];
      m.progress = 0;
      this.emit({ type: 'mixDone', station: st.id });
    }
  }

  private updateCoffee(st: Station, dt: number) {
    const it = st.item;
    if (!it || !it.brewing) return;
    const rule = PRODUCE.find((p) => p.tool === 'coffee' && p.container === it.type);
    if (!rule) return;
    it.cook += dt;
    if (it.cook >= rule.time) {
      it.contents = [rule.out];
      it.brewing = false;
      it.cook = 0;
      this.emit({ type: 'bakeDone', station: st.id });
    }
  }

  private updateCooker(st: Station, dt: number) {
    const it = st.item;
    if (!it || st.fire > 0) return;
    const foods = it.type === 'food' ? [it.food!] : it.contents;
    if (!foods.length) return;
    const hot = !!STATION_DEFS[st.type]?.hot;
    if (foods.some((f) => FOODS[f]?.burnt)) {
      if (!hot) return;
      const prev = st.smoulder;
      st.smoulder += dt;
      if (prev < TUNING.smoulderToFire && st.smoulder >= TUNING.smoulderToFire) this.ignite(st);
      return;
    }
    const raw = cookFor(st.type, it);
    const done = raw ? undefined : cookByOutput(st.type, it);
    const rule = raw ?? done;
    if (!rule) return;
    const prev = it.cook;
    it.cook += dt;
    if (raw) {
      if (rule.flip) {
        const r = it.cook / rule.time;
        if (it.flip === 0 && r >= 0.4) {
          it.flip = 1;
          this.emit({ type: 'flipReady', station: st.id });
        }
        if (it.flip === 1 && r >= 0.8) {
          this.setFoods(it, ['charred']);
          st.smoulder = 0;
          this.emit({ type: 'burnt', station: st.id });
          return;
        }
      }
      if (it.cook >= rule.time) {
        this.setFoods(it, [rule.to]);
        this.emit({ type: 'bakeDone', station: st.id });
      }
      return;
    }
    if (!rule.burn) return;
    const burnWin = this.burnWindow(st, rule.burn);
    const burnTo = rule.burnTo ?? 'charred';
    const warnAt = rule.time + burnWin * 0.15; // early warning: more time to grab it
    if (burnTo === 'charred' && prev < warnAt && it.cook >= warnAt) this.emit({ type: 'burnWarn', station: st.id });
    if (it.cook >= rule.time + burnWin) {
      this.setFoods(it, [burnTo]);
      it.cook = 0;
      st.smoulder = 0;
      if (burnTo === 'charred') this.emit({ type: 'burnt', station: st.id });
    }
  }

  private burnWindow(st: Station, burn: number): number {
    return st.type === 'oven' ? burn * (this.level.mods?.burnMult ?? 1) : burn;
  }

  private ignite(st: Station) {
    if (st.fire > 0 || st.type === 'serve') return;
    st.fire = 0.05;
    st.spreadTimer = 0;
    const it = st.item;
    if (it) {
      if (it.type === 'food') it.food = 'charred';
      else if (isContainer(it) && it.contents.length) it.contents = it.contents.map(() => 'charred');
    }
    if (st.mixer) {
      st.mixer.contents = [];
      st.mixer.out = null;
      st.mixer.progress = 0;
    }
    this.emit({ type: 'fireStart', station: st.id });
  }

  private updateFire(st: Station, dt: number) {
    st.fire = Math.min(1, st.fire + dt * TUNING.fireGrow);
    if (st.fire < 1) return;
    st.spreadTimer += dt;
    if (st.spreadTimer < TUNING.fireSpreadEvery) return;
    st.spreadTimer = 0;
    const n = [
      this.stationAt(st.x + 1, st.y),
      this.stationAt(st.x - 1, st.y),
      this.stationAt(st.x, st.y + 1),
      this.stationAt(st.x, st.y - 1),
    ].filter((s): s is Station => !!s && s.fire <= 0 && s.type !== 'serve');
    if (n.length) this.ignite(this.rng.pick(n));
  }

  private updateOrders(dt: number) {
    if (this.practice) {
      if (!this.orders.length && !this.delivered) this.spawnOrder(this.practice);
      if (this.delivered && !this.ended) this.ended = true;
      return;
    }
    for (const o of this.orders) o.timeLeft -= dt;
    const expired = this.orders.filter((o) => o.timeLeft <= 0);
    for (const o of expired) {
      const penalty = Math.round(RECIPES[o.recipe].price * 0.25);
      this.score = Math.max(0, this.score - penalty);
      this.combo = 0;
      this.failed++;
      this.emit({ type: 'orderExpire', order: o.uid, penalty });
    }
    if (expired.length) this.orders = this.orders.filter((o) => o.timeLeft > 0);

    const cfg = this.level.orders;
    this.nextOrderIn -= dt;
    if (this.nextOrderIn <= 0 && this.timeLeft > 8) {
      if (this.orders.length < cfg.maxActive) this.spawnOrder();
      const spawnedSoFar = this.delivered + this.failed + this.orders.length;
      this.nextOrderIn = spawnedSoFar < cfg.first ? 3 : this.rng.range(cfg.interval[0], cfg.interval[1]);
      if (this.orders.length === 0) this.nextOrderIn = Math.min(this.nextOrderIn, 2);
    }
  }

  private spawnOrder(forced?: string) {
    const recipe = forced ?? this.rng.pick(this.level.orders.pool);
    const t = RECIPES[recipe].time;
    const parts = this.level.orders.variants && !forced ? this.rng.pick(recipeVariants(recipe)) : defaultParts(recipe);
    const o: Order = { uid: this.uid++, recipe, parts, timeLeft: t, timeTotal: t };
    this.orders.push(o);
    this.emit({ type: 'orderNew', order: o.uid, recipe });
  }

  private updateReturns(dt: number) {
    if (!this.pendingReturns.length) return;
    this.pendingReturns = this.pendingReturns.map((t) => t - dt);
    const ready = this.pendingReturns.filter((t) => t <= 0).length;
    if (!ready) return;
    this.pendingReturns = this.pendingReturns.filter((t) => t > 0);
    const ret = this.stations.find((s) => s.type === 'return');
    const stack = this.stations.find((s) => s.type === 'plates');
    for (let i = 0; i < ready; i++) {
      if (ret) {
        ret.plates++;
        this.emit({ type: 'plateReturn', station: ret.id });
      } else if (stack) stack.plates++;
    }
  }

  // ---------------------------------------------------------------- results
  stars(): number {
    const [a, b, c] = this.level.stars;
    return this.score >= c ? 3 : this.score >= b ? 2 : this.score >= a ? 1 : 0;
  }

  /** Progress 0..1 for the item/station shown as a progress bar, or null. */
  progressOf(st: Station): { value: number; kind: 'work' | 'cook' | 'burn' | 'flip' } | null {
    if (st.type === 'mixer' && st.mixer) {
      const rule = mixMatch(st.mixer.contents);
      if (rule && st.mixer.progress > 0) return { value: st.mixer.progress / rule.time, kind: 'cook' };
      return null;
    }
    if (st.type === 'sink' && st.work > 0) return { value: st.work / TUNING.washTime, kind: 'work' };
    const it = st.item;
    if (!it) return null;
    if (it.progress > 0) {
      const rule = processFor(st.type, it) ?? processFor('torch', it);
      if (rule) return { value: it.progress / (rule.mode === 'mash' ? (rule.hits ?? 6) : rule.time), kind: 'work' };
      const tb = processByOutput('torch', it);
      if (tb) return { value: (it.progress - tb.time) / (tb.burn ?? 1), kind: 'burn' };
      if (isContainer(it)) {
        const pipe = PIPE.find((p) => p.add);
        if (pipe) return { value: it.progress / pipe.time, kind: 'work' };
      }
    }
    if (st.type === 'coffee' && it.brewing) return { value: it.cook / (PRODUCE[0]?.time ?? 3), kind: 'cook' };
    if (COOKERS.includes(st.type)) {
      if (it.flip === 1) return { value: 1, kind: 'flip' };
      const raw = cookFor(st.type, it);
      if (raw) return { value: it.cook / raw.time, kind: 'cook' };
      const done = cookByOutput(st.type, it);
      if (done?.burn) {
        const win = this.burnWindow(st, done.burn);
        if (it.cook > done.time + win * 0.1) return { value: (it.cook - done.time) / win, kind: 'burn' };
      }
    }
    return null;
  }
}

/** Keep a bowl's display contents in step with its mixer state. */
function syncBowl(b: Item): void {
  const m = b.mix!;
  b.contents = m.out ? [m.out] : [...m.contents];
}

/** Tip an ingredient into a carried bowl (same rules as the mixer). */
function bowlAdd(b: Item, food: string): boolean {
  const m = b.mix!;
  if (m.out) {
    if (!mixerAccepts([m.out], food)) return false;
    m.contents = [m.out, food];
    m.out = null;
  } else {
    if (!mixerAccepts(m.contents, food)) return false;
    m.contents.push(food);
  }
  m.progress = 0;
  syncBowl(b);
  return true;
}

export function isContainer(it: Item | null | undefined): it is Item {
  return !!it && isContainerType(it.type);
}

function clamp(v: number, a: number, b: number) {
  return v < a ? a : v > b ? b : v;
}

function lerpAngle(a: number, b: number, t: number) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}
