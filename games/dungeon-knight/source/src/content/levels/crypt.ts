import { TUNING } from '../../config/tuning';
import type { LevelDef } from '../../level/types';
import { STANDARD_LEGEND } from './legend';

// prettier-ignore
const START = [
  '####T#####T#####',
  '#..............#',
  '#..............#',
  '#...P..........#',
  '#..............D',
  '#..............D',
  '#..........K...#',
  '#..............#',
  '#..............#',
  '################',
];

// The alcove (top right) needs a short detour through the gap in its wall.
// prettier-ignore
const WEST_HALL = [
  '###T####T####T##',
  '#.........#3...#',
  '#..Z......#....#',
  '#.........##.###',
  'D..............D',
  'D..............D',
  '#.....##.......#',
  '#.....##...Z...#',
  '#...K..........#',
  '################',
];

// prettier-ignore
const CENTER = [
  '###T###DD###T###',
  '#..............#',
  '#..##......##..#',
  '#..##..S...##..#',
  'D..............D',
  'D..............D',
  '#..##......##..#',
  '#..##...Z..##.2#',
  '#..............#',
  '#######DD#######',
];

// prettier-ignore
const NORTH_CRYPT = [
  '####T######T####',
  '#..............#',
  '#.5..........K.#',
  '#....#....#....#',
  '#..S.........S.#',
  '#....#....#....#',
  '#..............#',
  '#..............#',
  '#..............#',
  '#######DD#######',
];

// prettier-ignore
const SOUTH_OSSUARY = [
  '###T###DD###T###',
  '#..............#',
  '#.Z..........Z.#',
  '#..............#',
  '#...##....##...#',
  '#...##....##...#',
  '#..............#',
  '#.K..........1.#',
  '#..............#',
  '################',
];

// prettier-ignore
const EAST_HALL = [
  '####T#####T#####',
  '#..............#',
  '#.4....##......#',
  '#......##...S..#',
  'D..............D',
  'D..............D',
  '#......##......#',
  '#..Z...##....K.#',
  '#..............#',
  '################',
];

// prettier-ignore
const MECHA_HALL = [
  '###T####T####T##',
  '#..............#',
  '#..M...........#',
  '#..............#',
  'D..............#',
  'D..............#',
  '#..............#',
  '#..............#',
  '#..............#',
  '################',
];

export const CRYPT: LevelDef = {
  id: 'crypt',
  name: 'The Crypt',
  roomCols: TUNING.room.cols,
  roomRows: TUNING.room.rows,
  voidTile: 'void',
  legend: STANDARD_LEGEND,
  // 5 x 3 room slots.
  rooms: [
    [null, null, NORTH_CRYPT, null, null],
    [START, WEST_HALL, CENTER, EAST_HALL, MECHA_HALL],
    [null, null, SOUTH_OSSUARY, null, null],
  ],
  expected: { 'enemy:zombie': 6, 'enemy:spider': 4, 'enemy:mecha': 1, key: 5, chest: 5, player: 1 },
};
