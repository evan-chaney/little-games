import Phaser from 'phaser';
import type { LevelTheme } from '../level/types';
import { PAL } from './palette';
import { Painter, addFramedCanvas, makeCanvas, seeded } from './canvas';

/** Tileset frame indices (the same layout for every theme). */
export const TILE = {
  floor0: 0,
  floor1: 1,
  floor2: 2,
  floor3: 3,
  wallFace: 4,
  wallTop: 5,
  void: 6,
  /** wallTop with a light rim on the sides that touch floor: frame = wallTopEdges + mask. */
  wallTopEdges: 7,
  ice0: 15,
  ice1: 16,
  crackedIce: 17,
  /** Cracked ice the knight has stepped off: about to break. */
  crackingIce: 18,
  water: 19,
} as const;
export const FLOOR_VARIANTS = 4;
/** Edge mask bits for wall tops: which neighbours are floor. */
export const EDGE = { north: 1, east: 2, west: 4 } as const;
const EDGE_MASKS = 8;
export const SOLID_TILE_INDICES = [
  TILE.wallFace,
  TILE.wallTop,
  TILE.void,
  ...Array.from({ length: EDGE_MASKS }, (_, m) => TILE.wallTopEdges + m),
  TILE.water,
];
export const TILE_FRAME_COUNT = TILE.water + 1;

/** Texture key of a theme's tileset. */
export function tilesetKey(theme: LevelTheme): string {
  return theme === 'crypt' ? 'tiles' : `tiles_${theme}`;
}

interface TilePalette {
  floorBase: string;
  floorAlt: string;
  mortar: string;
  speck: string;
  wall: string;
  wallMortar: string;
  wallHi: string;
  wallEdge: string;
  wallEdgeHi: string;
  wallTopBase: string;
  wallTopSpeck: string;
  void: string;
  /** Snow drift on top of wall faces (frost). */
  snow?: string;
}

const CRYPT: TilePalette = {
  floorBase: '#1f2431',
  floorAlt: '#232938',
  mortar: PAL.stone0,
  speck: PAL.stone1,
  wall: PAL.stone2,
  wallMortar: PAL.stone0,
  wallHi: PAL.stone3,
  wallEdge: PAL.stone4,
  wallEdgeHi: PAL.stone3,
  wallTopBase: PAL.stone0,
  wallTopSpeck: PAL.stone1,
  void: PAL.void,
};

const FROST: TilePalette = {
  floorBase: '#2a3446',
  floorAlt: '#2e3a4e',
  mortar: '#1c2434',
  speck: '#46546c',
  wall: '#3b4f6e',
  wallMortar: '#1e2a40',
  wallHi: '#5a7296',
  wallEdge: '#9fc4e8',
  wallEdgeHi: '#5a7296',
  wallTopBase: '#16202f',
  wallTopSpeck: '#263449',
  void: '#090d16',
  snow: '#e6f2ff',
};

const ICE = { base: '#5d8fb8', light: '#86b6dc', streak: '#c8e6ff', deep: '#3f6e96', crack: '#1c3550' };

function floor(p: Painter, variant: number, k: TilePalette): void {
  const rnd = seeded(101 + variant * 7);
  p.rect(0, 0, 16, 16, k.floorBase);
  // Flagstone layout differs per variant; low contrast so floors read as ground.
  const layouts: [number, number, number, number][][] = [
    [[0, 0, 8, 8], [8, 0, 8, 8], [0, 8, 16, 8]],
    [[0, 0, 16, 7], [0, 7, 6, 9], [6, 7, 10, 9]],
    [[0, 0, 10, 10], [10, 0, 6, 10], [0, 10, 16, 6]],
    [[0, 0, 7, 16], [7, 0, 9, 8], [7, 8, 9, 8]],
  ];
  for (const [x, y, w, h] of layouts[variant % layouts.length]) {
    p.rect(x, y, w, h, rnd() < 0.5 ? k.floorBase : k.floorAlt);
    p.rect(x, y, w, 1, k.mortar);
    p.rect(x, y, 1, h, k.mortar);
  }
  for (let i = 0; i < 4; i++) {
    p.px(1 + Math.floor(rnd() * 14), 1 + Math.floor(rnd() * 14), rnd() < 0.6 ? k.mortar : k.speck);
  }
  if (k.snow) {
    // Frost: a few powdery flecks.
    for (let i = 0; i < 3; i++) p.px(1 + Math.floor(rnd() * 14), 1 + Math.floor(rnd() * 14), '#56657e');
  }
}

function wallFace(p: Painter, k: TilePalette): void {
  p.rect(0, 0, 16, 16, k.wall);
  // Bricks.
  for (let row = 0; row < 4; row++) {
    const y = row * 4;
    const off = row % 2 === 0 ? 0 : 4;
    p.rect(0, y + 3, 16, 1, k.wallMortar);
    for (let x = off; x < 16; x += 8) p.rect(x, y, 1, 3, k.wallMortar);
    for (let x = off + 1; x < 16; x += 8) p.rect(x, y, 6, 1, k.wallHi);
  }
  // Lighter top edge for the pseudo-3D look.
  p.rect(0, 0, 16, 2, k.wallEdge);
  p.rect(0, 2, 16, 1, k.wallEdgeHi);
  if (k.snow) {
    // Snow lying on the ledge, with a few drips.
    p.rect(0, 0, 16, 2, k.snow);
    for (const x of [2, 7, 12]) p.px(x, 2, k.snow);
    p.px(7, 3, k.snow);
  }
  // Shadow where the wall meets the floor.
  p.rect(0, 15, 16, 1, PAL.black);
}

function wallTop(p: Painter, k: TilePalette, edges = 0): void {
  const rnd = seeded(77);
  p.rect(0, 0, 16, 16, k.wallTopBase);
  for (let i = 0; i < 10; i++) p.px(Math.floor(rnd() * 16), Math.floor(rnd() * 16), k.wallTopSpeck);
  p.rect(0, 0, 16, 1, k.wallTopSpeck);
  // Light rim where the wall top meets floor, so side walls stand out.
  if (edges & EDGE.north) {
    p.rect(0, 0, 16, 1, k.wallEdge);
    p.rect(0, 1, 16, 1, k.wall);
  }
  if (edges & EDGE.east) {
    p.rect(15, 0, 1, 16, k.wallEdge);
    p.rect(14, 0, 1, 16, k.wall);
  }
  if (edges & EDGE.west) {
    p.rect(0, 0, 1, 16, k.wallEdge);
    p.rect(1, 0, 1, 16, k.wall);
  }
}

/** Smooth ice: bright, with diagonal glints so it reads as slippery. */
function ice(p: Painter, variant: number): void {
  const rnd = seeded(211 + variant * 13);
  p.rect(0, 0, 16, 16, ICE.base);
  p.rect(0, 15, 16, 1, ICE.deep);
  p.rect(15, 0, 1, 16, ICE.deep);
  for (let i = 0; i < 6; i++) p.px(Math.floor(rnd() * 16), Math.floor(rnd() * 16), ICE.light);
  const o = variant * 5;
  p.line(2 + o, 3, 6 + o, 0, ICE.streak);
  p.line(1 + o, 9, 8 + o, 2, ICE.light);
  p.line(7 - o / 2, 14, 12 - o / 2, 9, ICE.light);
}

/** Cracked ice: visibly fractured. `breaking` adds wider, darker cracks. */
function crackedIce(p: Painter, breaking: boolean): void {
  ice(p, 0);
  const c = breaking ? '#0e1c2e' : ICE.crack;
  p.line(1, 2, 6, 7, c);
  p.line(6, 7, 13, 5, c);
  p.line(6, 7, 8, 14, c);
  p.line(8, 14, 14, 12, c);
  p.line(6, 7, 2, 12, c);
  if (breaking) {
    p.line(2, 3, 7, 8, c);
    p.line(7, 8, 9, 15, c);
    p.line(10, 6, 14, 2, c);
    p.rect(5, 6, 3, 3, '#1c3550');
  }
}

function water(p: Painter): void {
  const rnd = seeded(5);
  p.rect(0, 0, 16, 16, '#14304e');
  for (let i = 0; i < 5; i++) {
    const x = Math.floor(rnd() * 12);
    const y = 2 + Math.floor(rnd() * 12);
    p.rect(x, y, 3, 1, '#2a5a86');
  }
  p.px(4, 4, '#6fa8d6');
  p.px(11, 10, '#6fa8d6');
}

function drawTileset(scene: Phaser.Scene, key: string, k: TilePalette): void {
  const { canvas, ctx } = makeCanvas(16 * TILE_FRAME_COUNT, 16);
  for (let v = 0; v < FLOOR_VARIANTS; v++) floor(new Painter(ctx, v * 16, 0), v, k);
  wallFace(new Painter(ctx, TILE.wallFace * 16, 0), k);
  wallTop(new Painter(ctx, TILE.wallTop * 16, 0), k);
  new Painter(ctx, TILE.void * 16, 0).rect(0, 0, 16, 16, k.void);
  for (let m = 0; m < EDGE_MASKS; m++) wallTop(new Painter(ctx, (TILE.wallTopEdges + m) * 16, 0), k, m);
  ice(new Painter(ctx, TILE.ice0 * 16, 0), 0);
  ice(new Painter(ctx, TILE.ice1 * 16, 0), 1);
  crackedIce(new Painter(ctx, TILE.crackedIce * 16, 0), false);
  crackedIce(new Painter(ctx, TILE.crackingIce * 16, 0), true);
  water(new Painter(ctx, TILE.water * 16, 0));
  addFramedCanvas(scene, key, canvas, 16, 16);
}

export function generateTiles(scene: Phaser.Scene): void {
  drawTileset(scene, tilesetKey('crypt'), CRYPT);
  drawTileset(scene, tilesetKey('frost'), FROST);
}
