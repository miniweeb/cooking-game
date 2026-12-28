// Story scenes (data in src/data/story/*.json) and when they play.
export interface StoryLine {
  /** speaker id ("narr" = narration) */
  s: string;
  /** emotion for the portrait */
  e?: string;
  vi: string;
  en: string;
  /** full-screen illustration id (src/ui/cg.ts) shown with this line */
  cg?: string;
}
export interface Scene {
  bg: string;
  lines: StoryLine[];
}

import { LEVELS_PER_WORLD } from './levels';

const files = import.meta.glob('../data/story/*.json', { eager: true, import: 'default' }) as Record<string, Record<string, Scene>>;
export const SCENES: Record<string, Scene> = Object.assign({}, ...Object.values(files));

/** Scenes to show before starting a level (world opening, then the day's own scene). */
export function scenesBefore(levelId: string): string[] {
  const [w, i] = levelId.split('-');
  const out: string[] = [];
  if (i === '1' && SCENES[`w${w}-open`]) out.push(`w${w}-open`);
  if (SCENES[`${levelId}-pre`]) out.push(`${levelId}-pre`);
  return out;
}

/** Scenes after clearing a level (world closing after its boss). */
export function scenesAfter(levelId: string): string[] {
  const [w, i] = levelId.split('-');
  return Number(i) === LEVELS_PER_WORLD && SCENES[`w${w}-close`] ? [`w${w}-close`] : [];
}

/** All scenes of a world in story order (for "replay story"). */
export function worldScenes(world: number): string[] {
  const ids = [`w${world}-open`];
  for (let i = 1; i <= LEVELS_PER_WORLD; i++) ids.push(`${world}-${i}-pre`);
  ids.push(`w${world}-close`);
  return ids.filter((id) => SCENES[id]);
}
