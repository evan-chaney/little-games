import Phaser from 'phaser';
import { ensureTexture, safePlay } from '../art';
import { TUNING } from '../config/tuning';
import type { Enemy } from './Enemy';

/** A skeleton's arrow. Flies straight until it hits a wall, the player or the sword. */
export class Arrow extends Phaser.GameObjects.Sprite {
  travelled = 0;
  done = false;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    readonly angle0: number,
    readonly speed: number,
    readonly attackId: string,
    readonly shooter: Enemy,
    readonly roomIndex: number,
    readonly flaming: boolean,
  ) {
    super(scene, x, y, ensureTexture(scene, flaming ? 'arrow_fire' : 'arrow', 12, 5, '#b6bfcc'), 0);
    scene.add.existing(this);
    this.setRotation(angle0);
    if (flaming) safePlay(this, 'arrow_fire_burn');
  }

  step(dtMs: number): void {
    const d = (this.speed * dtMs) / 1000;
    this.x += Math.cos(this.angle0) * d;
    this.y += Math.sin(this.angle0) * d;
    this.travelled += d;
    this.setDepth(this.y + 6);
    if (this.travelled >= TUNING.arrow.range) this.done = true;
  }

  /** The arrow's tip, used for hit tests. */
  tip(): { x: number; y: number } {
    return { x: this.x + Math.cos(this.angle0) * 5, y: this.y + Math.sin(this.angle0) * 5 };
  }
}
