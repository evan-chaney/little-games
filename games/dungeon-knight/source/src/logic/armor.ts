import { TUNING } from '../config/tuning';
import type { PlayerState } from '../core/types';

export type ArmorVisual = 'full' | 'damaged' | 'none';

export function armorVisual(state: PlayerState): ArmorVisual {
  if (state.armorCharges <= 0) return 'none';
  if (state.armorCharges <= TUNING.player.armorDamagedAt) return 'damaged';
  return 'full';
}

/** Removes up to `amount` charges (Infinity = all). Returns charges removed. */
export function damageArmor(state: PlayerState, amount: number): { state: PlayerState; removed: number } {
  const removed = Math.min(Math.max(0, amount), state.armorCharges);
  return { state: { ...state, armorCharges: state.armorCharges - removed }, removed };
}

export function repairArmor(state: PlayerState): PlayerState {
  return { ...state, armorCharges: state.maxArmorCharges };
}
