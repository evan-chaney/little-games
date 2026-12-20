import { createRegistry } from '../../core/registry';
import type { LevelDef } from '../../level/types';
import { CATACOMBS } from './catacombs';
import { CRYPT } from './crypt';
import { LAIR } from './lair';
import { VAULT } from './vault';

export const levels = createRegistry<LevelDef>('level');

/** Play order. Every level can be started from the level select. */
export const LEVEL_ORDER: string[] = [CRYPT, CATACOMBS, VAULT, LAIR].map((l) => levels.register(l).id);

export const DEFAULT_LEVEL_ID = LEVEL_ORDER[0];

/** The level after `id`, or null after the last one. */
export function nextLevelId(id: string): string | null {
  const i = LEVEL_ORDER.indexOf(id);
  return i >= 0 && i < LEVEL_ORDER.length - 1 ? LEVEL_ORDER[i + 1] : null;
}

export function levelNumber(id: string): number {
  return LEVEL_ORDER.indexOf(id) + 1;
}
