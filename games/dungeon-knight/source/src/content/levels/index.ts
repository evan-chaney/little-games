import { createRegistry } from '../../core/registry';
import type { LevelDef } from '../../level/types';
import { CATACOMBS } from './catacombs';
import { CRYPT } from './crypt';
import { FROST_GATE } from './frostGate';
import { LAIR } from './lair';
import { GOLEMS_HOLLOW } from './golemsHollow';
import { RIME_VAULT } from './rimeVault';
import { SHATTERED_HALLS } from './shatteredHalls';
import { VAULT } from './vault';

export const levels = createRegistry<LevelDef>('level');

export interface ActDef {
  id: string;
  /** Shown on the level select tab. */
  name: string;
  levels: string[];
}

const act = (id: string, name: string, defs: LevelDef[]): ActDef => ({
  id,
  name,
  levels: defs.map((l) => levels.register(l).id),
});

/** Levels are grouped into acts, each with its own setting. */
export const ACTS: ActDef[] = [
  act('crypt', 'Act I: The Crypt', [CRYPT, CATACOMBS, VAULT, LAIR]),
  act('frost', 'Act II: The Frozen Depths', [FROST_GATE, SHATTERED_HALLS, RIME_VAULT, GOLEMS_HOLLOW]),
];

/** Play order across all acts. Every level can be started from the level select. */
export const LEVEL_ORDER: string[] = ACTS.flatMap((a) => a.levels);

export const DEFAULT_LEVEL_ID = LEVEL_ORDER[0];

/** The level after `id` (crossing into the next act), or null after the last one. */
export function nextLevelId(id: string): string | null {
  const i = LEVEL_ORDER.indexOf(id);
  return i >= 0 && i < LEVEL_ORDER.length - 1 ? LEVEL_ORDER[i + 1] : null;
}

export function levelNumber(id: string): number {
  return LEVEL_ORDER.indexOf(id) + 1;
}

export function actOf(id: string): ActDef | undefined {
  return ACTS.find((a) => a.levels.includes(id));
}
