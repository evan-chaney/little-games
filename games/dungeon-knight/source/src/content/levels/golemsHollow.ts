import { TUNING } from '../../config/tuning';
import type { LevelDef } from '../../level/types';
import { STANDARD_LEGEND } from './legend';
import { room } from './roomBuilder';

// Level 8: 16 rooms on a 6 x 4 grid, ending at the Frost Golem. Everything
// from Act II at once. The golem is armoured except for a moment after each
// slam; at 2/3 and 1/3 health the outer rings of its arena shatter into
// water (never under you, and never the lanes to the doors). Its braziers
// stand on the inner ice, which never shatters.
// prettier-ignore
const START = room('E', [3, 12], [
  '..............',
  '..............',
  '..P...........',
  '..............',
  '........Y.....',
  '..............',
  '..K...........',
  '..............',
]);

// prettier-ignore
const E = room('WNS', [3, 12], [
  '..............',
  '..~~~~~~~~~~..',
  '..~~z~~~~s~~..',
  '..~~~~~~~~~~..',
  '..~~~~~~~~~~..',
  '..~~~~~~~o~~..',
  '..............',
  '..............',
]);

// prettier-ignore
const A = room('SE', [3, 12], [
  '..............',
  '..F...........',
  '..............',
  '..====%%====..',
  '..............',
  '......Y.......',
  '..1.......W...',
  '..............',
]);

// prettier-ignore
const B = room('WE', [3, 12], [
  '..............',
  '..W.......W...',
  '..............',
  '..............',
  '..~~~~~~~~~~..',
  '..~~~~o~~~~~..',
  '..~~~~~~~~~k..',
  '..............',
]);

// prettier-ignore
const C = room('WES', [3, 12], [
  '..............',
  '..====..====..',
  '..=.F....F.=..',
  '..............',
  '......Y.......',
  '..=........=..',
  '..====..====..',
  '..............',
]);

// prettier-ignore
const D = room('WS', [3, 12], [
  '..............',
  '..S.......S...',
  '..............',
  '....%%%%%%....',
  '....======....',
  '....%%%%%%....',
  '.......Y......',
  '..2.......K...',
]);

// prettier-ignore
const F = room('NS', [3, 12], [
  '..............',
  '..............',
  '..w..~~~~..w..',
  '.....~~~~.....',
  '.....~~~~.....',
  '..O..~~~~..O..',
  '..............',
  '..............',
]);

// prettier-ignore
const G = room('NS', [3, 12], [
  '..............',
  '..F........F..',
  '..............',
  '..##......##..',
  '..##..Y...##..',
  '..............',
  '..3...........',
  '..............',
]);

// prettier-ignore
const K = room('N', [3, 12], [
  '..............',
  '..............',
  '..Z.......Z...',
  '..............',
  '......Y.......',
  '..............',
  '..4.......K...',
  '..............',
]);

// prettier-ignore
const H = room('NE', [3, 12], [
  '..............',
  '..~~~~~~~~~~..',
  '..~~o~~~~o~~..',
  '..~~~~~~~~~~..',
  '..~~~~~~~~~~..',
  '..~~~~~~~~~~..',
  '..s~~~~~~~~s..',
  '..............',
]);

// prettier-ignore
const I = room('WES', [3, 12], [
  '..............',
  '..====%%====..',
  '..=..W..W..=..',
  '..%........%..',
  '..=........=..',
  '..====..====..',
  '..............',
  '.......k......',
]);

// prettier-ignore
const J = room('WN', [3, 12], [
  '..............',
  '..f~~~~~~~~f..',
  '..~~~~~~~~~~..',
  '..~~~~~~~~~~..',
  '..~~~~~~~~~~..',
  '..~~~~~~~~~~..',
  '..............',
  '..5....Y......',
]);

// prettier-ignore
const L = room('NE', [3, 12], [
  '..............',
  '..W.......W...',
  '..............',
  '..............',
  '....######....',
  '..............',
  '..O.......K...',
  '..............',
]);

// prettier-ignore
const M = room('WE', [3, 12], [
  '..............',
  '..==%%==%%==..',
  '..==%%==%%==..',
  '..............',
  '.......Y......',
  '..==%%==%%==..',
  '..==%%==%%==..',
  '..F.......F...',
]);

// prettier-ignore
const N = room('WE', [3, 12], [
  '..............',
  '..............',
  '....Y....Y....',
  '..............',
  '..............',
  '..............',
  '..1.......K...',
  '..............',
]);

// prettier-ignore
const FINAL = room('W', [3, 12], [
  '~~~~~~~~~~~~~~',
  '~~~~~~~~~~~~~~',
  '~~~Y~~G~~~Y~~~',
  '~~~~~~~~~~~~~~',
  '~~~~~~~~~~~~~~',
  '~~~Y~~~~~~Y~~~',
  '~~~~~~~~~~~~~~',
  '~~~~~~~~~~~~~~',
]);

export const GOLEMS_HOLLOW: LevelDef = {
  id: 'golemsHollow',
  name: "The Golem's Hollow",
  theme: 'frost',
  roomCols: TUNING.room.cols,
  roomRows: TUNING.room.rows,
  voidTile: 'void',
  legend: STANDARD_LEGEND,
  rooms: [
    [null, A, B, C, D, null],
    [START, E, null, F, G, null],
    [null, H, I, J, K, null],
    [null, null, L, M, N, FINAL],
  ],
  expected: {
    'enemy:zombie': 3,
    'enemy:spider': 5,
    'enemy:slime': 7,
    'enemy:frostArcher': 9,
    'enemy:wraith': 9,
    'enemy:golem': 1,
    brazier: 14,
    key: 7,
    chest: 6,
    player: 1,
  },
};
