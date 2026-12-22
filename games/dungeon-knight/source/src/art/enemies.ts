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

interface BoneColors {
  bone: string;
  shade: string;
  dark: string;
  eye: string;
}

const BONE: BoneColors = { bone: PAL.white, shade: PAL.iron3, dark: PAL.iron2, eye: PAL.black };
const BLACK_BONE: BoneColors = { bone: '#3a3542', shade: '#2a2630', dark: '#1a171f', eye: PAL.torch2 };
const FROST_BONE: BoneColors = { bone: '#d8eefc', shade: '#8fb8d6', dark: '#5d86a6', eye: '#4fc3ff' };

type Tip = 'plain' | 'fire' | 'frost';

/** Skeleton frames (facing right): 0-1 walk, 2 drawing the bow. */
function skeleton(p: Painter, f: number, k: BoneColors, tip: Tip): void {
  const step = f === 1 ? 1 : 0;
  const draw = f === 2;
  p.rect(4, 14, 8, 2, 'rgba(0,0,0,0.35)');
  // Legs.
  p.rect(5 + step, 11, 1, 4, k.bone);
  p.rect(9 - step, 11, 1, 4, k.bone);
  p.rect(5 + step, 14, 2, 1, k.shade);
  p.rect(9 - step, 14, 2, 1, k.shade);
  // Pelvis + spine + ribs.
  p.rect(5, 10, 5, 1, k.shade);
  p.rect(7, 6, 1, 4, k.bone);
  p.rect(5, 6, 5, 1, k.bone);
  p.rect(5, 8, 5, 1, k.shade);
  // Skull.
  p.rect(5, 1, 6, 5, k.bone);
  p.rect(5, 5, 5, 1, k.shade);
  p.rect(7, 2, 2, 2, k.eye);
  p.rect(10, 2, 1, 2, k.eye);
  p.px(9, 4, k.dark);
  if (k === BLACK_BONE) {
    // Faint rim so the dark skeleton reads on dark floors.
    p.rect(5, 1, 6, 1, '#5d566e');
    p.px(4, 7, '#5d566e');
  }
  if (k === FROST_BONE) {
    // Crown of icicles.
    p.px(5, 0, '#ffffff');
    p.px(7, 0, '#bfe6ff');
    p.px(9, 0, '#ffffff');
  }
  // Bow (held forward).
  const bx = draw ? 13 : 12;
  p.line(bx, 3, bx + 1, 5, PAL.wood2);
  p.line(bx + 1, 6, bx + 1, 8, PAL.wood2);
  p.line(bx + 1, 9, bx, 11, PAL.wood2);
  const sx = draw ? 9 : bx;
  p.line(bx, 3, sx, 7, PAL.iron3);
  p.line(sx, 7, bx, 11, PAL.iron3);
  // Arms.
  p.rect(8, 7, bx - 8, 1, k.bone);
  if (draw) {
    p.rect(8, 7, 2, 1, k.bone);
    // Nocked arrow.
    p.rect(9, 7, 6, 1, PAL.wood1);
    p.px(15, 7, tip === 'fire' ? PAL.torch3 : tip === 'frost' ? '#bfe6ff' : PAL.iron3);
    if (tip === 'fire') {
      p.px(15, 6, PAL.torch2);
      p.px(14, 6, PAL.torch1);
    }
    if (tip === 'frost') {
      p.px(15, 6, '#ffffff');
      p.px(14, 8, '#7fcfff');
    }
  }
}

/** Serpent head (facing up). */
function serpentHead(p: Painter): void {
  p.circle(8, 9, 6, PAL.zombie0);
  p.circle(8, 8, 5, PAL.zombie1);
  p.rect(5, 2, 6, 4, PAL.zombie1);
  p.rect(6, 1, 4, 1, PAL.zombie1);
  // Scales.
  p.px(6, 9, PAL.zombie2);
  p.px(10, 9, PAL.zombie2);
  p.px(8, 11, PAL.zombie2);
  p.px(8, 7, PAL.zombie2);
  // Eyes.
  p.rect(4, 4, 2, 2, PAL.gold2);
  p.rect(10, 4, 2, 2, PAL.gold2);
  p.px(5, 4, PAL.black);
  p.px(10, 4, PAL.black);
  // Fangs + tongue.
  p.px(6, 1, PAL.white);
  p.px(9, 1, PAL.white);
  p.px(8, 0, PAL.red1);
  p.px(7, 0, PAL.red1);
}

/** Serpent body segment (0) and tail tip (1), facing up. */
function serpentBody(p: Painter, f: number): void {
  if (f === 1) {
    p.circle(8, 7, 4, PAL.zombie0);
    p.circle(8, 6, 3, PAL.zombie1);
    p.rect(7, 10, 2, 4, PAL.zombie0);
    p.px(8, 14, PAL.zombie0);
    return;
  }
  p.circle(8, 8, 7, PAL.zombie0);
  p.circle(8, 8, 6, PAL.zombie1);
  // Gold belly stripe + scales.
  p.rect(7, 2, 2, 12, PAL.gold1);
  p.px(7, 5, PAL.gold0);
  p.px(8, 8, PAL.gold0);
  p.px(7, 11, PAL.gold0);
  p.px(4, 7, PAL.zombie2);
  p.px(12, 9, PAL.zombie2);
  p.px(5, 11, PAL.zombie2);
  p.px(11, 5, PAL.zombie2);
}

/** Arrow (pointing right): plain, flaming (2 frames) or frost (2 frames). */
function arrow(p: Painter, f: number, tip: Tip): void {
  const flaming = tip === 'fire';
  p.rect(1, 2, 8, 1, PAL.wood1);
  p.px(0, 1, PAL.white);
  p.px(0, 3, PAL.white);
  p.px(1, 1, PAL.iron3);
  p.px(1, 3, PAL.iron3);
  p.rect(9, 1, 2, 3, PAL.iron3);
  p.px(11, 2, PAL.white);
  if (flaming) {
    const o = f;
    p.rect(8, 1 - (o ? 0 : 1) + 1, 3, 1, PAL.torch1);
    p.px(9 - o, 0, PAL.torch2);
    p.px(10, 0 + o, PAL.torch3);
    p.px(8 + o, 4, PAL.torch1);
    p.px(11, 1 + o, PAL.torch2);
  }
  if (tip === 'frost') {
    p.rect(9, 1, 2, 3, '#9fd8ff');
    p.px(11, 2, '#ffffff');
    p.px(10, f ? 0 : 4, '#ffffff');
    p.px(7, f ? 4 : 0, '#bfe6ff');
  }
}

/** Ice wraith frames (facing right): 0-1 float, 2 claws raised. */
function wraith(p: Painter, f: number): void {
  const bob = f === 1 ? 1 : 0;
  const claw = f === 2;
  const body = '#bfe6ff';
  const shade = '#7fb3d9';
  const deep = '#3d6f99';
  p.rect(5, 14, 6, 1, 'rgba(0,0,0,0.25)');
  const y = 1 + bob;
  // Hood and robe, tapering to a ragged tail.
  p.rect(5, y, 6, 2, shade);
  p.rect(4, y + 2, 8, 5, body);
  p.rect(4, y + 7, 7, 3, shade);
  p.rect(5, y + 10, 5, 1, shade);
  p.px(5, y + 11, deep);
  p.px(7, y + 11, deep);
  p.px(9, y + 10 + (f === 1 ? 1 : 0), deep);
  // Face: a dark hollow with glowing eyes.
  p.rect(6, y + 2, 5, 3, '#14233a');
  p.px(8, y + 3, '#e6fbff');
  p.px(10, y + 3, '#e6fbff');
  // Arms.
  if (claw) {
    p.line(11, y + 6, 14, y + 1, body);
    p.px(15, y, '#ffffff');
    p.px(14, y - 1 < 0 ? 0 : y - 1, '#ffffff');
    p.px(15, y + 2, '#ffffff');
  } else {
    p.rect(11, y + 6, 2, 2, body);
    p.px(13, y + 7, '#ffffff');
  }
}

/**
 * Frost Golem (32x32) frames: 0-1 walk, 2 wind-up (fists raised),
 * 3 stunned (slumped, glowing cracks: the moment it can be hurt).
 */
function golem(p: Painter, f: number): void {
  const ice = '#9cc9e6';
  const iceHi = '#d8f0ff';
  const iceLo = '#5a8fb8';
  const rock = '#4a5a70';
  const rockLo = '#2e3a4c';
  const windup = f === 2;
  const stunned = f === 3;
  const step = f === 1 ? 1 : 0;
  const sag = stunned ? 2 : 0;
  p.rect(5, 29, 22, 3, 'rgba(0,0,0,0.4)');
  // Legs.
  p.rect(8 + step, 22, 6, 8, rockLo);
  p.rect(18 - step, 22, 6, 8, rockLo);
  p.rect(8 + step, 22, 6, 2, rock);
  p.rect(18 - step, 22, 6, 2, rock);
  // Torso: a boulder sheathed in ice.
  const ty = 8 + sag;
  p.rect(6, ty, 20, 15, rock);
  p.rect(7, ty + 1, 18, 12, ice);
  p.rect(7, ty + 10, 18, 3, iceLo);
  p.rect(8, ty + 1, 7, 2, iceHi);
  p.rect(9, ty + 3, 2, 3, iceHi);
  // Head.
  const hy = 2 + sag;
  p.rect(11, hy, 10, 7, rock);
  p.rect(12, hy + 1, 8, 4, ice);
  p.rect(12, hy + 1, 3, 1, iceHi);
  const eye = stunned ? '#4c6c88' : '#4fc3ff';
  p.rect(13, hy + 4, 2, 1, eye);
  p.rect(17, hy + 4, 2, 1, eye);
  // Arms.
  if (windup) {
    p.rect(1, 0, 6, 12, rock);
    p.rect(25, 0, 6, 12, rock);
    p.rect(1, 0, 6, 5, ice);
    p.rect(25, 0, 6, 5, ice);
    p.rect(2, 0, 2, 2, iceHi);
    p.rect(26, 0, 2, 2, iceHi);
  } else {
    const ay = ty + 2 + (stunned ? 3 : 0);
    p.rect(1, ay, 6, 13, rock);
    p.rect(25, ay, 6, 13, rock);
    p.rect(1, ay + 8, 6, 5, ice);
    p.rect(25, ay + 8, 6, 5, ice);
    p.rect(2, ay + 8, 2, 1, iceHi);
    p.rect(26, ay + 8, 2, 1, iceHi);
  }
  if (stunned) {
    // Glowing cracks: hit it now.
    p.line(10, ty + 3, 14, ty + 8, '#ffb347');
    p.line(14, ty + 8, 12, ty + 12, '#ffb347');
    p.line(20, ty + 2, 18, ty + 7, '#ffb347');
    p.line(18, ty + 7, 22, ty + 10, '#ffb347');
  }
}

/** Frost slime frames: 0 idle, 1 squashed (wind-up), 2 stretched (mid-hop). */
function slime(p: Painter, f: number, small: boolean): void {
  const s = small ? 0.62 : 1;
  const cx = 8;
  const base = 14;
  const w = Math.round((f === 1 ? 13 : f === 2 ? 9 : 11) * s);
  const h = Math.round((f === 1 ? 7 : f === 2 ? 12 : 9) * s);
  const lift = f === 2 ? Math.round(2 * s) : 0;
  p.rect(cx - Math.round(w / 2) + 1, 14, w - 2, 2, 'rgba(0,0,0,0.35)');
  const top = base - h - lift;
  const left = cx - Math.floor(w / 2);
  // Body: rounded jelly.
  p.rect(left + 1, top, w - 2, h, '#4fa6d8');
  p.rect(left, top + 1, w, h - 2, '#4fa6d8');
  p.rect(left + 1, top + h - 2, w - 2, 2, '#2d6f9e');
  // Frosty highlights and a frozen core.
  p.rect(left + 2, top + 1, Math.max(1, Math.round(w / 3)), 1, '#c8ecff');
  p.px(left + 1, top + 2, '#c8ecff');
  p.rect(cx - 1, top + Math.floor(h / 2), 2, 2, '#e6f6ff');
  // Eyes.
  const ey = top + Math.max(2, Math.round(h * 0.35));
  p.px(cx - Math.max(1, Math.round(2 * s)), ey, PAL.black);
  p.px(cx + Math.max(1, Math.round(2 * s)) - 1, ey, PAL.black);
}

export function generateEnemies(scene: Phaser.Scene): void {
  frames(scene, 'slime', 16, 16, 3, (p, f) => slime(p, f, false));
  frames(scene, 'slime_small', 16, 16, 3, (p, f) => slime(p, f, true));
  frames(scene, 'skeleton', 16, 16, 3, (p, f) => skeleton(p, f, BONE, 'plain'));
  frames(scene, 'black_skeleton', 16, 16, 3, (p, f) => skeleton(p, f, BLACK_BONE, 'fire'));
  frames(scene, 'frost_skeleton', 16, 16, 3, (p, f) => skeleton(p, f, FROST_BONE, 'frost'));
  frames(scene, 'wraith', 16, 16, 3, wraith);
  frames(scene, 'golem', 32, 32, 4, golem);
  frames(scene, 'serpent_head', 16, 16, 1, serpentHead);
  frames(scene, 'serpent_body', 16, 16, 2, serpentBody);
  frames(scene, 'arrow', 12, 5, 1, (p) => arrow(p, 0, 'plain'));
  frames(scene, 'arrow_fire', 12, 5, 2, (p, f) => arrow(p, f, 'fire'));
  frames(scene, 'arrow_frost', 12, 5, 2, (p, f) => arrow(p, f, 'frost'));
  frames(scene, 'zombie', 16, 16, 3, zombie);
  frames(scene, 'spider', 16, 16, 3, spider);
  frames(scene, 'mecha', 48, 48, 3, mecha);
}
