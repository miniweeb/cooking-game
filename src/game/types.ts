// Pure data types for the simulation. No Three.js here.

export type StationType =
  | 'counter'
  | 'crate'
  | 'sifter'
  | 'board'
  | 'roller'
  | 'turntable'
  | 'mixer'
  | 'oven'
  | 'pizzaOven'
  | 'stove'
  | 'fryer'
  | 'fridge'
  | 'freezer'
  | 'coffee'
  | 'sink'
  | 'return'
  | 'serve'
  | 'plates'
  | 'bin';

export type ContainerType = 'plate' | 'tin' | 'tray' | 'pot' | 'peel' | 'dish' | 'cup' | 'piping';
export type ItemType = 'food' | ContainerType | 'dirty' | 'extinguisher' | 'torch' | 'bowl';

export interface Item {
  uid: number;
  type: ItemType;
  /** for type=food */
  food?: string;
  /** for containers (tin, plate) */
  contents: string[];
  /** processing progress in seconds (chop/sift) for food items */
  progress: number;
  /** seconds cooked, for tins in ovens */
  cook: number;
  /** stack size for dirty plates; charges left for piping bags */
  count: number;
  /** fryer flip state: 0 not needed yet, 1 flip needed, 2 flipped */
  flip: number;
  /** coffee machine: brewing started */
  brewing?: boolean;
  /** bowl lifted off a mixer: the mixer's state travels with it (contents mirrors it for display) */
  mix?: MixerState;
}

export interface MixerState {
  contents: string[];
  out: string | null;
  progress: number;
  time: number;
  /** the bowl has been carried off the stand */
  away?: boolean;
}

export interface Station {
  id: number;
  type: StationType;
  x: number;
  y: number;
  item: Item | null;
  /** crate food */
  food?: string;
  mixer?: MixerState;
  /** sink: dirty plates waiting, clean plates ready, wash progress */
  dirty: number;
  clean: number;
  /** plate stack: clean count. return: dirty count */
  plates: number;
  /** 0 = no fire, (0..1] burning intensity */
  fire: number;
  spreadTimer: number;
  /** seconds since a burnt item sat here (oven) */
  smoulder: number;
  /** generic work progress (sink washing) */
  work: number;
  /** seconds since last use (for render feedback) */
  busy: number;
}

export interface Vec2 {
  x: number;
  y: number;
}

export interface Chef {
  id: number;
  /** position in tile units; tile (c,r) center is (c,r) */
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** facing angle (radians) where 0 = +x, PI/2 = +y */
  face: number;
  /** previous-step pose for render interpolation */
  px: number;
  py: number;
  pface: number;
  held: Item | null;
  dashTime: number;
  dashCooldown: number;
  /** true while holding the use button on a valid target */
  working: boolean;
  /** station the chef was tapped onto: keeps working there until they walk off or it's done */
  latch?: number | null;
  spraying: boolean;
  /** visual: walking speed 0..1 */
  moveAmt: number;
  /** character id for rendering ("may", "khoi") */
  character: string;
}

export interface FloorItem {
  item: Item;
  x: number;
  y: number;
}

export interface Projectile {
  item: Item;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** height above floor */
  h: number;
  vh: number;
  owner: number;
  age: number;
}

export interface Order {
  uid: number;
  recipe: string;
  /** concrete parts required (variant chosen) */
  parts: string[];
  timeLeft: number;
  timeTotal: number;
}

export interface PlayerInput {
  moveX: number;
  moveY: number;
  pick: boolean; // pressed this step
  use: boolean; // held
  useTap: boolean; // pressed this step (for mash tools)
  dash: boolean; // pressed this step
  throw: boolean; // pressed this step
  swap: boolean; // pressed this step
}

export const emptyInput = (): PlayerInput => ({
  moveX: 0,
  moveY: 0,
  pick: false,
  use: false,
  useTap: false,
  dash: false,
  throw: false,
  swap: false,
});

export type GameEvent =
  | { type: 'pick'; chef: number }
  | { type: 'place'; chef: number }
  | { type: 'work'; chef: number; tool: StationType | 'torch' | 'piping' }
  | { type: 'processed'; station: number }
  | { type: 'flipReady'; station: number }
  | { type: 'flipped'; station: number }
  | { type: 'brew'; station: number }
  | { type: 'piped'; station: number }
  | { type: 'filled'; chef: number }
  | { type: 'mixDone'; station: number }
  | { type: 'bakeDone'; station: number }
  | { type: 'burnWarn'; station: number }
  | { type: 'burnt'; station: number }
  | { type: 'fireStart'; station: number }
  | { type: 'fireOut'; station: number }
  | { type: 'dash'; chef: number }
  | { type: 'throw'; chef: number }
  | { type: 'catch'; chef: number }
  | { type: 'land'; x: number; y: number }
  | { type: 'serve'; order: number; recipe: string; points: number; tip: number; combo: number; station: number }
  | { type: 'reject'; station: number }
  | { type: 'orderNew'; order: number; recipe: string }
  | { type: 'orderExpire'; order: number; penalty: number }
  | { type: 'plateReturn'; station: number }
  | { type: 'washed'; station: number }
  | { type: 'trash'; station: number }
  | { type: 'swap'; player: number; chef: number }
  | { type: 'timeWarn' }
  | { type: 'end' };

export interface LevelData {
  id: string;
  world: number;
  index: number;
  duration: number;
  layout: string[];
  items: { x: number; y: number; type: ItemType; food?: string; contents?: string[] }[];
  /** food for generic 'C' crates (and overrides) */
  crates?: { x: number; y: number; food: string }[];
  plates: number;
  orders: { pool: string[]; first: number; interval: [number, number]; maxActive: number; variants?: boolean };
  stars: [number, number, number];
  /** level modifiers (world mechanics) */
  mods?: {
    /** multiplier on the burn window of ovens (< 1 = the old oven scorches faster) */
    burnMult?: number;
  };
  /** recipes introduced in this level (offered as an untimed practice run) */
  newRecipes?: string[];
}
