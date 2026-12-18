// Meta progression: coins, lifetime stats and achievements (pure functions over the save slot).
import type { SlotData } from '../core/save';
import skinsData from '../data/skins.json';
import achData from '../data/achievements.json';

export interface Skin {
  id: string;
  char: string;
  price: number;
  look: { shirt?: string; apron?: string; accent?: string; hair?: string };
  hat?: string;
}
export interface Achievement {
  id: string;
  stat: string;
  goal: number;
  reward: number;
}

export const SKINS: Skin[] = skinsData.skins;
export const ACHIEVEMENTS: Achievement[] = achData.achievements;

/** What happened in one finished (non-practice) level. */
export interface RunResult {
  levelId: string;
  score: number;
  stars: number;
  served: number;
  tips: number;
  washed: number;
  fireOut: number;
  catches: number;
  burnt: number;
  bestCombo: number;
  players: number;
}

/** Coins earned for a run: a share of the score plus a bonus per star. */
export const coinsFor = (r: RunResult): number => (r.stars > 0 ? Math.round(r.score / 5) + r.stars * 10 : Math.round(r.score / 10));

export function statValue(slot: SlotData, stat: string): number {
  if (stat === 'stars') return Object.values(slot.levels).reduce((a, l) => a + l.stars, 0);
  if (stat === 'threeStars') return Object.values(slot.levels).filter((l) => l.stars >= 3).length;
  if (stat === 'world1') return (slot.levels['1-4']?.stars ?? 0) > 0 ? 1 : 0;
  return slot.stats[stat] ?? 0;
}

/**
 * Apply a finished run to the slot (call after the level record is saved).
 * Returns coins earned and newly unlocked achievements (their rewards are already added).
 */
export function applyRun(slot: SlotData, r: RunResult): { coins: number; unlocked: Achievement[] } {
  const st = slot.stats;
  const add = (k: string, v: number) => (st[k] = (st[k] ?? 0) + v);
  add('served', r.served);
  add('tips', r.tips);
  add('washed', r.washed);
  add('fireOut', r.fireOut);
  add('catches', r.catches);
  if (r.stars > 0 && r.burnt === 0) add('cleanRuns', 1);
  if (r.players > 1 && r.stars > 0) add('coopLevels', 1);
  st.bestCombo = Math.max(st.bestCombo ?? 0, r.bestCombo);
  const coins = coinsFor(r);
  slot.coins += coins;
  return { coins, unlocked: grantAchievements(slot) };
}

export function skinOf(slot: SlotData | null, char: string): Skin {
  const id = slot?.equipped[char];
  return SKINS.find((s) => s.id === id && s.char === char && (s.price === 0 || slot?.ownedSkins.includes(s.id))) ?? SKINS.find((s) => s.char === char && s.price === 0)!;
}

/** Buy a skin; returns false if unaffordable or unknown. Buying also equips it. */
export function buySkin(slot: SlotData, id: string): boolean {
  const s = SKINS.find((x) => x.id === id);
  if (!s) return false;
  if (s.price > 0 && !slot.ownedSkins.includes(id)) {
    if (slot.coins < s.price) return false;
    slot.coins -= s.price;
    slot.ownedSkins.push(id);
  }
  slot.equipped[s.char] = id;
  return true;
}

/** Unlock every achievement whose goal is met (adds rewards); returns the new ones. */
export function grantAchievements(slot: SlotData): Achievement[] {
  const unlocked = ACHIEVEMENTS.filter((a) => !slot.achievements.includes(a.id) && statValue(slot, a.stat) >= a.goal);
  for (const a of unlocked) {
    slot.achievements.push(a.id);
    slot.coins += a.reward;
  }
  return unlocked;
}
