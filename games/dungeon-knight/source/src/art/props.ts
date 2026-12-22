import Phaser from 'phaser';
import { PAL } from './palette';
import { Painter, addFramedCanvas, frames, makeCanvas } from './canvas';

/**
 * Metal door: bottom 2/3 riveted plates, top 1/3 a barred window with
 * exactly three vertical bars. Frames 0 closed, 1-3 sliding up, 4 open.
 */
function doorClosed(p: Painter, lift: number): void {
  const h = 16 - lift;
  if (h <= 0) return;
  // Draw the full door shifted up by `lift`, clipped to the tile.
  const y0 = -lift;
  const rect = (x: number, y: number, w: number, hh: number, c: string) => {
    const top = Math.max(0, y0 + y);
    const bottom = Math.min(16, y0 + y + hh);
    if (bottom > top) p.rect(x, top, w, bottom - top, c);
  };
  rect(0, 0, 16, 16, PAL.iron0); // frame
  // Window (top third): dark gap + 3 bars.
  rect(2, 1, 12, 4, PAL.black);
  for (const x of [4, 7, 10]) rect(x, 1, 2, 4, PAL.iron2);
  for (const x of [4, 7, 10]) rect(x, 1, 1, 4, PAL.iron3);
  // Solid plates (bottom two thirds).
  rect(1, 6, 14, 10, PAL.iron1);
  rect(1, 6, 14, 1, PAL.iron2);
  rect(1, 10, 14, 1, PAL.iron0);
  rect(7, 6, 1, 10, PAL.iron0);
  for (const [x, y] of [[2, 7], [13, 7], [2, 12], [13, 12], [5, 8], [10, 8], [5, 13], [10, 13]]) {
    rect(x, y, 1, 1, PAL.iron3);
  }
}

function chest(p: Painter, open: boolean): void {
  p.rect(1, 14, 14, 2, 'rgba(0,0,0,0.35)');
  // Body.
  p.rect(1, 7, 14, 8, PAL.wood1);
  p.rect(1, 14, 14, 1, PAL.wood0);
  p.rect(1, 10, 14, 1, PAL.wood0);
  // Iron bands.
  p.rect(3, 7, 2, 8, PAL.iron1);
  p.rect(11, 7, 2, 8, PAL.iron1);
  if (open) {
    // Lid flipped back, dark interior with a glint.
    p.rect(1, 2, 14, 4, PAL.wood2);
    p.rect(1, 2, 14, 1, PAL.wood1);
    p.rect(3, 2, 2, 4, PAL.iron1);
    p.rect(11, 2, 2, 4, PAL.iron1);
    p.rect(2, 6, 12, 3, PAL.black);
    p.px(8, 7, PAL.gold2);
  } else {
    // Lid.
    p.rect(1, 4, 14, 4, PAL.wood2);
    p.rect(2, 3, 12, 1, PAL.wood2);
    p.rect(1, 7, 14, 1, PAL.wood0);
    p.rect(3, 3, 2, 5, PAL.iron1);
    p.rect(11, 3, 2, 5, PAL.iron1);
    // Keyhole plate.
    p.rect(6, 7, 4, 4, PAL.gold1);
    p.px(7, 8, PAL.black);
    p.px(8, 8, PAL.black);
    p.px(7, 9, PAL.black);
  }
}

/** Gold key spinning: 0 face, 1 narrow, 2 edge, 3 narrow. */
function key(p: Painter, f: number): void {
  p.rect(5, 14, 6, 1, 'rgba(0,0,0,0.3)');
  const widths = [1, 0.6, 0.15, 0.6];
  const s = widths[f];
  const cx = 8;
  const sx = (x: number) => Math.round(cx + (x - cx) * s);
  // Ring.
  for (let y = 2; y <= 6; y++) {
    for (let x = 5; x <= 11; x++) {
      const d = Math.hypot(x - 8, y - 4);
      if (d <= 3 && d >= 1.6) p.px(sx(x), y, d > 2.4 ? PAL.gold0 : PAL.gold1);
    }
  }
  p.rect(sx(8), 7, Math.max(1, Math.round(2 * s)), 6, PAL.gold1);
  p.rect(sx(8), 10, Math.max(1, Math.round(3 * s)), 1, PAL.gold1);
  p.rect(sx(8), 12, Math.max(1, Math.round(3 * s)), 1, PAL.gold1);
  if (f === 0) p.px(6, 3, PAL.gold2);
}

function torch(p: Painter, f: number): void {
  // Bracket.
  p.rect(7, 9, 2, 5, PAL.wood0);
  p.rect(6, 8, 4, 2, PAL.iron1);
  // Flame (3 frames).
  const shapes = [
    ['..3..', '.323.', '32123', '.212.', '..1..'],
    ['.3...', '.33..', '32213', '.221.', '..1..'],
    ['...3.', '..33.', '31223', '.122.', '..1..'],
  ];
  p.grid(5, 3, shapes[f], { '1': PAL.torch1, '2': PAL.torch2, '3': PAL.torch3 });
  p.px(7, 8, PAL.torch0);
}

/**
 * Bomb with a clock face. Frames 0-11: hand at each tick (0 = 12 o'clock).
 * Frame 12: defused (no fuse).
 */
function bomb(p: Painter, f: number): void {
  const defused = f === 12;
  p.rect(3, 14, 10, 2, 'rgba(0,0,0,0.35)');
  p.circle(8, 9, 6, PAL.spider1);
  p.circle(7, 8, 1, PAL.iron1);
  p.rect(3, 9, 10, 1, PAL.red0); // red band
  p.circle(8, 9, 4, PAL.white);
  // Hour marks.
  p.px(8, 5, PAL.iron1);
  p.px(12, 9, PAL.iron1);
  p.px(8, 13, PAL.iron1);
  p.px(4, 9, PAL.iron1);
  if (!defused) {
    const angle = (f / 12) * Math.PI * 2;
    p.line(8, 9, 8 + Math.sin(angle) * 3.4, 9 - Math.cos(angle) * 3.4, PAL.red1);
    // Fuse + spark.
    p.rect(8, 1, 1, 3, PAL.wood2);
    p.px(9, 1, PAL.wood2);
    if (f % 2 === 0) {
      p.px(9, 0, PAL.torch3);
      p.px(10, 1, PAL.torch2);
    } else {
      p.px(10, 0, PAL.torch2);
      p.px(9, 0, PAL.torch3);
      p.px(8, 0, PAL.torch1);
    }
  } else {
    p.px(8, 9, PAL.iron1);
    p.px(8, 3, PAL.stone3);
  }
  p.px(8, 9, PAL.red1);
}

function fuse(p: Painter, f: number): void {
  p.rect(2, 4, 4, 1, PAL.wood2);
  p.px(1, 3, PAL.wood2);
  p.px(6, f === 0 ? 3 : 4, PAL.torch3);
  p.px(7, 4, PAL.torch2);
  p.px(6, f === 0 ? 5 : 2, PAL.torch1);
}

/** Standing iron brazier with a fire (3 flame frames). */
function brazier(p: Painter, f: number): void {
  p.rect(3, 14, 10, 2, 'rgba(0,0,0,0.4)');
  // Legs and stem.
  p.line(4, 15, 6, 11, PAL.iron1);
  p.line(11, 15, 9, 11, PAL.iron1);
  p.rect(7, 10, 2, 5, PAL.iron1);
  // Bowl.
  p.rect(2, 7, 12, 4, PAL.iron1);
  p.rect(3, 10, 10, 1, PAL.iron0);
  p.rect(2, 7, 12, 1, PAL.iron2);
  p.px(4, 8, PAL.iron3);
  // Coals.
  p.rect(4, 6, 8, 1, PAL.torch0);
  // Fire.
  const shapes = [
    ['..1.1...', '.1212.1.', '.12321..', '1233321.', '.123321.'],
    ['.1...1..', '.12.121.', '1232321.', '.123321.', '1233321.'],
    ['...1.1..', '.1.121..', '.123221.', '1233321.', '.123321.'],
  ];
  p.grid(4, 1, shapes[f], { '1': PAL.torch1, '2': PAL.torch2, '3': PAL.torch3 });
}

export function generateProps(scene: Phaser.Scene): void {
  frames(scene, 'brazier', 16, 16, 3, brazier);
  frames(scene, 'door', 16, 16, 5, (p, f) => doorClosed(p, [0, 4, 8, 12, 16][f]));
  frames(scene, 'chest', 16, 16, 2, (p, f) => chest(p, f === 1));
  frames(scene, 'key', 16, 16, 4, key);
  frames(scene, 'torch', 16, 16, 3, torch);
  frames(scene, 'bomb', 16, 16, 13, bomb);
  frames(scene, 'fuse', 8, 8, 2, fuse);

  // Soft radial glow for torches / explosions (used with additive blending).
  const g = makeCanvas(64, 64);
  const grad = g.ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.4, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.ctx.fillStyle = grad;
  g.ctx.fillRect(0, 0, 64, 64);
  addFramedCanvas(scene, 'glow', g.canvas, 64, 64);

  // 1px white particle.
  const d = makeCanvas(2, 2);
  new Painter(d.ctx).rect(0, 0, 2, 2, '#ffffff');
  addFramedCanvas(scene, 'dot', d.canvas, 2, 2);
}
