// Playable characters and when the story unlocks them (see docs/STORY.md).
import type { SlotData } from '../core/save';

export const CHARACTERS = ['may', 'khoi', 'vy', 'teo'] as const;

/** Level whose clear unlocks the character (null = from the start). */
const UNLOCK_AFTER: Record<string, string | null> = { may: null, khoi: null, vy: '1-4', teo: '2-4' };

export function charUnlocked(slot: SlotData | null, c: string): boolean {
  const after = UNLOCK_AFTER[c];
  if (after === undefined) return false;
  return after === null || (slot?.levels[after]?.stars ?? 0) > 0;
}

export const unlockedChars = (slot: SlotData | null): string[] => CHARACTERS.filter((c) => charUnlocked(slot, c));

/** `n` distinct unlocked characters, keeping the player's picks where still valid. */
export function resolveChars(picks: readonly string[], n: number, slot: SlotData | null): string[] {
  const open = unlockedChars(slot);
  const out: string[] = [];
  for (const c of picks) if (out.length < n && open.includes(c) && !out.includes(c)) out.push(c);
  for (const c of open) if (out.length < n && !out.includes(c)) out.push(c);
  return out;
}

/** Next unlocked character after `cur` in direction `d`, skipping ones in `taken`. */
export function cycleChar(cur: string, d: number, taken: readonly string[], slot: SlotData | null): string {
  const open = unlockedChars(slot).filter((c) => c === cur || !taken.includes(c));
  const i = open.indexOf(cur);
  return open[(Math.max(0, i) + d + open.length) % open.length] ?? cur;
}
