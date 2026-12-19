// Story helpers (docs/STORY.md): hire Tèo to tend the garden, and Vy's loan.
import type { SlotData } from '../core/save';
import { harvest, plant, ripeAt, water } from './market';

const DAY = 86_400_000;
export const TEO_DAY_PRICE = 25;
export const TEO_WEEK_PRICE = 150;

/** Pay Tèo for 1 or 7 days; time stacks on any hire still running. */
export function hireTeo(slot: SlotData, days: 1 | 7, now: number): boolean {
  const price = days === 7 ? TEO_WEEK_PRICE : TEO_DAY_PRICE * days;
  if (slot.coins < price) return false;
  slot.coins -= price;
  const h = slot.helpers;
  if (h.teoUntil <= now) h.teoNext = now; // first visit right away
  h.teoUntil = Math.max(now, h.teoUntil) + days * DAY;
  return true;
}

export const teoWorking = (slot: SlotData, now: number): boolean => slot.helpers.teoUntil > now;

/** Tèo drops by every 3 hours while hired (so a 1-minute crop can't be farmed 1,440 times a day). */
export const TEO_VISIT = 3 * 3_600_000;

/**
 * Catch up on Tèo's visits up to `now`: each visit harvests whatever is ripe, replants the same
 * seed if there's money for it, and waters every plot. `coins` is the net gain.
 */
export function teoTick(slot: SlotData, now: number): { coins: number; harvests: number } {
  const h = slot.helpers;
  const start = slot.coins;
  let harvests = 0;
  if (!h.teoNext || h.teoNext > h.teoUntil + TEO_VISIT) h.teoNext = 0;
  for (let guard = 0; guard < 400 && h.teoNext && h.teoNext <= Math.min(now, h.teoUntil); guard++) {
    const t: number = h.teoNext;
    for (let i = 0; i < slot.garden.size; i++) {
      const p = slot.garden.plots[i];
      if (p && ripeAt(p) <= t) {
        const seed = p.plant;
        if (harvest(slot, i, t).ok) {
          harvests++;
          plant(slot, i, seed, t);
        }
      }
      if (slot.garden.plots[i]) water(slot, i, t);
    }
    h.teoNext = t + TEO_VISIT;
  }
  return { coins: slot.coins - start, harvests };
}

// ------------------------------------------------------------------ Vy's loan
export const LOAN = 400;
export const REPAY = 800;
/** end of month 2: Vy asks; after month 5: she pays back double */
export const LOAN_LEVEL = '2-4';
export const REPAY_LEVEL = '5-4';

export const loanAsk = (slot: SlotData, cleared: string): boolean => cleared === LOAN_LEVEL && slot.helpers.vyLoan === '';

export function answerLoan(slot: SlotData, lend: boolean): boolean {
  if (slot.helpers.vyLoan !== '') return false;
  if (lend) {
    if (slot.coins < LOAN) return false;
    slot.coins -= LOAN;
  }
  slot.helpers.vyLoan = lend ? 'lent' : 'refused';
  return true;
}

/** Pays back once, after the repay level is cleared. Returns the coins received. */
export function repayLoan(slot: SlotData, cleared: string): number {
  if (cleared !== REPAY_LEVEL || slot.helpers.vyLoan !== 'lent') return 0;
  slot.helpers.vyLoan = 'repaid';
  slot.coins += REPAY;
  return REPAY;
}
