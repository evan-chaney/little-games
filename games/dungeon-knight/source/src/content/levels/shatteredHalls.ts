import { TUNING } from '../../config/tuning';
import type { LevelDef } from '../../level/types';
import { STANDARD_LEGEND } from './legend';
import { room } from './roomBuilder';

// Level 6: 12 rooms on a 6 x 3 grid. Introduces cracked ice (%): it holds
// you once, then breaks into water (=) after you step off. Cracked ice is
// only ever a shortcut: solid floor always reaches every door, key, chest
// and enemy (a level test checks this). A mecha's bombs slide on the
// ice of the last room.
// prettier-ignore
const START = room('E', [4, 10], [
  '..............',
  '..P...........',
  '.....======...',
  '.....%%%%%%...',
  '.....======...',
  '..............',
  '..........K...',
  '..............',
]);

// prettier-ignore
const H5 = room('WNS', [3, 12], [
  '..............',
  '..==========..',
  '..=...O....=..',
  '..%........%..',
  '..=....O...=..',
  '..====..====..',
  '..............',
  '..............',
]);

// prettier-ignore
const H1 = room('SE', [3, 12], [
  '..............',
  '..O...........',
  '%%====..======',
  '..............',
  '..............',
  '======%%======',
  '...1......K...',
  '..............',
]);

// prettier-ignore
const H2 = room('WE', [3, 12], [
  '..............',
  '..==========..',
  '..==========..',
  '..%%%%%%%%%%..',
  '..%%%%%%%%%%..',
  '..==========..',
  '..==========..',
  '.S..K......S..',
]);

// prettier-ignore
const H3 = room('WSE', [3, 12], [
  '..............',
  '..O...........',
  '....######....',
  '....#....#....',
  '....#.K..#....',
  '....##..##....',
  '~~~~~~~~~~~~~~',
  '..............',
]);

// prettier-ignore
const H4 = room('WS', [3, 12], [
  '..............',
  '.~~~~~~~~~~~~.',
  '.~==~~~~~~==~.',
  '.~==~~o~~~==~.',
  '.~~~~~~~~~~~~.',
  '.~==~~~~~~==~.',
  '.~==~~~~~~==~.',
  '.......2......',
]);

// prettier-ignore
const H9 = room('NE', [3, 12], [
  '..............',
  '.3............',
  '...========...',
  '...%%%%%%%%...',
  '...========...',
  '..............',
  '.Z.........Z..',
  '..............',
]);

// prettier-ignore
const H10 = room('WE', [3, 12], [
  '.....K........',
  '..==========..',
  '..==========..',
  '..%%%%%%%%%%..',
  '..%%%%%%%%%%..',
  '..==========..',
  '..==========..',
  '.s..........O.',
]);

// prettier-ignore
const H11 = room('WN', [3, 12], [
  '..............',
  '..~~~~~~~~~~..',
  '..~=%%%%%%=~..',
  '..~=~~O~~~=~..',
  '..~=~~~~~~=~..',
  '..~=%%~~%%=~..',
  '..~~~~~~~~~~..',
  '..........4...',
]);

// prettier-ignore
const H6 = room('NSE', [3, 12], [
  '..............',
  '.~~~~~~~~~~~~.',
  '.~..........~.',
  '.~..Z....Z..~.',
  '.~..........~.',
  '.~~~~%%%%~~~~.',
  '..====..====..',
  '.5............',
]);

// prettier-ignore
const H7 = room('NWE', [3, 12], [
  '..............',
  '..==......==..',
  '..==.~~~~.==..',
  '.....~O~~.....',
  '.....~~~~.....',
  '..==.~~~~.==..',
  '..==......==..',
  '....K.........',
]);

// prettier-ignore
const H8 = room('W', [3, 8, 13], [
  '..............',
  '..M...........',
  '..............',
  '..~~~~~~~~~~..',
  '..~~~~~~~~~~..',
  '..............',
  '.....O....O...',
  '..............',
]);

export const SHATTERED_HALLS: LevelDef = {
  id: 'shatteredHalls',
  name: 'The Shattered Halls',
  theme: 'frost',
  roomCols: TUNING.room.cols,
  roomRows: TUNING.room.rows,
  voidTile: 'void',
  legend: STANDARD_LEGEND,
  rooms: [
    [null, H1, H2, H3, H4, null],
    [START, H5, null, H6, H7, H8],
    [null, H9, H10, H11, null, null],
  ],
  expected: { 'enemy:zombie': 4, 'enemy:spider': 3, 'enemy:slime': 10, 'enemy:mecha': 1, key: 6, chest: 5, player: 1 },
};
