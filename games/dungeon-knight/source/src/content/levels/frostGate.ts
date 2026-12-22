import { TUNING } from '../../config/tuning';
import type { LevelDef } from '../../level/types';
import { STANDARD_LEGEND } from './legend';
import { room } from './roomBuilder';

// Level 5 (Act II opener): 10 rooms on a 5 x 3 grid. Introduces ice: the
// first room has a small patch to try, later rooms are whole rinks where
// you, enemies and bombs slide. Frost slimes split when popped.
// ~ ice, o slime on ice, z zombie on ice, s spider on ice, k key on ice.
// prettier-ignore
const START = room('E', [4, 10], [
  '..............',
  '..............',
  '..P.....~~~...',
  '........~~~~..',
  '.......~~~~~..',
  '........~~~...',
  '..............',
  '..............',
]);

// prettier-ignore
const F4 = room('WNS', [3, 12], [
  '..............',
  '..............',
  '...~~~~~~~~...',
  '...~~z~~~~~...',
  '...~~~~~~z~...',
  '...~~~~~~~~...',
  '..............',
  '..............',
]);

// prettier-ignore
const F1 = room('SE', [3, 12], [
  '.1............',
  '..............',
  '....O.........',
  '..........O...',
  '..~~~~~~......',
  '..~~~~~~......',
  '..k~~~~~......',
  '..............',
]);

// prettier-ignore
const F2 = room('WE', [3, 12], [
  '..............',
  '.############.',
  '..............',
  '~~~~~~~~~~~~~~',
  '~~~s~~~~~~s~~~',
  '..............',
  '.############.',
  '.K.........2..',
]);

// prettier-ignore
const F3 = room('WS', [3, 12], [
  '..............',
  '..O...........',
  '..............',
  '.....~~~~.....',
  '.....~~~~.....',
  '..............',
  '..Z.......K...',
  '..............',
]);

// prettier-ignore
const F7 = room('NE', [3, 12], [
  '..............',
  '..##......##..',
  '..##.~~~~.##..',
  '.....~s~~.....',
  '.....~~~~.Z...',
  '..##.~~~~.##..',
  '..##......##..',
  '..3...........',
]);

// prettier-ignore
const F8 = room('WE', [3, 12], [
  '..............',
  '.~~~~~~~~~~~~.',
  '.~~o~~~~~~~~~.',
  '.~~~~~~##~~~~.',
  '.~~~~~~##~~o~.',
  '.~~~~~~~~~~~~.',
  '.~~~~k~~~~~~~.',
  '..............',
]);

// prettier-ignore
const F9 = room('WN', [3, 12], [
  '..............',
  '..Z...........',
  '...~~~~~~~~...',
  '...~~~~~~~~...',
  '...~~~~~~~~.S.',
  '...~~~~~~~~...',
  '..........4...',
  '..............',
]);

// prettier-ignore
const F5 = room('NSE', [3, 12], [
  '..............',
  '.5..........O.',
  '....~~~~~~....',
  '....~~zz~~....',
  '....~~~~~~....',
  '....~~~~~~....',
  '............K.',
  '..............',
]);

// prettier-ignore
const F6 = room('W', [3, 8, 13], [
  '..............',
  '..~~~~~~~~~~..',
  '..~o~~~~~~o~..',
  '..~~~~~~~~~~..',
  '..~~~~s~~s~~..',
  '..~~o~~~~~~~..',
  '..~~~~~~~~~~..',
  '..............',
]);

export const FROST_GATE: LevelDef = {
  id: 'frostGate',
  name: 'The Frost Gate',
  theme: 'frost',
  roomCols: TUNING.room.cols,
  roomRows: TUNING.room.rows,
  voidTile: 'void',
  legend: STANDARD_LEGEND,
  rooms: [
    [null, F1, F2, F3, null],
    [START, F4, null, F5, F6],
    [null, F7, F8, F9, null],
  ],
  expected: { 'enemy:zombie': 7, 'enemy:spider': 6, 'enemy:slime': 9, key: 5, chest: 5, player: 1 },
};
