// Runtime-switchable localisation. All player-facing text lives in src/data/i18n/*.json.
import en from '../data/i18n/en.json';
import vi from '../data/i18n/vi.json';

export type Lang = 'vi' | 'en';
export const DICTS: Record<Lang, Record<string, string>> = { en, vi };

let lang: Lang = 'vi';
const listeners = new Set<() => void>();

export function getLang(): Lang {
  return lang;
}

export function setLang(l: Lang): void {
  if (l === lang) return;
  lang = l;
  document.documentElement.lang = l;
  listeners.forEach((f) => f());
}

export function onLangChange(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

/** Translate `key`, replacing `{name}` placeholders. Falls back to EN, then the key. */
export function t(key: string, vars?: Record<string, string | number>): string {
  let s = DICTS[lang][key] ?? DICTS.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}
