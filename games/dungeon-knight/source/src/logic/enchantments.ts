import { TUNING } from '../config/tuning';
import { enchantments, type EnchantmentDef } from '../core/registries';
import type { EquipmentSlotId, PlayerState } from '../core/types';

export interface ActiveEnchantment {
  def: EnchantmentDef;
  level: number;
  slot: EquipmentSlotId;
}

/** All enchantments on equipped gear, resolved through the registry. */
export function activeEnchantments(state: PlayerState): ActiveEnchantment[] {
  const out: ActiveEnchantment[] = [];
  for (const [slot, item] of Object.entries(state.equipment) as [EquipmentSlotId, PlayerState['equipment'][EquipmentSlotId]][]) {
    if (!item) continue;
    for (const [id, level] of Object.entries(item.enchantments)) {
      const def = enchantments.tryGet(id);
      if (def && level > 0) out.push({ def, level, slot });
    }
  }
  return out;
}

export function enchantmentLevel(state: PlayerState, id: string): number {
  return activeEnchantments(state).find((e) => e.def.id === id)?.level ?? 0;
}

/** Sword damage after all enchantment hooks. */
export function swordDamage(state: PlayerState, base: number = TUNING.sword.baseDamage): number {
  return activeEnchantments(state).reduce(
    (dmg, e) => (e.def.modifySwordDamage ? e.def.modifySwordDamage(dmg, e.level) : dmg),
    base,
  );
}

/**
 * Adds one level of an enchantment to the item in `slot`
 * (capped at the enchantment's max level). Pure.
 */
export function addEnchantment(state: PlayerState, slot: EquipmentSlotId, id: string): PlayerState {
  const item = state.equipment[slot];
  if (!item) return state;
  const def = enchantments.get(id);
  const level = Math.min(def.maxLevel, (item.enchantments[id] ?? 0) + 1);
  return {
    ...state,
    equipment: {
      ...state.equipment,
      [slot]: { ...item, enchantments: { ...item.enchantments, [id]: level } },
    },
  };
}
