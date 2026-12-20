import { TUNING } from '../../config/tuning';
import { items } from '../../core/registries';
import { repairArmor } from '../../logic/armor';
import { addEnchantment } from '../../logic/enchantments';
import { heal } from '../../logic/player';

// Equipment items (referenced by equipment slots).
items.register({ id: 'sword', name: 'Sword', icon: 'icon_sword', onPickup: (s) => s });
items.register({ id: 'shield', name: 'Shield', icon: 'icon_shield', onPickup: (s) => s });
items.register({ id: 'ironArmor', name: 'Iron Armor', icon: 'icon_armor', onPickup: (s) => s });

// Chest contents.
items.register({
  id: 'heart',
  name: `Heart +${TUNING.pickups.heartRestore}`,
  icon: 'icon_heart',
  onPickup: (s) => heal(s, TUNING.pickups.heartRestore),
});

items.register({
  id: 'armorRepair',
  name: 'Armor Repaired',
  icon: 'icon_armor',
  onPickup: (s) => repairArmor(s),
});

items.register({
  id: 'sharpnessBook',
  name: 'Sword: Sharpness',
  icon: 'icon_sharpness',
  onPickup: (s) => addEnchantment(s, 'weapon', 'sharpness'),
});

items.register({
  id: 'blastProtectionBook',
  name: 'Armor: Blast Protection',
  icon: 'icon_blast',
  onPickup: (s) => addEnchantment(s, 'armor', 'blastProtection'),
});

items.register({
  id: 'reflectBook',
  name: 'Shield: Reflect',
  icon: 'icon_reflect',
  onPickup: (s) => addEnchantment(s, 'shield', 'reflect'),
});
