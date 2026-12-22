import { TUNING } from '../../config/tuning';
import { enemies } from '../../core/registries';

const S = TUNING.skeleton;
const B = TUNING.blackSkeleton;

enemies.register({
  id: 'skeleton',
  name: 'Skeleton Archer',
  hp: S.hp,
  speed: S.speed,
  size: [16, 16],
  body: [10, 8, 3, 7],
  sprite: 'skeleton',
  anims: { walk: 'skeleton_walk', attack: 'skeleton_draw' },
  facing: 'flip',
  hitRadius: 7,
  attack: 'arrowShot',
  behaviors: [
    { id: 'wander', params: { speedMul: 0.5 } },
    { id: 'kite', params: { aggroRange: S.aggroRange, minRange: S.minRange, maxRange: S.maxRange } },
    { id: 'shootArrow', params: { drawMs: S.drawMs, cooldownMs: S.cooldownMs, arrowSpeed: S.arrowSpeed } },
  ],
});

enemies.register({
  id: 'blackSkeleton',
  name: 'Black Skeleton',
  hp: B.hp,
  speed: B.speed,
  size: [16, 16],
  body: [10, 8, 3, 7],
  sprite: 'black_skeleton',
  anims: { walk: 'black_skeleton_walk', attack: 'black_skeleton_draw' },
  facing: 'flip',
  hitRadius: 7,
  attack: 'fireArrow',
  behaviors: [
    { id: 'wander', params: { speedMul: 0.5 } },
    { id: 'kite', params: { aggroRange: B.aggroRange, minRange: B.minRange, maxRange: B.maxRange } },
    {
      id: 'shootArrow',
      params: { drawMs: B.drawMs, cooldownMs: B.cooldownMs, arrowSpeed: B.arrowSpeed, arrowStyle: 'fire' },
    },
  ],
});
