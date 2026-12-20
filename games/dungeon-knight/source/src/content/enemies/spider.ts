import { TUNING } from '../../config/tuning';
import { enemies } from '../../core/registries';

const S = TUNING.spider;

enemies.register({
  id: 'spider',
  name: 'Spider',
  hp: S.hp,
  speed: S.speed,
  size: [16, 16],
  body: [12, 10, 2, 3],
  sprite: 'spider',
  anims: { walk: 'spider_walk', attack: 'spider_lunge' },
  facing: 'rotate',
  hitRadius: 7,
  attack: 'spiderBite',
  behaviors: [
    'wander',
    { id: 'skitter', params: { aggroRange: S.aggroRange, moveMs: S.moveMs, pauseMs: S.pauseMs } },
    {
      id: 'lunge',
      params: {
        range: S.lungeRange,
        windupMs: S.lungeWindupMs,
        speed: S.lungeSpeed,
        durationMs: S.lungeMs,
        biteRadius: S.biteRadius,
        cooldownMs: S.cooldownMs,
      },
    },
  ],
});
