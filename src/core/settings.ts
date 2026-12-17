// Persistent player settings (language, audio, accessibility, controls) with strict sanitizing.
import { ACTIONS, defaultInputSettings, type InputSettings } from './input';

export const TEXT_SCALES = [0.85, 1, 1.15, 1.3];

export interface GameSettings {
  lang: 'vi' | 'en';
  music: number;
  sfx: number;
  textScale: number;
  shake: boolean;
  input: InputSettings;
}

export const defaultSettings = (): GameSettings => ({
  lang: 'vi',
  music: 0.8,
  sfx: 0.9,
  textScale: 1,
  shake: true,
  input: defaultInputSettings(),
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
  };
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
