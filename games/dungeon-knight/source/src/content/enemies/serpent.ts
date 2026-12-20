import { TUNING } from '../../config/tuning';
import { enemies } from '../../core/registries';

const S = TUNING.serpent;

// The registry entity is the head; the `serpent` behaviour adds the body.
enemies.register({
  id: 'serpent',
  name: 'Giant Serpent',
  hp: S.hp,
  speed: 0,
  size: [16, 16],
  body: [12, 12, 2, 2],
  sprite: 'serpent_head',
  anims: {},
  facing: 'none',
  hitRadius: 8,
  attack: 'serpentBite',
  knockbackResist: 1,
  boss: true,
  behaviors: [{ id: 'serpent', params: { length: S.length, segmentRadius: S.segmentRadius } }],
});
