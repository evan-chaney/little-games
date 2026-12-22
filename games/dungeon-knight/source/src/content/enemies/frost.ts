import { TUNING } from '../../config/tuning';
import { enemies } from '../../core/registries';

const A = TUNING.frostArcher;
const W = TUNING.wraith;
const G = TUNING.golem;

enemies.register({
  id: 'frostArcher',
  name: 'Frost Archer',
  hp: A.hp,
  speed: A.speed,
  size: [16, 16],
  body: [10, 8, 3, 7],
  sprite: 'frost_skeleton',
  anims: { walk: 'frost_skeleton_walk', attack: 'frost_skeleton_draw' },
  facing: 'flip',
  hitRadius: 7,
  attack: 'frostArrow',
  behaviors: [
    { id: 'wander', params: { speedMul: 0.5 } },
    { id: 'kite', params: { aggroRange: A.aggroRange, minRange: A.minRange, maxRange: A.maxRange } },
    {
      id: 'shootArrow',
      params: { drawMs: A.drawMs, cooldownMs: A.cooldownMs, arrowSpeed: A.arrowSpeed, arrowStyle: 'frost' },
    },
  ],
});

enemies.register({
  id: 'wraith',
  name: 'Ice Wraith',
  hp: W.hp,
  speed: W.speed,
  size: [16, 16],
  body: [10, 10, 3, 4],
  sprite: 'wraith',
  anims: { walk: 'wraith_float', attack: 'wraith_claw' },
  facing: 'flip',
  hitRadius: 7,
  attack: 'wraithClaw',
  floats: true,
  behaviors: [{ id: 'wander', params: { speedMul: 0.6 } }, 'phase'],
});

// The boss. Armoured outside the stun after each slam (see the golem behaviour).
enemies.register({
  id: 'golem',
  name: 'Frost Golem',
  hp: G.hp,
  speed: G.speed,
  size: [32, 32],
  body: [24, 14, 4, 17],
  sprite: 'golem',
  anims: { walk: 'golem_walk', attack: 'golem_windup', idle: 'golem_stunned' },
  facing: 'none',
  hitRadius: 14,
  knockbackResist: 1,
  solid: true,
  boss: true,
  behaviors: ['golem'],
});
