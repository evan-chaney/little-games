import Phaser from 'phaser';
import { PAL } from './palette';
import { Painter, frames } from './canvas';

/** Zombie frames (facing right): 0-1 walk, 2 attack. */
function zombie(p: Painter, f: number): void {
  const step = f === 1 ? 1 : 0;
  const attack = f === 2;
  p.rect(4, 14, 8, 2, 'rgba(0,0,0,0.35)');
  // Legs (shambling).
  p.rect(5 + step, 11, 2, 4, PAL.cloth);
  p.rect(9 - step, 11, 2, 3, PAL.cloth);
  p.rect(5 + step, 14, 2, 1, PAL.wood0);
  p.rect(9 - step, 13, 2, 1, PAL.wood0);
  // Tattered body.
  p.rect(4, 6, 7, 6, PAL.cloth);
  p.px(4, 11, PAL.zombie1);
  p.px(6, 11, 'rgba(0,0,0,0)');
  p.rect(5, 8, 2, 1, PAL.zombie0); // torn hole
  p.px(9, 10, PAL.zombie1);
  p.px(10, 11, PAL.cloth);
  // Head.
  p.rect(5, 1, 6, 5, PAL.zombie1);
  p.rect(5, 1, 6, 1, PAL.zombie2);
  p.rect(5, 1, 2, 1, PAL.zombie0); // patchy hair
  p.px(9, 3, PAL.black);
  p.px(7, 3, PAL.black);
  p.px(9, 2, PAL.red1);
  p.rect(8, 5, 3, 1, PAL.zombie0); // mouth
  // Arms reaching forward.
  if (attack) {
    p.rect(9, 4, 6, 2, PAL.zombie1);
    p.rect(14, 3, 2, 2, PAL.zombie2);
  } else {
    p.rect(9, 7 + step, 5, 2, PAL.zombie1);
    p.px(14, 7 + step, PAL.zombie2);
  }
}

const LEG = '#4a4458';
const RIM = '#5d566e';

/** Spider frames (head up): 0-1 walk, 2 lunge. */
function spider(p: Painter, f: number): void {
  const lunge = f === 2;
  const alt = f === 1;
  // Legs: 4 per side.
  const legs = [
    [5, 0],
    [7, 1],
    [9, -1],
    [11, 0],
  ];
  legs.forEach(([y, bend], i) => {
    const swing = lunge ? 2 : (i + (alt ? 1 : 0)) % 2 === 0 ? 1 : -1;
    const yy = y + (lunge ? 1 : 0);
    // Left side.
    p.line(6, yy, 3, yy - 1 + bend + swing, LEG);
    p.line(3, yy - 1 + bend + swing, 1, yy + 2 + bend + swing, LEG);
    // Right side.
    p.line(9, yy, 12, yy - 1 + bend - swing, LEG);
    p.line(12, yy - 1 + bend - swing, 14, yy + 2 + bend - swing, LEG);
  });
  // Abdomen + head.
  p.circle(7.5, 10, 3, PAL.spider0);
  p.rect(6, 6, 4, 4, PAL.spider0);
  p.circle(7.5, 5, 2, PAL.spider0);
  // Faint rim light so the near-black spider reads on dark floors.
  p.rect(6, 7, 1, 2, RIM);
  p.px(5, 9, RIM);
  p.px(5, 10, RIM);
  p.px(6, 12, RIM);
  p.px(6, 4, RIM);
  p.px(7, 11, PAL.red0);
  p.px(8, 11, PAL.red0);
  // Eyes + fangs.
  p.px(6, 4, PAL.red1);
  p.px(9, 4, PAL.red1);
  p.px(7, 3, PAL.red1);
  p.px(8, 3, PAL.red1);
  if (lunge) {
    p.px(6, 1, PAL.white);
    p.px(9, 1, PAL.white);
    p.px(6, 2, PAL.white);
    p.px(9, 2, PAL.white);
  }
}

/** Mecha frames (front view): 0-1 walk, 2 bomb bay open. */
function mecha(p: Painter, f: number): void {
  const step = f === 1 ? 1 : 0;
  const bay = f === 2;
  p.rect(8, 43, 32, 4, 'rgba(0,0,0,0.4)');
  // Legs.
  p.rect(12, 32 - step, 7, 12 + step, PAL.iron1);
  p.rect(29, 32 + step - 1, 7, 12 - step + 1, PAL.iron1);
  p.rect(10, 42, 11, 3, PAL.iron0);
  p.rect(27, 42, 11, 3, PAL.iron0);
  p.rect(13, 34, 5, 2, PAL.iron2);
  p.rect(30, 34, 5, 2, PAL.iron2);
  // Arms with cannons.
  p.rect(2, 14, 7, 16, PAL.iron1);
  p.rect(39, 14, 7, 16, PAL.iron1);
  p.rect(3, 28, 5, 4, PAL.iron0);
  p.rect(40, 28, 5, 4, PAL.iron0);
  p.rect(3, 15, 5, 1, PAL.iron3);
  p.rect(40, 15, 5, 1, PAL.iron3);
  // Torso plates.
  p.rect(8, 10, 32, 24, PAL.iron2);
  p.rect(8, 10, 32, 2, PAL.iron3);
  p.rect(8, 21, 32, 1, PAL.iron1);
  p.rect(23, 12, 2, 9, PAL.iron1);
  // Rivets.
  for (const [x, y] of [[10, 13], [37, 13], [10, 19], [37, 19], [10, 24], [37, 24], [10, 31], [37, 31]]) {
    p.px(x, y, PAL.iron0);
  }
  // Warning stripes.
  for (let x = 9; x < 39; x += 4) {
    p.rect(x, 32, 2, 2, PAL.gold1);
    p.rect(x + 2, 32, 2, 2, PAL.iron0);
  }
  // Bomb bay.
  if (bay) {
    p.rect(17, 23, 14, 8, PAL.black);
    p.rect(19, 25, 10, 5, PAL.red0);
    p.circle(24, 27, 2, PAL.spider1);
  } else {
    p.rect(17, 23, 14, 8, PAL.iron1);
    p.rect(17, 27, 14, 1, PAL.iron0);
    p.px(18, 24, PAL.iron3);
    p.px(29, 24, PAL.iron3);
  }
  // Head with glowing visor.
  p.rect(15, 1, 18, 11, PAL.iron1);
  p.rect(16, 1, 16, 1, PAL.iron3);
  p.rect(17, 5, 14, 3, PAL.black);
  p.rect(18, 6, 12, 1, PAL.red1);
  p.rect(22, 5, 4, 3, PAL.red1);
  p.rect(23, 6, 2, 1, PAL.gold2);
  p.rect(23, 0, 2, 1, PAL.iron2); // antenna
}

export function generateEnemies(scene: Phaser.Scene): void {
  frames(scene, 'zombie', 16, 16, 3, zombie);
  frames(scene, 'spider', 16, 16, 3, spider);
  frames(scene, 'mecha', 48, 48, 3, mecha);
}
