// Persistent player settings (language, audio, accessibility, controls) with strict sanitizing.
import { ACTIONS, ALL_DEVICES, defaultInputSettings, type Device, type InputSettings } from './input';

export const TEXT_SCALES = [0.85, 1, 1.15, 1.3];

export interface GameSettings {
  lang: 'vi' | 'en';
  music: number;
  sfx: number;
  textScale: number;
  shake: boolean;
  input: InputSettings;
  party: Party;
}

export interface Party {
  players: number;
  /** chefs in the kitchen when playing alone (1 or 2) */
  soloChefs: number;
  devices: Device[];
  /** chosen characters: [P1, P2] or, alone, [main, partner] */
  chars: string[];
}

export const defaultParty = (): Party => ({ players: 1, soloChefs: 2, devices: ['kb0', 'kb1', 'pad0'], chars: ['may', 'khoi'] });

export const defaultSettings = (): GameSettings => ({
  lang: 'vi',
  music: 0.8,
  sfx: 0.9,
  textScale: 1,
  shake: true,
  input: defaultInputSettings(),
  party: defaultParty(),
});

const clamp = (v: unknown, lo: number, hi: number, d: number) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(lo, Math.min(hi, n)) : d;
};

/** Accept anything (old / corrupt / hand-edited JSON) and return valid settings. */
export function sanitizeSettings(raw: unknown): GameSettings {
  const d = defaultSettings();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Record<string, unknown>;
  const out: GameSettings = {
    lang: r.lang === 'en' ? 'en' : 'vi',
    music: clamp(r.music, 0, 1, d.music),
    sfx: clamp(r.sfx, 0, 1, d.sfx),
    textScale: TEXT_SCALES.includes(Number(r.textScale)) ? Number(r.textScale) : 1,
    shake: typeof r.shake === 'boolean' ? r.shake : true,
    input: d.input,
    party: d.party,
  };
  const pt = r.party as Record<string, unknown> | undefined;
  if (pt && typeof pt === 'object') {
    out.party.players = Math.round(clamp(pt.players, 1, 2, 1));
    if (Array.isArray(pt.chars) && pt.chars.every((x) => typeof x === 'string')) out.party.chars = (pt.chars as string[]).slice(0, 2);
    out.party.soloChefs = pt.soloChefs === 1 ? 1 : 2;
    if (Array.isArray(pt.devices) && pt.devices.length === 3 && pt.devices.every((x) => ALL_DEVICES.includes(x as Device)))
      out.party.devices = pt.devices as Device[];
  }
  const inp = r.input as Record<string, unknown> | undefined;
  if (inp && typeof inp === 'object') {
    out.input.deadzone = clamp(inp.deadzone, 0.05, 0.6, d.input.deadzone);
    out.input.rumble = typeof inp.rumble === 'boolean' ? inp.rumble : true;
    const keys = Array.isArray(inp.keys) ? inp.keys : [];
    const pads = Array.isArray(inp.pads) ? inp.pads : [];
    for (let p = 0; p < 2; p++) {
      const kb = keys[p] as Record<string, unknown> | undefined;
      const pb = pads[p] as Record<string, unknown> | undefined;
      for (const a of ACTIONS) {
        const kv = kb?.[a];
        if (Array.isArray(kv) && kv.every((c) => typeof c === 'string' && c.length < 32)) out.input.keys[p][a] = kv.slice(0, 3) as string[];
        const pv = pb?.[a];
        if (Array.isArray(pv) && pv.every((c) => Number.isInteger(c) && c >= 0 && c < 32)) out.input.pads[p][a] = pv.slice(0, 3) as number[];
      }
    }
  }
  return out;
}
