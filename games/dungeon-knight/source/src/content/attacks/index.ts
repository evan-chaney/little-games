import { attacks } from '../../core/registries';

// GDD section 6 attack table.
attacks.register({
  id: 'zombieHit',
  lifeDamage: 1,
  armorDamage: 1,
  armorAbsorbsLife: true,
  blockable: true,
  reflectable: true,
  tags: ['melee'],
});

attacks.register({
  id: 'spiderBite',
  lifeDamage: 1,
  armorDamage: 1,
  armorAbsorbsLife: true,
  blockable: true,
  reflectable: true,
  tags: ['melee'],
});

attacks.register({
  id: 'bombExplosion',
  lifeDamage: 2,
  armorDamage: Infinity,
  armorAbsorbsLife: true,
  blockable: true,
  reflectable: false,
  tags: ['explosion'],
});
