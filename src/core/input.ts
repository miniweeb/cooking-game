// Keyboard + gamepad input mapped to per-player actions via rebindable bindings.
import type { PlayerInput } from '../game/types';

export type Action = 'up' | 'down' | 'left' | 'right' | 'pick' | 'use' | 'dash' | 'throw' | 'swap' | 'pause';
export const ACTIONS: Action[] = ['up', 'down', 'left', 'right', 'pick', 'use', 'dash', 'throw', 'swap', 'pause'];
/** Actions a player can rebind (movement on gamepads is always stick + d-pad). */
export const BUTTON_ACTIONS: Action[] = ['pick', 'use', 'dash', 'throw', 'swap', 'pause'];

export type KeyBindings = Record<Action, string[]>;
export type PadBindings = Record<Action, number[]>;

export const DEFAULT_KEYS: KeyBindings[] = [
  {
    up: ['KeyW'],
    down: ['KeyS'],
    left: ['KeyA'],
    right: ['KeyD'],
    pick: ['Space'],
    use: ['KeyE'],
    dash: ['ShiftLeft'],
    throw: ['KeyR'],
    swap: ['KeyQ'],
    pause: ['Escape', 'KeyP'],
  },
  {
    up: ['ArrowUp'],
    down: ['ArrowDown'],
    left: ['ArrowLeft'],
    right: ['ArrowRight'],
    pick: ['Enter', 'Numpad0'],
    use: ['ShiftRight', 'Numpad1'],
    dash: ['ControlRight', 'Numpad2'],
    throw: ['Period', 'Numpad3'],
    swap: ['Slash'],
    pause: [],
  },
];

/** Standard-mapping button indices. */
export const DEFAULT_PAD: PadBindings = {
  up: [12],
  down: [13],
  left: [14],
  right: [15],
  pick: [0],
  use: [2],
  dash: [1],
  throw: [5],
  swap: [3],
  pause: [9],
};

export interface InputSettings {
  keys: KeyBindings[];
  pads: PadBindings[];
  deadzone: number;
  rumble: boolean;
}

export const defaultInputSettings = (): InputSettings => ({
  keys: DEFAULT_KEYS.map((b) => structuredClone(b)),
  pads: [structuredClone(DEFAULT_PAD), structuredClone(DEFAULT_PAD)],
  deadzone: 0.25,
  rumble: true,
});

export type PadStyle = 'xbox' | 'playstation' | 'generic';

export function padStyle(id: string): PadStyle {
  const s = id.toLowerCase();
  if (/playstation|dualshock|dualsense|054c|sony/.test(s)) return 'playstation';
  if (/xbox|xinput|045e|microsoft/.test(s)) return 'xbox';
  return 'generic';
}

const PAD_LABELS: Record<PadStyle, string[]> = {
  xbox: ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'View', 'Menu', 'LS', 'RS', '↑', '↓', '←', '→', 'Xbox'],
  playstation: ['✕', '○', '□', '△', 'L1', 'R1', 'L2', 'R2', 'Share', 'Options', 'L3', 'R3', '↑', '↓', '←', '→', 'PS'],
  generic: ['1', '2', '3', '4', 'L1', 'R1', 'L2', 'R2', 'Select', 'Start', 'L3', 'R3', '↑', '↓', '←', '→', 'Home'],
};

export function padLabel(style: PadStyle, button: number): string {
  return PAD_LABELS[style][button] ?? `B${button}`;
}

export type Device = 'kb0' | 'kb1' | 'pad0' | 'pad1';
export const ALL_DEVICES: Device[] = ['kb0', 'kb1', 'pad0', 'pad1'];

export type MenuDir = 'up' | 'down' | 'left' | 'right' | 'confirm' | 'back' | 'tabL' | 'tabR';

interface PadState {
  buttons: boolean[];
  prev: boolean[];
  axes: number[];
  id: string;
  index: number;
}

export class Input {
  private down = new Set<string>();
  private pressed = new Set<string>();
  /** release times, so letting go of a diagonal (two keys) a few ms apart keeps the diagonal */
  private released = new Map<string, number>();
  settings: InputSettings = defaultInputSettings();
  /** Devices driving each player. Empty list for player 0 = every device (solo play). */
  seats: Device[][] = [];
  lastDevice: 'keyboard' | 'gamepad' = 'keyboard';
  lastPadStyle: PadStyle = 'xbox';
  private pads: PadState[] = [];
  private menuRepeat = new Map<MenuDir, number>();
  private menuDirs = new Set<MenuDir>();
  /** listener for raw key capture (rebinding) */
  capture: ((code: string) => void) | null = null;
  padCapture: ((button: number) => void) | null = null;
  onPadChange: ((connected: boolean, id: string) => void) | null = null;

  constructor(target: Window = window) {
    target.addEventListener('keydown', (e) => {
      // typing in a text field (player name) never drives the game or menus
      if ((e.target as HTMLElement | null)?.tagName === 'INPUT') return;
      if (this.capture) {
        e.preventDefault();
        const f = this.capture;
        this.capture = null;
        f(e.code);
        return;
      }
      if (isGameKey(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
      this.lastDevice = 'keyboard';
    });
    target.addEventListener('keyup', (e) => {
      this.down.delete(e.code);
      this.released.set(e.code, performance.now());
    });
    target.addEventListener('blur', () => this.down.clear());
    target.addEventListener('gamepadconnected', (e) => {
      this.assignPads();
      this.onPadChange?.(true, (e as GamepadEvent).gamepad.id);
    });
    target.addEventListener('gamepaddisconnected', (e) => {
      this.assignPads();
      this.onPadChange?.(false, (e as GamepadEvent).gamepad.id);
    });
  }

  private rawPads(): Gamepad[] {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return [];
    return [...navigator.getGamepads()].filter((p): p is Gamepad => !!p && p.connected);
  }

  /** Pads keep their connection order: slot 0 = first controller, slot 1 = second. */
  assignPads(): void {}

  /** Solo: every keyboard layout and controller drives player 0. */
  setSolo(): void {
    this.seats = [];
  }

  get players(): number {
    return Math.max(1, this.seats.length);
  }

  private devices(player: number): Device[] {
    if (!this.seats.length) return player === 0 ? ALL_DEVICES : [];
    return this.seats[player] ?? [];
  }

  /** Poll gamepads; call once at the start of every frame. */
  poll(dt: number): void {
    const pads = this.rawPads();
    this.pads = pads.map((p) => {
      const old = this.pads.find((o) => o.index === p.index);
      const buttons = p.buttons.map((b) => b.pressed || b.value > 0.5);
      if (buttons.some(Boolean) || p.axes.some((a) => Math.abs(a) > 0.5)) {
        this.lastDevice = 'gamepad';
        this.lastPadStyle = padStyle(p.id);
      }
      return { buttons, prev: old?.buttons ?? buttons.map(() => false), axes: [...p.axes], id: p.id, index: p.index };
    });
    if (this.padCapture) {
      for (const p of this.pads)
        p.buttons.forEach((b, i) => {
          if (b && !p.prev[i] && this.padCapture) {
            const f = this.padCapture;
            this.padCapture = null;
            f(i);
          }
        });
    }
    this.updateMenu(dt);
  }

  /** [pad state, binding slot] for each controller this player uses. */
  private padsFor(player: number): [PadState, number][] {
    const out: [PadState, number][] = [];
    for (const d of this.devices(player))
      if (d.startsWith('pad')) {
        const slot = Number(d.slice(3));
        const p = this.pads[slot];
        if (p) out.push([p, slot]);
      }
    return out;
  }

  private keyBinds(player: number): KeyBindings[] {
    return this.devices(player)
      .filter((d) => d.startsWith('kb'))
      .map((d) => this.settings.keys[Number(d.slice(2))])
      .filter(Boolean);
  }

  private padBind(slot: number): PadBindings {
    return this.settings.pads[slot] ?? DEFAULT_PAD;
  }

  isDown(player: number, a: Action): boolean {
    if (this.keyBinds(player).some((b) => b[a].some((k) => this.down.has(k)))) return true;
    return this.padsFor(player).some(([p, slot]) => this.padBind(slot)[a].some((i) => p.buttons[i]));
  }

  wasPressed(player: number, a: Action): boolean {
    if (this.keyBinds(player).some((b) => b[a].some((k) => this.pressed.has(k)))) return true;
    return this.padsFor(player).some(([p, slot]) => this.padBind(slot)[a].some((i) => p.buttons[i] && !p.prev[i]));
  }

  /**
   * Lobby "press to claim": true if this device just pressed one of its non-menu action buttons
   * (use / dash / throw on keyboards, X / Y on controllers), so menu navigation never claims a device.
   */
  deviceActive(d: Device): boolean {
    if (d.startsWith('kb')) {
      const b = this.settings.keys[Number(d.slice(2))];
      return !!b && (['use', 'dash', 'throw'] as Action[]).some((a) => b[a].some((k) => this.pressed.has(k)));
    }
    const p = this.pads[Number(d.slice(3))];
    return !!p && [2, 3].some((i) => p.buttons[i] && !p.prev[i]);
  }

  pressedCode(code: string): boolean {
    return this.pressed.has(code);
  }

  /** Movement key held, or released within the diagonal grace window while another move key is still held. */
  private moveDown(player: number, a: Action): boolean {
    if (this.isDown(player, a)) return true;
    const now = performance.now();
    return this.keyBinds(player).some((b) => b[a].some((k) => now - (this.released.get(k) ?? -1e9) < 70));
  }

  read(player: number): PlayerInput {
    const held = (pos: Action, neg: Action) => (this.isDown(player, pos) ? 1 : 0) - (this.isDown(player, neg) ? 1 : 0);
    const recent = (pos: Action, neg: Action) => (this.moveDown(player, pos) ? 1 : 0) - (this.moveDown(player, neg) ? 1 : 0);
    let x = held('right', 'left');
    let y = held('down', 'up');
    // diagonal grace: one axis just released while the other is still active (or released at the same moment)
    const rx = recent('right', 'left');
    const ry = recent('down', 'up');
    if (!x && rx && (y || ry)) x = rx;
    if (!y && ry && (x || rx)) y = ry;
    const dz = this.settings.deadzone;
    for (const [p] of this.padsFor(player)) {
      const ax = p.axes[0] ?? 0;
      const ay = p.axes[1] ?? 0;
      const m = Math.hypot(ax, ay);
      if (m > dz) {
        const k = Math.min(1, (m - dz) / (1 - dz)) / m;
        x = ax * k;
        y = ay * k;
      }
    }
    return {
      moveX: x,
      moveY: y,
      pick: this.wasPressed(player, 'pick'),
      use: this.isDown(player, 'use'),
      useTap: this.wasPressed(player, 'use'),
      dash: this.wasPressed(player, 'dash'),
      throw: this.wasPressed(player, 'throw'),
      swap: this.wasPressed(player, 'swap'),
    };
  }

  // ------------------------------------------------------------ menus
  private updateMenu(dt: number) {
    this.menuDirs.clear();
    const held = new Set<MenuDir>();
    const k = (codes: string[]) => codes.some((c) => this.down.has(c) || this.pressed.has(c));
    if (k(['ArrowUp', 'KeyW'])) held.add('up');
    if (k(['ArrowDown', 'KeyS'])) held.add('down');
    if (k(['ArrowLeft', 'KeyA'])) held.add('left');
    if (k(['ArrowRight', 'KeyD'])) held.add('right');
    for (const p of this.pads) {
      const ax = p.axes[0] ?? 0;
      const ay = p.axes[1] ?? 0;
      if (p.buttons[12] || ay < -0.6) held.add('up');
      if (p.buttons[13] || ay > 0.6) held.add('down');
      if (p.buttons[14] || ax < -0.6) held.add('left');
      if (p.buttons[15] || ax > 0.6) held.add('right');
      if (p.buttons[0] && !p.prev[0]) this.menuDirs.add('confirm');
      if (p.buttons[1] && !p.prev[1]) this.menuDirs.add('back');
      if (p.buttons[4] && !p.prev[4]) this.menuDirs.add('tabL');
      if (p.buttons[5] && !p.prev[5]) this.menuDirs.add('tabR');
    }
    if (['Enter', 'Space', 'NumpadEnter'].some((c) => this.pressed.has(c))) this.menuDirs.add('confirm');
    if (['Escape', 'Backspace'].some((c) => this.pressed.has(c))) this.menuDirs.add('back');
    if (this.pressed.has('KeyQ') || this.pressed.has('PageUp')) this.menuDirs.add('tabL');
    if (this.pressed.has('KeyE') || this.pressed.has('PageDown')) this.menuDirs.add('tabR');
    for (const d of ['up', 'down', 'left', 'right'] as MenuDir[]) {
      if (!held.has(d)) {
        this.menuRepeat.delete(d);
        continue;
      }
      const t = this.menuRepeat.get(d);
      const fresh = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyS', 'KeyA', 'KeyD'].some(
        (c) => this.pressed.has(c) && DIR_OF[c] === d,
      );
      if (t === undefined || fresh) {
        this.menuDirs.add(d);
        this.menuRepeat.set(d, 0.38);
      } else if (t - dt <= 0) {
        this.menuDirs.add(d);
        this.menuRepeat.set(d, 0.09);
      } else this.menuRepeat.set(d, t - dt);
    }
  }

  menu(d: MenuDir): boolean {
    return this.menuDirs.has(d);
  }

  /** Any pause button from any device. */
  anyPause(): boolean {
    if (this.settings.keys.some((b) => b.pause.some((k) => this.pressed.has(k)))) return true;
    return this.pads.some((p) => (p.buttons[9] && !p.prev[9]) || (p.buttons[8] && !p.prev[8]));
  }

  connectedPads(): { index: number; id: string; style: PadStyle }[] {
    return this.pads.map((p) => ({ index: p.index, id: p.id, style: padStyle(p.id) }));
  }

  rumble(player: number, strength = 0.5, ms = 120): void {
    if (!this.settings.rumble) return;
    for (const [p] of this.padsFor(player)) {
      const gp = navigator.getGamepads?.()[p.index];
      const act = gp?.vibrationActuator as unknown as { playEffect?: (t: string, o: object) => Promise<unknown> } | undefined;
      act?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength * 0.6 }).catch(() => {});
    }
  }

  /** Call once per rendered frame after the game consumed presses. */
  endFrame(): void {
    this.pressed.clear();
  }
}

const DIR_OF: Record<string, MenuDir> = {
  ArrowUp: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
};

function isGameKey(code: string): boolean {
  return code.startsWith('Arrow') || code === 'Space' || code === 'Tab' || code === 'Backspace' || code === 'Slash';
}

/** Human-readable label for a key code (language-neutral glyphs). */
export function keyLabel(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
  const map: Record<string, string> = {
    Space: 'Space',
    ShiftLeft: 'L-Shift',
    ShiftRight: 'R-Shift',
    ControlLeft: 'L-Ctrl',
    ControlRight: 'R-Ctrl',
    AltLeft: 'L-Alt',
    AltRight: 'R-Alt',
    Enter: 'Enter',
    Escape: 'Esc',
    Backspace: '⌫',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Period: '.',
    Comma: ',',
    Slash: '/',
    Semicolon: ';',
    Quote: "'",
    Tab: 'Tab',
  };
  return map[code] ?? code;
}

/** Find duplicate bindings: returns list of [player, action, otherPlayer, otherAction, code]. */
export function findConflicts(keys: KeyBindings[], players: number): { p: number; a: Action; p2: number; a2: Action; code: string }[] {
  const out: { p: number; a: Action; p2: number; a2: Action; code: string }[] = [];
  const seen = new Map<string, { p: number; a: Action }>();
  for (let p = 0; p < Math.max(players, 1) && p < keys.length; p++) {
    for (const a of ACTIONS) {
      for (const code of keys[p][a]) {
        const prev = seen.get(code);
        if (prev && !(prev.p === p && prev.a === a)) out.push({ p: prev.p, a: prev.a, p2: p, a2: a, code });
        else seen.set(code, { p, a });
      }
    }
  }
  return out;
}
