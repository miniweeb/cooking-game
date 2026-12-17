// Keyboard (and later gamepad) input mapped to per-player actions via rebindable bindings.
import type { PlayerInput } from '../game/types';

export type Action = 'up' | 'down' | 'left' | 'right' | 'pick' | 'use' | 'dash' | 'throw' | 'swap' | 'pause';
export const ACTIONS: Action[] = ['up', 'down', 'left', 'right', 'pick', 'use', 'dash', 'throw', 'swap', 'pause'];

export type KeyBindings = Record<Action, string[]>;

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
    swap: [],
    pause: [],
  },
];

export class Input {
  private down = new Set<string>();
  private pressed = new Set<string>();
  bindings: KeyBindings[] = DEFAULT_KEYS.map((b) => structuredClone(b));
  /** Players: in 1P mode the P2 keyboard layout also drives player 1 (arrows + Enter). */
  players = 1;
  lastDevice: 'keyboard' | 'gamepad' = 'keyboard';

  constructor(target: Window = window) {
    target.addEventListener('keydown', (e) => {
      if (isGameKey(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.down.add(e.code);
      this.lastDevice = 'keyboard';
    });
    target.addEventListener('keyup', (e) => this.down.delete(e.code));
    target.addEventListener('blur', () => this.down.clear());
  }

  private bindsFor(player: number): KeyBindings[] {
    // single player may use either keyboard layout
    if (this.players === 1 && player === 0) return this.bindings;
    return [this.bindings[player]];
  }

  isDown(player: number, a: Action): boolean {
    return this.bindsFor(player).some((b) => b[a].some((k) => this.down.has(k)));
  }

  wasPressed(player: number, a: Action): boolean {
    return this.bindsFor(player).some((b) => b[a].some((k) => this.pressed.has(k)));
  }

  /** Any key pressed this frame (for menus): returns the code. */
  anyPressed(): string | null {
    return this.pressed.values().next().value ?? null;
  }

  pressedCode(code: string): boolean {
    return this.pressed.has(code);
  }

  read(player: number): PlayerInput {
    const x = (this.isDown(player, 'right') ? 1 : 0) - (this.isDown(player, 'left') ? 1 : 0);
    const y = (this.isDown(player, 'down') ? 1 : 0) - (this.isDown(player, 'up') ? 1 : 0);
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

  /** Call once per rendered frame after the game consumed presses. */
  endFrame(): void {
    this.pressed.clear();
  }
}

function isGameKey(code: string): boolean {
  return code.startsWith('Arrow') || code === 'Space' || code === 'Tab';
}

/** Human-readable label for a key code (language-neutral glyphs). */
export function keyLabel(code: string): string {
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
  const map: Record<string, string> = {
    Space: '␣ Space',
    ShiftLeft: '⇧ L',
    ShiftRight: '⇧ R',
    ControlLeft: 'Ctrl L',
    ControlRight: 'Ctrl R',
    Enter: '↵ Enter',
    Escape: 'Esc',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Period: '.',
    Comma: ',',
    Tab: 'Tab',
  };
  return map[code] ?? code;
}
