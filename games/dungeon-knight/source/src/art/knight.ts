import Phaser from 'phaser';
import type { Direction } from '../core/types';
import type { ArmorVisual } from '../logic/armor';
import { PAL } from './palette';
import { Painter, addFramedCanvas, makeCanvas } from './canvas';

/**
 * The knight spritesheet holds every combination of
 * armor (3) x armor trim (2) x shield up (2) x direction (4) x walk frame (3).
 */
const DIRS: Direction[] = ['down', 'up', 'left', 'right'];
const ARMORS: ArmorVisual[] = ['full', 'damaged', 'none'];
export const KNIGHT_WALK_FRAMES = 3;

export function knightFrame(armor: ArmorVisual, trim: boolean, shieldUp: boolean, dir: Direction, walk: number): number {
  return (
    (((ARMORS.indexOf(armor) * 2 + (trim ? 1 : 0)) * 2 + (shieldUp ? 1 : 0)) * 4 + DIRS.indexOf(dir)) *
      KNIGHT_WALK_FRAMES +
    (walk % KNIGHT_WALK_FRAMES)
  );
}

interface KnightOpts {
  armor: ArmorVisual;
  trim: boolean;
  shieldUp: boolean;
  dir: Direction;
  walk: number;
}

function shieldFront(p: Painter, x: number, y: number, w: number, h: number): void {
  // Round/kite shield: iron rim, wooden face, gold boss.
  p.rect(x + 1, y, w - 2, h, PAL.iron1);
  p.rect(x, y + 1, w, h - 3, PAL.iron1);
  p.rect(x + 1, y + 1, w - 2, h - 3, PAL.wood2);
  p.rect(x + 2, y + h - 2, w - 4, 1, PAL.iron1);
  p.rect(x + Math.floor(w / 2) - 1, y + 1, 2, h - 3, PAL.red1);
  p.rect(x + Math.floor(w / 2) - 1, y + Math.floor(h / 2) - 1, 2, 2, PAL.gold1);
}

function drawKnight(p: Painter, o: KnightOpts): void {
  const { armor, trim, shieldUp, dir, walk } = o;
  const step = walk === 1 ? 1 : walk === 2 ? -1 : 0;
  const bob = walk === 0 ? 0 : 1;
  const plate = armor === 'none' ? null : armor === 'full' ? PAL.iron2 : PAL.iron1;
  const plateHi = armor === 'full' ? PAL.iron3 : PAL.iron2;
  const trimC = trim ? PAL.teal : null;

  // Shadow.
  p.rect(4, 14, 8, 2, 'rgba(0,0,0,0.35)');

  if (dir === 'down' || dir === 'up') {
    // Legs + boots.
    p.rect(5, 11, 2, 3 + (step > 0 ? -1 : 0), PAL.wood0);
    p.rect(9, 11, 2, 3 + (step < 0 ? -1 : 0), PAL.wood0);
    p.rect(5, 13 + (step > 0 ? -1 : 0), 2, 2, PAL.iron0);
    p.rect(9, 13 + (step < 0 ? -1 : 0), 2, 2, PAL.iron0);
    const y0 = bob ? 0 : 0;
    // Tunic body.
    p.rect(4, 6 + y0, 8, 6, PAL.wood1);
    p.rect(4, 11, 8, 1, PAL.wood0);
    // Armor plate.
    if (plate) {
      p.rect(4, 6, 8, 4, plate);
      p.rect(5, 6, 6, 1, plateHi);
      if (armor === 'damaged') {
        p.px(6, 8, PAL.iron0);
        p.px(7, 9, PAL.iron0);
        p.px(9, 7, PAL.wood1);
      }
      if (trimC) {
        p.rect(4, 9, 8, 1, trimC);
        p.rect(7, 6, 2, 1, trimC);
      }
    } else {
      p.rect(4, 9, 8, 1, PAL.wood0); // belt
      p.px(7, 9, PAL.gold1);
    }
    // Arms.
    const arm = plate ?? PAL.wood1;
    p.rect(3, 7 + (step > 0 ? 1 : 0), 1, 3, arm);
    p.rect(12, 7 + (step < 0 ? 1 : 0), 1, 3, arm);
    p.px(3, 10 + (step > 0 ? 1 : 0), PAL.skin);
    p.px(12, 10 + (step < 0 ? 1 : 0), PAL.skin);
    // Helmet.
    p.rect(5, 1, 6, 5, PAL.iron2);
    p.rect(4, 2, 8, 3, PAL.iron2);
    p.rect(5, 1, 6, 1, PAL.iron3);
    if (dir === 'down') {
      p.rect(5, 3, 6, 1, PAL.black); // visor slit
      p.rect(7, 4, 2, 1, PAL.iron1);
      // Shield on the knight's left (viewer's right) when lowered.
      if (!shieldUp) shieldFront(p, 11, 7, 4, 6);
      else shieldFront(p, 4, 6, 8, 7);
    } else {
      p.rect(5, 4, 6, 1, PAL.iron1); // back of helmet
      p.px(8, 0, PAL.red1); // plume
      p.rect(7, 0, 2, 1, PAL.red1);
      if (!shieldUp) shieldFront(p, 1, 7, 4, 6);
      else {
        // Raised shield is in front (away from viewer): show its rim above the helmet.
        p.rect(4, 0, 8, 2, PAL.iron1);
        p.rect(5, 0, 6, 1, PAL.wood2);
      }
    }
  } else {
    // Side view drawn facing left; the painter mirrors it for right.
    p.rect(6 + step, 11, 2, 3, PAL.wood0);
    p.rect(8 - step, 11, 2, 3, PAL.wood0);
    p.rect(5 + step, 13, 3, 2, PAL.iron0);
    p.rect(8 - step, 13, 3, 2, PAL.iron0);
    p.rect(5, 6, 6, 6, PAL.wood1);
    p.rect(5, 11, 6, 1, PAL.wood0);
    if (plate) {
      p.rect(5, 6, 6, 4, plate);
      p.rect(5, 6, 5, 1, plateHi);
      if (armor === 'damaged') {
        p.px(7, 8, PAL.iron0);
        p.px(9, 9, PAL.wood1);
      }
      if (trimC) p.rect(5, 9, 6, 1, trimC);
    } else {
      p.rect(5, 9, 6, 1, PAL.wood0);
    }
    // Helmet in profile.
    p.rect(5, 1, 6, 5, PAL.iron2);
    p.rect(5, 1, 6, 1, PAL.iron3);
    p.rect(4, 3, 3, 1, PAL.black); // visor slit at the front
    p.rect(10, 2, 1, 3, PAL.iron1);
    p.px(10, 0, PAL.red1);
    p.px(11, 1, PAL.red1);
    // Back arm.
    p.rect(9, 7, 2, 3, plate ?? PAL.wood1);
    if (shieldUp) {
      shieldFront(p, 1, 4, 4, 9);
    } else {
      shieldFront(p, 3, 7, 4, 6);
    }
  }
}

export function generateKnight(scene: Phaser.Scene): void {
  const total = ARMORS.length * 2 * 2 * DIRS.length * KNIGHT_WALK_FRAMES;
  const perRow = 24;
  const { canvas, ctx } = makeCanvas(perRow * 16, Math.ceil(total / perRow) * 16);
  for (const armor of ARMORS) {
    for (const trim of [false, true]) {
      for (const shieldUp of [false, true]) {
        for (const dir of DIRS) {
          for (let walk = 0; walk < KNIGHT_WALK_FRAMES; walk++) {
            const i = knightFrame(armor, trim, shieldUp, dir, walk);
            const p = new Painter(ctx, (i % perRow) * 16, Math.floor(i / perRow) * 16, 16, dir === 'right');
            drawKnight(p, { armor, trim, shieldUp, dir, walk });
          }
        }
      }
    }
  }
  addFramedCanvas(scene, 'knight', canvas, 16, 16);

  // Sword (blade pointing up; origin near the grip).
  const s = makeCanvas(16, 16);
  const sp = new Painter(s.ctx);
  sp.rect(7, 1, 2, 9, PAL.iron3);
  sp.rect(8, 1, 1, 9, PAL.iron2);
  sp.px(7, 0, PAL.iron3);
  sp.rect(5, 10, 6, 1, PAL.gold1);
  sp.rect(7, 11, 2, 3, PAL.wood1);
  sp.rect(7, 14, 2, 1, PAL.gold1);
  addFramedCanvas(scene, 'sword', s.canvas, 16, 16);

  // Slash arc (drawn pointing right, centred on the player).
  const a = makeCanvas(40, 40);
  const ap = new Painter(a.ctx, 0, 0, 40);
  for (let deg = -60; deg <= 60; deg += 2) {
    const r = (deg * Math.PI) / 180;
    for (let rad = 14; rad <= 19; rad++) {
      const alpha = rad >= 18 ? 0.9 : 0.35;
      ap.px(20 + Math.round(Math.cos(r) * rad), 20 + Math.round(Math.sin(r) * rad), `rgba(255,255,255,${alpha})`);
    }
  }
  addFramedCanvas(scene, 'slash', a.canvas, 40, 40);
}
