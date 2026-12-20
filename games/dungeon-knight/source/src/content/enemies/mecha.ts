import { TUNING } from '../../config/tuning';
import { enemies } from '../../core/registries';

const M = TUNING.mecha;

enemies.register({
  id: 'mecha',
  name: 'Mecha',
  hp: M.hp,
  speed: M.speed,
  size: [48, 48],
  body: [38, 26, 5, 20],
  sprite: 'mecha',
  anims: { walk: 'mecha_walk', attack: 'mecha_drop' },
  facing: 'none',
  hitRadius: 20,
  healthBar: true,
  knockbackResist: 1,
  solid: true,
  behaviors: [
    'patrol',
    { id: 'dropBomb', params: { intervalMs: M.bombIntervalMs, maxBombs: M.maxBombs, bayOpenMs: M.bayOpenMs } },
  ],
});
