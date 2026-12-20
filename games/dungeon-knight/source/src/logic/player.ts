import { TUNING } from '../config/tuning';
import type { PlayerState, ProgressState } from '../core/types';

/** Starting gear is just default data in equipment slots. */
export function createInitialPlayerState(): PlayerState {
  return {
    version: 1,
    lives: TUNING.player.startLives,
    maxLives: TUNING.player.maxLives,
    armorCharges: TUNING.player.armorCharges,
    maxArmorCharges: TUNING.player.armorCharges,
    keys: {},
    equipment: {
      weapon: { itemId: 'sword', enchantments: {} },
      shield: { itemId: 'shield', enchantments: {} },
      armor: { itemId: 'ironArmor', enchantments: {} },
      trinket: null,
    },
    statusEffects: [],
  };
}

export function heal(state: PlayerState, amount: number): PlayerState {
  return { ...state, lives: Math.min(state.maxLives, state.lives + amount) };
}

export function keyCount(state: PlayerState, keyType = 'gold'): number {
  return state.keys[keyType] ?? 0;
}

export function addKey(state: PlayerState, keyType = 'gold'): PlayerState {
  return { ...state, keys: { ...state.keys, [keyType]: keyCount(state, keyType) + 1 } };
}

/** Returns the new state, or null if the player has no key of that type. */
export function useKey(state: PlayerState, keyType = 'gold'): PlayerState | null {
  const n = keyCount(state, keyType);
  if (n <= 0) return null;
  return { ...state, keys: { ...state.keys, [keyType]: n - 1 } };
}

export function createProgress(levelId: string, player: PlayerState): ProgressState {
  return { version: 1, levelId, player, openedChests: [], killedEnemies: [] };
}
