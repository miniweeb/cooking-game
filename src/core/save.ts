// Save system: 3 slots in localStorage, versioned with migrations, export/import,
// and corruption handling that never crashes the game.

export const SAVE_VERSION = 5;
export const SLOT_COUNT = 3;
const SAVE_CODE = 'MAYSAVE.';
const KEY = 'cloud9.save';
const SETTINGS_KEY = 'cloud9.settings';
const FILE_MAGIC = 'cloud9-bakery-save';

export interface LevelRecord {
  stars: number;
  best: number;
  plays: number;
}

export interface CustomRecipe {
  id: string;
  name: string;
  parts: string[];
}

export interface SlotData {
  v: number;
  created: number;
  updated: number;
  levels: Record<string, LevelRecord>;
  memories: string[];
  scenesSeen: string[];
  briefsSeen: string[];
  customRecipes: CustomRecipe[];
  playTime: number;
  /** v3: player name, coins, skins, lifetime stats, achievements */
  name: string;
  coins: number;
  ownedSkins: string[];
  equipped: Record<string, string>;
  stats: Record<string, number>;
  achievements: string[];
  /** v4: home garden plots (null = empty) */
  garden: Garden;
  /** market quiz: food -> day it was last answered */
  quiz: Record<string, string>;
  /** story helpers: Tèo's paid garden time, Vy's loan state */
  helpers: { teoUntil: number; teoNext?: number; vyLoan: '' | 'lent' | 'refused' | 'repaid' };
}

export interface GardenPlot {
  plant: string;
  /** when it was planted (ms since epoch) */
  at: number;
  /** watered once already */
  w?: boolean;
}
export interface Garden {
  size: number;
  plots: (GardenPlot | null)[];
}
const GARDEN_START = 3;
const GARDEN_MAX = 6;

export interface SaveRoot {
  v: number;
  active: number;
  slots: (SlotData | null)[];
}

export interface StorageLike {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

export function emptySlot(now = Date.now()): SlotData {
  return {
    v: SAVE_VERSION,
    created: now,
    updated: now,
    levels: {},
    memories: [],
    scenesSeen: [],
    briefsSeen: [],
    customRecipes: [],
    playTime: 0,
    name: '',
    coins: 0,
    ownedSkins: [],
    equipped: {},
    stats: {},
    achievements: [],
    garden: { size: GARDEN_START, plots: Array(GARDEN_START).fill(null) },
    quiz: {},
    helpers: { teoUntil: 0, vyLoan: '' },
  };
}

// ------------------------------------------------------------------ migration
type AnyObj = Record<string, unknown>;

/**
 * v1 (prototype) stored `stars: {levelId: n}` and `best: {levelId: score}`.
 * v2 merges them into `levels` and adds memories / scenes / custom recipes.
 */
const MIGRATIONS: Record<number, (s: AnyObj) => AnyObj> = {
  1: (s) => {
    const stars = (s.stars ?? {}) as Record<string, number>;
    const best = (s.best ?? {}) as Record<string, number>;
    const levels: Record<string, LevelRecord> = {};
    for (const id of new Set([...Object.keys(stars), ...Object.keys(best)]))
      levels[id] = { stars: Number(stars[id]) || 0, best: Number(best[id]) || 0, plays: 1 };
    const out: AnyObj = { ...s, v: 2, levels };
    delete out.stars;
    delete out.best;
    return out;
  },
  // v2 -> v3: new fields get defaults in sanitizeSlot
  2: (s) => ({ ...s, v: 3 }),
  // v3 -> v4: garden gets defaults in sanitizeSlot
  3: (s) => ({ ...s, v: 4 }),
  // v4 -> v5: months have 4 levels; old boss 1-5 became the event level 1-4
  4: (s) => {
    const levels = { ...((s.levels ?? {}) as Record<string, LevelRecord>) };
    if (levels['1-5']) levels['1-4'] = levels['1-5'];
    delete levels['1-5'];
    return { ...s, v: 5, levels };
  },
};

export function migrateSlot(raw: unknown): SlotData | null {
  if (!raw || typeof raw !== 'object') return null;
  let s = raw as AnyObj;
  let v = typeof s.v === 'number' ? s.v : 1;
  if (v > SAVE_VERSION) return null; // from a newer game: refuse rather than corrupt
  while (v < SAVE_VERSION) {
    const m = MIGRATIONS[v];
    if (!m) return null;
    s = m(s);
    v = s.v as number;
  }
  return sanitizeSlot(s);
}

const strList = (x: unknown): string[] => (Array.isArray(x) ? x.filter((i): i is string => typeof i === 'string') : []);
const num = (x: unknown, d = 0) => (typeof x === 'number' && Number.isFinite(x) ? x : d);

/** Coerce a parsed object into a valid SlotData, dropping anything malformed. */
export function sanitizeSlot(s: AnyObj): SlotData {
  const base = emptySlot(num(s.created, Date.now()));
  const levels: Record<string, LevelRecord> = {};
  if (s.levels && typeof s.levels === 'object') {
    for (const [id, r] of Object.entries(s.levels as AnyObj)) {
      if (!r || typeof r !== 'object' || !/^\d+-\d+$/.test(id)) continue;
      const rr = r as AnyObj;
      levels[id] = {
        stars: Math.max(0, Math.min(3, Math.floor(num(rr.stars)))),
        best: Math.max(0, num(rr.best)),
        plays: Math.max(0, Math.floor(num(rr.plays))),
      };
    }
  }
  const customRecipes: CustomRecipe[] = Array.isArray(s.customRecipes)
    ? (s.customRecipes as AnyObj[])
        .filter((r) => r && typeof r.id === 'string' && typeof r.name === 'string' && Array.isArray(r.parts))
        .map((r) => ({ id: String(r.id), name: String(r.name).slice(0, 40), parts: strList(r.parts).slice(0, 4) }))
    : [];
  return {
    ...base,
    updated: num(s.updated, base.created),
    levels,
    memories: [...new Set(strList(s.memories))],
    scenesSeen: [...new Set(strList(s.scenesSeen))],
    briefsSeen: [...new Set(strList(s.briefsSeen))],
    customRecipes,
    playTime: Math.max(0, num(s.playTime)),
    name: cleanName(s.name),
    coins: Math.max(0, Math.floor(num(s.coins))),
    ownedSkins: [...new Set(strList(s.ownedSkins))].slice(0, 200),
    equipped: strRecord(s.equipped),
    stats: numRecord(s.stats),
    achievements: [...new Set(strList(s.achievements))].slice(0, 200),
    garden: cleanGarden(s.garden),
    quiz: strRecord(s.quiz),
    helpers: {
      teoUntil: num((s.helpers as AnyObj | undefined)?.teoUntil, 0),
      teoNext: num((s.helpers as AnyObj | undefined)?.teoNext, 0),
      vyLoan: (['lent', 'refused', 'repaid'] as const).find((x) => x === (s.helpers as AnyObj | undefined)?.vyLoan) ?? '',
    },
  };
}

function cleanGarden(x: unknown): Garden {
  const g = (x && typeof x === 'object' ? x : {}) as AnyObj;
  const size = Math.max(GARDEN_START, Math.min(GARDEN_MAX, Math.floor(num(g.size, GARDEN_START))));
  const raw = Array.isArray(g.plots) ? g.plots : [];
  const plots: (GardenPlot | null)[] = [];
  for (let i = 0; i < size; i++) {
    const p = raw[i] as AnyObj | null | undefined;
    plots.push(p && typeof p === 'object' && typeof p.plant === 'string' && /^[a-z_]{1,24}$/.test(p.plant) ? { plant: p.plant, at: num(p.at, 0), ...(p.w === true ? { w: true } : {}) } : null);
  }
  return { size, plots };
}

/** Player names: trimmed, no control characters, at most 16 characters. */
export function cleanName(x: unknown): string {
  if (typeof x !== 'string') return '';
  const kept = [...x].filter((ch) => ch.charCodeAt(0) >= 32 && ch.charCodeAt(0) !== 127 && !'<>&"'.includes(ch));
  return [...kept.join('').trim()].slice(0, 16).join('');
}

function strRecord(x: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  if (x && typeof x === 'object') for (const [k, v] of Object.entries(x as AnyObj)) if (typeof v === 'string' && k.length < 20) out[k] = v;
  return out;
}

function numRecord(x: unknown): Record<string, number> {
  const out: Record<string, number> = {};
  if (x && typeof x === 'object') for (const [k, v] of Object.entries(x as AnyObj)) if (k.length < 30) out[k] = Math.max(0, Math.floor(num(v)));
  return out;
}

function hash(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

// ------------------------------------------------------------------ store
export class SaveStore {
  root: SaveRoot = { v: SAVE_VERSION, active: 0, slots: [null, null, null] };
  /** set when a corrupted save was found and backed up */
  recovered = false;

  constructor(private storage: StorageLike | null = safeLocalStorage()) {
    this.load();
  }

  load(): void {
    this.root = { v: SAVE_VERSION, active: 0, slots: Array(SLOT_COUNT).fill(null) };
    const raw = this.read(KEY);
    if (raw === null) return;
    try {
      const parsed = JSON.parse(raw) as AnyObj;
      const slots = Array.isArray(parsed.slots) ? parsed.slots : [];
      for (let i = 0; i < SLOT_COUNT; i++) this.root.slots[i] = slots[i] ? migrateSlot(slots[i]) : null;
      this.root.active = Math.max(0, Math.min(SLOT_COUNT - 1, Math.floor(num(parsed.active))));
      if (slots.some((s: unknown, i: number) => s && !this.root.slots[i])) this.backupCorrupt(raw);
    } catch {
      this.backupCorrupt(raw);
    }
  }

  private backupCorrupt(raw: string) {
    this.recovered = true;
    this.write(`${KEY}.corrupt`, raw);
  }

  private read(k: string): string | null {
    try {
      return this.storage?.getItem(k) ?? null;
    } catch {
      return null;
    }
  }

  private write(k: string, v: string): boolean {
    try {
      this.storage?.setItem(k, v);
      return true;
    } catch {
      return false; // quota or private mode: keep playing in memory
    }
  }

  persist(): boolean {
    return this.write(KEY, JSON.stringify(this.root));
  }

  get active(): number {
    return this.root.active;
  }

  slot(i = this.root.active): SlotData | null {
    return this.root.slots[i] ?? null;
  }

  /** Active slot, created on demand. */
  current(): SlotData {
    let s = this.slot();
    if (!s) {
      s = emptySlot();
      this.root.slots[this.root.active] = s;
      this.persist();
    }
    return s;
  }

  select(i: number): void {
    this.root.active = Math.max(0, Math.min(SLOT_COUNT - 1, i));
    this.persist();
  }

  newSlot(i: number): SlotData {
    const s = emptySlot();
    this.root.slots[i] = s;
    this.root.active = i;
    this.persist();
    return s;
  }

  deleteSlot(i: number): void {
    this.root.slots[i] = null;
    this.persist();
  }

  /** Record a finished level; returns true if it was a new best. */
  recordLevel(id: string, score: number, stars: number, seconds = 0): boolean {
    const s = this.current();
    const r = s.levels[id] ?? { stars: 0, best: 0, plays: 0 };
    const isBest = score > r.best;
    s.levels[id] = { stars: Math.max(r.stars, stars), best: Math.max(r.best, score), plays: r.plays + 1 };
    s.playTime += seconds;
    s.updated = Date.now();
    this.persist();
    return isBest;
  }

  mark(list: 'memories' | 'scenesSeen' | 'briefsSeen', id: string): void {
    const s = this.current();
    if (!s[list].includes(id)) {
      s[list].push(id);
      s.updated = Date.now();
      this.persist();
    }
  }

  totalStars(i = this.root.active): number {
    const s = this.slot(i);
    return s ? Object.values(s.levels).reduce((a, r) => a + r.stars, 0) : 0;
  }

  // ---------------------------------------------------------------- files
  exportSlot(i = this.root.active): string {
    const data = this.slot(i) ?? emptySlot();
    const payload = JSON.stringify(data);
    return JSON.stringify({ magic: FILE_MAGIC, v: SAVE_VERSION, check: hash(payload), data: payload });
  }

  /** The export as one line of text, safe to paste into a chat app (move a save to another device). */
  exportCode(i = this.root.active): string {
    const bytes = new TextEncoder().encode(this.exportSlot(i));
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return SAVE_CODE + btoa(bin);
  }

  /** Import into slot `i`. Returns an error key on failure (never throws). */
  importSlot(i: number, text: string): { ok: true } | { ok: false; error: 'parse' | 'magic' | 'check' | 'version' } {
    let file: AnyObj;
    try {
      const t = text.trim();
      if (t.startsWith(SAVE_CODE)) {
        const bin = atob(t.slice(SAVE_CODE.length).replace(/\s+/g, ''));
        text = new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
      }
      file = JSON.parse(text) as AnyObj;
    } catch {
      return { ok: false, error: 'parse' };
    }
    if (file.magic !== FILE_MAGIC || typeof file.data !== 'string') return { ok: false, error: 'magic' };
    if (hash(file.data) !== file.check) return { ok: false, error: 'check' };
    let data: unknown;
    try {
      data = JSON.parse(file.data);
    } catch {
      return { ok: false, error: 'parse' };
    }
    const slot = migrateSlot(data);
    if (!slot) return { ok: false, error: 'version' };
    this.root.slots[i] = slot;
    this.root.active = i;
    this.persist();
    return { ok: true };
  }

  // ---------------------------------------------------------------- settings
  loadSettings<T extends object>(defaults: T): T {
    const raw = this.read(SETTINGS_KEY);
    if (!raw) return structuredClone(defaults);
    try {
      const parsed = JSON.parse(raw) as AnyObj;
      const out = structuredClone(defaults) as AnyObj;
      for (const k of Object.keys(out)) if (k in parsed && typeof parsed[k] === typeof out[k]) out[k] = parsed[k];
      return out as T;
    } catch {
      return structuredClone(defaults);
    }
  }

  /** Raw parsed settings (or null); callers sanitize. */
  loadSettingsRaw(): unknown {
    const raw = this.read(SETTINGS_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  saveSettings(s: object): void {
    this.write(SETTINGS_KEY, JSON.stringify(s));
  }
}

function safeLocalStorage(): StorageLike | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const k = '__cloud9_probe';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return localStorage;
  } catch {
    return null;
  }
}

export class MemoryStorage implements StorageLike {
  data = new Map<string, string>();
  getItem(k: string) {
    return this.data.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.data.set(k, v);
  }
  removeItem(k: string) {
    this.data.delete(k);
  }
}
