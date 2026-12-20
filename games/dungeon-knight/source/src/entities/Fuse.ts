import Phaser from 'phaser';
import { ensureTexture, safePlay } from '../art';
import { TUNING } from '../config/tuning';

/** The burning fuse knocked off a defused bomb; hurts the first enemy it touches. */
export class Fuse extends Phaser.GameObjects.Sprite {
  travelled = 0;
  done = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    readonly angle0: number,
    readonly roomIndex: number,
  ) {
    super(scene, x, y, ensureTexture(scene, 'fuse', 8, 8, '#f59a2b'), 0);
    scene.add.existing(this);
    this.setRotation(angle0);
    safePlay(this, 'fuse_burn');
  }

  /** Moves; returns false once the fuse has burnt out / hit something. */
  step(dtMs: number): void {
    const d = (TUNING.fuse.speed * dtMs) / 1000;
    this.x += Math.cos(this.angle0) * d;
    this.y += Math.sin(this.angle0) * d;
    this.travelled += d;
    this.setDepth(this.y + 4);
    if (this.travelled >= TUNING.fuse.range) this.done = true;
  }
}
