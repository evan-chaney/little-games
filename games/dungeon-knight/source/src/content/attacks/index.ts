import { TUNING } from '../../config/tuning';
import { attacks } from '../../core/registries';
import { CHILL, WITHER } from '../../logic/statusEffects';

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
  id: 'arrowShot',
  lifeDamage: 1,
  armorDamage: 1,
  armorAbsorbsLife: true,
  blockable: true,
  reflectable: true,
  tags: ['projectile'],
});

attacks.register({
  id: 'fireArrow',
  lifeDamage: 1,
  armorDamage: 1,
  armorAbsorbsLife: true,
  blockable: true,
  reflectable: true,
  tags: ['projectile', 'fire'],
  applies: {
    id: WITHER,
    remainingMs: TUNING.wither.durationMs,
    damage: { lifeDamage: TUNING.wither.lifeDamage, intervalMs: TUNING.wither.intervalMs, elapsedMs: 0 },
  },
});

attacks.register({
  id: 'serpentBite',
  lifeDamage: 1,
  armorDamage: 1,
  armorAbsorbsLife: true,
  blockable: true,
  reflectable: true,
  tags: ['melee'],
});

attacks.register({
  id: 'slimeBite',
  lifeDamage: 1,
  armorDamage: 1,
  armorAbsorbsLife: true,
  blockable: true,
  reflectable: true,
  tags: ['melee', 'cold'],
});

const chill = {
  id: CHILL,
  remainingMs: TUNING.chill.durationMs,
  modifiers: { speedMul: TUNING.chill.speedMul },
};

attacks.register({
  id: 'frostArrow',
  lifeDamage: 1,
  armorDamage: 1,
  armorAbsorbsLife: true,
  blockable: true,
  reflectable: true,
  tags: ['projectile', 'cold'],
  applies: chill,
});

attacks.register({
  id: 'wraithClaw',
  lifeDamage: 1,
  armorDamage: 1,
  armorAbsorbsLife: true,
  blockable: true,
  reflectable: true,
  tags: ['melee', 'cold'],
});

// The golem's shockwave rolls under the shield.
attacks.register({
  id: 'golemSlam',
  lifeDamage: 1,
  armorDamage: 1,
  armorAbsorbsLife: true,
  blockable: false,
  reflectable: false,
  tags: ['shockwave', 'cold'],
  applies: chill,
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
