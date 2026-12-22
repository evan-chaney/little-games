import { TUNING } from '../../config/tuning';
import { enemies } from '../../core/registries';

const S = TUNING.slime;

enemies.register({
  id: 'slime',
  name: 'Frost Slime',
  hp: S.hp,
  speed: S.speed,
  size: [16, 16],
  body: [11, 8, 3, 6],
  sprite: 'slime',
  anims: { idle: 'slime_idle', walk: 'slime_hop', attack: 'slime_windup' },
  facing: 'none',
  hitRadius: 7,
  attack: 'slimeBite',
  splitInto: { enemy: 'slimeSmall', count: S.splitCount },
  behaviors: [
    {
      id: 'hop',
      params: {
        aggroRange: S.aggroRange,
        windupMs: S.windupMs,
        hopMs: S.hopMs,
        hopSpeed: S.hopSpeed,
        restMs: S.restMs,
        biteRadius: S.biteRadius,
      },
    },
  ],
});

enemies.register({
  id: 'slimeSmall',
  name: 'Small Frost Slime',
  hp: S.smallHp,
  speed: S.speed,
  size: [16, 16],
  body: [7, 5, 5, 9],
  sprite: 'slime_small',
  anims: { idle: 'slime_small_idle', walk: 'slime_small_hop', attack: 'slime_small_windup' },
  facing: 'none',
  hitRadius: 5,
  attack: 'slimeBite',
  behaviors: [
    {
      id: 'hop',
      params: {
        aggroRange: 200,
        windupMs: S.windupMs * 0.7,
        hopMs: S.hopMs * 0.8,
        hopSpeed: S.smallHopSpeed,
        restMs: S.restMs * 0.7,
        biteRadius: S.biteRadius - 3,
      },
    },
  ],
});
