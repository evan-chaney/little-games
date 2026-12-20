import { TUNING } from '../../config/tuning';
import { enemies } from '../../core/registries';

const Z = TUNING.zombie;

enemies.register({
  id: 'zombie',
  name: 'Zombie',
  hp: Z.hp,
  speed: Z.speed,
  size: [16, 16],
  body: [10, 8, 3, 7],
  sprite: 'zombie',
  anims: { walk: 'zombie_walk', attack: 'zombie_attack' },
  facing: 'flip',
  hitRadius: 7,
  attack: 'zombieHit',
  behaviors: [
    { id: 'wander', params: { speedMul: Z.wanderSpeedMul } },
    { id: 'chase', params: { aggroRange: Z.aggroRange, stopDistance: Z.attackRange - 2 } },
    {
      id: 'meleeAttack',
      params: { range: Z.attackRange, reach: Z.reach, windupMs: Z.windupMs, cooldownMs: Z.cooldownMs },
    },
  ],
});
