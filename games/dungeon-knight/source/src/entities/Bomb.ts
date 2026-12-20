import Phaser from 'phaser';
import { ensureTexture } from '../art';
import { TUNING } from '../config/tuning';
import type { Vec2 } from '../core/types';
import type { World } from '../core/world';
import { bombFuse } from '../logic/bombFuse';

/** Clock-face bomb: creeps toward the player and explodes after two revolutions. */
export class Bomb extends Phaser.GameObjects.Sprite {
  elapsed = 0;
  done = false;
  defused = false;
  private lastTick = -1;
  private fadeAt = 0;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    readonly roomIndex: number,
    private readonly bounds: Phaser.Geom.Rectangle,
  ) {
    super(scene, x, y, ensureTexture(scene, 'bomb', 16, 16, '#25222d'), 0);
    scene.add.existing(this);
  }

  /** Returns 'exploded' on the frame the fuse runs out. */
  tick(world: World, dtMs: number): 'exploded' | null {
    if (this.done) return null;
    if (this.defused) {
      if (world.timeMs >= this.fadeAt) {
        this.setAlpha(this.alpha - dtMs / 400);
        if (this.alpha <= 0) this.done = true;
      }
      return null;
    }
    this.elapsed += dtMs;
    const fuse = bombFuse(this.elapsed);
    if (fuse.totalTicks !== this.lastTick) {
      this.lastTick = fuse.totalTicks;
      this.setFrame(fuse.tick);
      if (!fuse.exploded) world.bus.emit('bombTick', { at: { x: this.x, y: this.y } });
    }
    if (fuse.exploded) {
      this.done = true;
      return 'exploded';
    }
    // Slowly home in on the player, re-aiming continuously.
    const p = world.player;
    if (p.alive && p.roomIndex === this.roomIndex) {
      const d = Math.hypot(p.x - this.x, p.y - this.y);
      if (d > TUNING.bomb.stopDistance) {
        const step = Math.min(d - TUNING.bomb.stopDistance, (TUNING.bomb.speed * dtMs) / 1000);
        this.x += ((p.x - this.x) / d) * step;
        this.y += ((p.y - this.y) / d) * step;
      }
    }
    this.x = Phaser.Math.Clamp(this.x, this.bounds.left + 6, this.bounds.right - 6);
    this.y = Phaser.Math.Clamp(this.y, this.bounds.top + 6, this.bounds.bottom - 6);
    // Swell slightly in the last revolution.
    this.setScale(fuse.revolutionsCompleted >= TUNING.bomb.revolutions - 1 ? 1 + 0.06 * (fuse.tick % 2) : 1);
    this.setDepth(this.y + 6);
    return null;
  }

  center(): Vec2 {
    return { x: this.x, y: this.y };
  }

  /** The sword knocks the burning fuse off: the bomb is now harmless. */
  defuse(now: number): void {
    this.defused = true;
    this.setFrame(12);
    this.setScale(1);
    this.fadeAt = now + 600;
  }
}
