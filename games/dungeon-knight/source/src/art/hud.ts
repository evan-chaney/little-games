import Phaser from 'phaser';
import { PAL } from './palette';
import { Painter, frames } from './canvas';

function heart(p: Painter, color: string, hi: string, ox = 0, oy = 0): void {
  p.grid(ox, oy, [
    '.11.11.',
    '1221111',
    '1211111',
    '1111111',
    '.11111.',
    '..111..',
    '...1...',
  ], { '1': color, '2': hi });
}

function plate(p: Painter, filled: boolean, ox = 0, oy = 0): void {
  const c = filled ? PAL.iron2 : PAL.stone1;
  const e = filled ? PAL.iron3 : PAL.stone3;
  p.grid(ox, oy, [
    '1111111',
    '1222221',
    '1222221',
    '1222221',
    '.12221.',
    '..121..',
    '...1...',
  ], { '1': e, '2': c });
}

export function generateHud(scene: Phaser.Scene): void {
  // Hearts 7x7: 0 full, 1 empty.
  frames(scene, 'hud_heart', 7, 7, 2, (p, f) =>
    f === 0 ? heart(p, PAL.red1, PAL.white) : heart(p, PAL.stone2, PAL.stone3),
  );
  frames(scene, 'hud_armor', 7, 7, 2, (p, f) => plate(p, f === 0));
  frames(scene, 'hud_key', 7, 7, 1, (p) =>
    p.grid(0, 0, ['.111...', '1...1..', '.111...', '..1....', '..111..', '..1....', '..11...'], { '1': PAL.gold1 }),
  );
  frames(scene, 'hud_skull', 7, 7, 1, (p) =>
    p.grid(0, 0, ['.11111.', '1111111', '1.1.1.1', '1111111', '.11111.', '.1.1.1.', '.......'], { '1': PAL.white }),
  );
  // Wither status icon 7x7: a black heart with a purple rim.
  frames(scene, 'hud_wither', 7, 7, 1, (p) => heart(p, PAL.spider1, PAL.purple));
  // Chill status icon 7x7: a snowflake.
  frames(scene, 'hud_chill', 7, 7, 1, (p) => {
    const c = '#bfe6ff';
    p.rect(3, 0, 1, 7, c);
    p.rect(0, 3, 7, 1, c);
    p.px(1, 1, c);
    p.px(5, 1, c);
    p.px(1, 5, c);
    p.px(5, 5, c);
    p.px(3, 3, '#ffffff');
  });
  // Enemy pointer 9x9, pointing right (rotated at runtime).
  frames(scene, 'hud_enemy_arrow', 9, 9, 1, (p) =>
    p.grid(0, 0, [
      '..11.....',
      '..121....',
      '1112221..',
      '122222221',
      '122222221',
      '1112221..',
      '..121....',
      '..11.....',
      '.........',
    ], { '1': PAL.red0, '2': PAL.red1 }),
  );
  // Buttons 12x12: pause, sound on, sound off.
  frames(scene, 'hud_buttons', 12, 12, 3, (p, f) => {
    p.rect(0, 0, 12, 12, PAL.stone1);
    p.rect(0, 0, 12, 1, PAL.stone3);
    p.rect(0, 11, 12, 1, PAL.black);
    if (f === 0) {
      p.rect(3, 3, 2, 6, PAL.white);
      p.rect(7, 3, 2, 6, PAL.white);
    } else {
      p.rect(2, 5, 2, 2, PAL.white);
      p.rect(4, 4, 1, 4, PAL.white);
      p.rect(5, 3, 1, 6, PAL.white);
      if (f === 1) {
        p.px(7, 4, PAL.white); p.px(7, 7, PAL.white); p.rect(8, 5, 1, 2, PAL.white);
        p.px(9, 3, PAL.white); p.px(9, 8, PAL.white); p.rect(10, 4, 1, 4, PAL.white);
      } else {
        p.line(7, 4, 10, 7, PAL.red1);
        p.line(10, 4, 7, 7, PAL.red1);
      }
    }
  });
  // Item icons 16x16 for chest popups.
  frames(scene, 'icon_heart', 16, 16, 1, (p) => {
    heart(p, PAL.red1, PAL.white, 2, 3);
    heart(p, PAL.red1, PAL.white, 7, 6);
  });
  frames(scene, 'icon_armor', 16, 16, 1, (p) => {
    p.rect(3, 3, 10, 9, PAL.iron2);
    p.rect(2, 3, 12, 3, PAL.iron2);
    p.rect(3, 3, 10, 1, PAL.iron3);
    p.rect(6, 12, 4, 2, PAL.iron1);
    p.rect(7, 4, 2, 8, PAL.iron1);
  });
  frames(scene, 'icon_sharpness', 16, 16, 1, (p) => {
    p.line(3, 12, 12, 3, PAL.iron3);
    p.line(4, 12, 12, 4, PAL.iron2);
    p.line(2, 10, 5, 13, PAL.gold1);
    p.px(2, 13, PAL.wood1);
    p.px(13, 2, PAL.purple);
    p.px(10, 2, PAL.purple);
    p.px(13, 6, PAL.purple);
    p.px(8, 4, PAL.purple);
  });
  frames(scene, 'icon_blast', 16, 16, 1, (p) => {
    p.rect(3, 4, 10, 9, PAL.iron2);
    p.rect(2, 4, 12, 3, PAL.iron2);
    p.rect(3, 12, 10, 1, PAL.teal);
    p.rect(3, 4, 10, 1, PAL.teal);
    p.circle(8, 8, 2, PAL.torch2);
    p.px(8, 8, PAL.torch3);
  });
  frames(scene, 'icon_reflect', 16, 16, 1, (p) => {
    p.circle(8, 8, 6, PAL.blue);
    p.circle(8, 8, 5, PAL.iron1);
    p.circle(8, 8, 4, PAL.wood2);
    p.rect(7, 4, 2, 8, PAL.red1);
    p.rect(7, 7, 2, 2, PAL.gold1);
  });
  frames(scene, 'icon_sword', 16, 16, 1, (p) => {
    p.line(3, 12, 12, 3, PAL.iron3);
    p.line(2, 10, 5, 13, PAL.gold1);
  });
  frames(scene, 'icon_shield', 16, 16, 1, (p) => {
    p.circle(8, 8, 5, PAL.iron1);
    p.circle(8, 8, 4, PAL.wood2);
  });
}
