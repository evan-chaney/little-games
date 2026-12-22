import Phaser from 'phaser';
import { TUNING } from '../config/tuning';
import { PAL } from './palette';
import { addFramedCanvas, frames, makeCanvas, seeded } from './canvas';

export function generateFx(scene: Phaser.Scene): void {
  // Explosion: 6 frames, 64x64.
  frames(scene, 'explosion', 64, 64, 6, (p, f) => {
    const rnd = seeded(31 + f);
    const t = (f + 1) / 6;
    const r = 8 + t * 22;
    if (f < 4) {
      p.circle(32, 32, Math.round(r), f < 2 ? PAL.torch2 : PAL.torch1);
      p.circle(32, 32, Math.round(r * 0.7), f < 2 ? PAL.torch3 : PAL.torch2);
      p.circle(32, 32, Math.round(r * 0.4), f < 1 ? PAL.white : PAL.torch3);
    }
    // Smoke puffs.
    for (let i = 0; i < 10; i++) {
      const a = rnd() * Math.PI * 2;
      const d = r * (0.6 + rnd() * 0.5);
      p.circle(32 + Math.cos(a) * d, 32 + Math.sin(a) * d, 2 + Math.round(rnd() * 3 * (1 - t * 0.5)), f < 3 ? PAL.torch0 : PAL.stone2);
    }
  });

  // Death poof: 5 frames.
  frames(scene, 'poof', 16, 16, 5, (p, f) => {
    const rnd = seeded(7);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + rnd();
      const d = 1 + f * 1.4;
      p.circle(8 + Math.cos(a) * d, 8 + Math.sin(a) * d, Math.max(0, 3 - Math.floor(f / 2)), f < 3 ? PAL.stone4 : PAL.stone3);
    }
    if (f < 2) p.circle(8, 8, 2, PAL.white);
  });

  // Clang spark: 3 frames.
  frames(scene, 'spark', 16, 16, 3, (p, f) => {
    const len = 2 + f * 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      p.line(8 + Math.cos(a) * (f + 1), 8 + Math.sin(a) * (f + 1), 8 + Math.cos(a) * len, 8 + Math.sin(a) * len, i % 2 ? PAL.gold2 : PAL.white);
    }
  });

  // Dark vignette over the play area.
  const { width } = TUNING.display;
  const h = TUNING.display.height - TUNING.display.hudHeight;
  const v = makeCanvas(width, h);
  const grad = v.ctx.createRadialGradient(width / 2, h / 2, h * 0.35, width / 2, h / 2, width * 0.62);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(0,0,8,0.72)');
  v.ctx.fillStyle = grad;
  v.ctx.fillRect(0, 0, width, h);
  addFramedCanvas(scene, 'vignette', v.canvas, width, h);

  // Frost: a colder, slightly lighter vignette with a pale rim of rime.
  const f = makeCanvas(width, h);
  const fg = f.ctx.createRadialGradient(width / 2, h / 2, h * 0.38, width / 2, h / 2, width * 0.62);
  fg.addColorStop(0, 'rgba(0,0,0,0)');
  fg.addColorStop(0.8, 'rgba(10,24,48,0.55)');
  fg.addColorStop(1, 'rgba(150,190,230,0.35)');
  f.ctx.fillStyle = fg;
  f.ctx.fillRect(0, 0, width, h);
  addFramedCanvas(scene, 'vignette_frost', f.canvas, width, h);

  // Snowflake for the falling-snow ambience.
  frames(scene, 'snowflake', 3, 3, 1, (p) => {
    p.px(1, 0, '#cfe6ff');
    p.rect(0, 1, 3, 1, '#cfe6ff');
    p.px(1, 1, PAL.white);
    p.px(1, 2, '#cfe6ff');
  });
}
