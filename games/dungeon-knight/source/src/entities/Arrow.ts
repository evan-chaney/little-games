import Phaser from 'phaser';
import { ensureTexture, safePlay } from '../art';
import { TUNING } from '../config/tuning';
import type { ArrowStyle } from '../core/world';
import type { Enemy } from './Enemy';

const ARROW_TEXTURE: Record<ArrowStyle, string> = { plain: 'arrow', fire: 'arrow_fire', frost: 'arrow_frost' };
/** Spark colour when an arrow hits something. */
export const ARROW_SPARK: Record<ArrowStyle, number> = { plain: 0xb6bfcc, fire: 0xf59a2b, frost: 0x9fd8ff };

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
    readonly style: ArrowStyle,
  ) {
    super(scene, x, y, ensureTexture(scene, ARROW_TEXTURE[style], 12, 5, '#b6bfcc'), 0);
    scene.add.existing(this);
    this.setRotation(angle0);
    if (style === 'fire') safePlay(this, 'arrow_fire_burn');
    if (style === 'frost') safePlay(this, 'arrow_frost_glint');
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
