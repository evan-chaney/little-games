import { TUNING } from '../../config/tuning';
import { enchantments } from '../../core/registries';

enchantments.register({
  id: 'sharpness',
  name: 'Sharpness',
  slot: 'weapon',
  maxLevel: 2,
  color: 0xb36bff,
  modifySwordDamage: (damage, level) => damage + level * TUNING.enchant.sharpnessPerLevel,
});

enchantments.register({
  id: 'blastProtection',
  name: 'Blast Protection',
  slot: 'armor',
  maxLevel: 2,
  color: 0x3fd0c9,
  modifyIncomingAttack: (attack, level) => {
    if (!attack.tags.includes('explosion')) return attack;
    return {
      ...attack,
      // Level I: explosions remove only 1 armor charge.
      armorDamage: Math.min(attack.armorDamage, 1),
      // Level II: an unarmored explosion costs 1 life instead of 2.
      lifeDamage: level >= 2 ? Math.min(attack.lifeDamage, 1) : attack.lifeDamage,
    };
  },
});

enchantments.register({
  id: 'reflect',
  name: 'Reflect',
  slot: 'shield',
  maxLevel: 2,
  color: 0x6fb8ff,
  // Level I reflects 1 damage, level II reflects 2.
  onBlock: (attack, level) =>
    attack.reflectable
      ? [{ type: 'reflected', damage: TUNING.enchant.reflectDamage * level, knockback: TUNING.enchant.reflectKnockback }]
      : [],
});
