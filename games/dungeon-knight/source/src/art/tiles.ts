import Phaser from 'phaser';
import { PAL } from './palette';
import { Painter, addFramedCanvas, makeCanvas, seeded } from './canvas';

/** Tileset frame indices. */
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
];
const FRAME_COUNT = TILE.wallTopEdges + EDGE_MASKS;

function floor(p: Painter, variant: number): void {
  const rnd = seeded(101 + variant * 7);
  const base = '#1f2431';
  const alt = '#232938';
  p.rect(0, 0, 16, 16, base);
  // Flagstone layout differs per variant; low contrast so floors read as ground.
  const layouts: [number, number, number, number][][] = [
    [[0, 0, 8, 8], [8, 0, 8, 8], [0, 8, 16, 8]],
    [[0, 0, 16, 7], [0, 7, 6, 9], [6, 7, 10, 9]],
    [[0, 0, 10, 10], [10, 0, 6, 10], [0, 10, 16, 6]],
    [[0, 0, 7, 16], [7, 0, 9, 8], [7, 8, 9, 8]],
  ];
  for (const [x, y, w, h] of layouts[variant % layouts.length]) {
    p.rect(x, y, w, h, rnd() < 0.5 ? base : alt);
    p.rect(x, y, w, 1, PAL.stone0); // mortar
    p.rect(x, y, 1, h, PAL.stone0);
  }
  for (let i = 0; i < 4; i++) {
    p.px(1 + Math.floor(rnd() * 14), 1 + Math.floor(rnd() * 14), rnd() < 0.6 ? PAL.stone0 : PAL.stone1);
  }
}

function wallFace(p: Painter): void {
  p.rect(0, 0, 16, 16, PAL.stone2);
  // Bricks.
  for (let row = 0; row < 4; row++) {
    const y = row * 4;
    const off = row % 2 === 0 ? 0 : 4;
    p.rect(0, y + 3, 16, 1, PAL.stone0);
    for (let x = off; x < 16; x += 8) p.rect(x, y, 1, 3, PAL.stone0);
    for (let x = off + 1; x < 16; x += 8) p.rect(x, y, 6, 1, PAL.stone3);
  }
  // Lighter top edge for the pseudo-3D look.
  p.rect(0, 0, 16, 2, PAL.stone4);
  p.rect(0, 2, 16, 1, PAL.stone3);
  // Shadow where the wall meets the floor.
  p.rect(0, 15, 16, 1, PAL.black);
}

function wallTop(p: Painter, edges = 0): void {
  const rnd = seeded(77);
  p.rect(0, 0, 16, 16, PAL.stone0);
  for (let i = 0; i < 10; i++) p.px(Math.floor(rnd() * 16), Math.floor(rnd() * 16), PAL.stone1);
  p.rect(0, 0, 16, 1, PAL.stone1);
  // Light rim where the wall top meets floor, so side walls stand out.
  if (edges & EDGE.north) {
    p.rect(0, 0, 16, 1, PAL.stone4);
    p.rect(0, 1, 16, 1, PAL.stone2);
  }
  if (edges & EDGE.east) {
    p.rect(15, 0, 1, 16, PAL.stone4);
    p.rect(14, 0, 1, 16, PAL.stone2);
  }
  if (edges & EDGE.west) {
    p.rect(0, 0, 1, 16, PAL.stone4);
    p.rect(1, 0, 1, 16, PAL.stone2);
  }
}

export function generateTiles(scene: Phaser.Scene): void {
  const { canvas, ctx } = makeCanvas(16 * FRAME_COUNT, 16);
  for (let v = 0; v < FLOOR_VARIANTS; v++) floor(new Painter(ctx, v * 16, 0), v);
  wallFace(new Painter(ctx, TILE.wallFace * 16, 0));
  wallTop(new Painter(ctx, TILE.wallTop * 16, 0));
  new Painter(ctx, TILE.void * 16, 0).rect(0, 0, 16, 16, PAL.void);
  for (let m = 0; m < EDGE_MASKS; m++) wallTop(new Painter(ctx, (TILE.wallTopEdges + m) * 16, 0), m);
  addFramedCanvas(scene, 'tiles', canvas, 16, 16);
}
