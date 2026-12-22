import Phaser from 'phaser';
import { ensureTexture, safePlay } from '../art';
import type { Spawn } from '../level/types';

/** Gold key pickup. */
export class KeyPickup extends Phaser.Physics.Arcade.Sprite {
  readonly keyType: string;
  constructor(scene: Phaser.Scene, spawn: Spawn) {
    super(scene, spawn.x, spawn.y, ensureTexture(scene, 'key', 16, 16, '#d4a12a'), 0);
    this.keyType = (spawn.params.keyType as string) ?? 'gold';
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body!.setSize(10, 10);
    safePlay(this, 'key_spin');
    scene.tweens.add({ targets: this, y: spawn.y - 2, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.setDepth(spawn.y);
  }
}

/** Chest with fixed contents; consumes a key of type `requires`. */
export class Chest extends Phaser.Physics.Arcade.Sprite {
  readonly contains: string;
  readonly requires: string | null;
  readonly uid: string;
  opened = false;
  lockedFeedbackUntil = 0;

  constructor(scene: Phaser.Scene, spawn: Spawn) {
    super(scene, spawn.x, spawn.y, ensureTexture(scene, 'chest', 16, 16, '#6e4123'), 0);
    this.contains = spawn.params.contains as string;
    this.requires = (spawn.params.requires as string | null) ?? null;
    this.uid = spawn.uid;
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body!.setSize(14, 10);
    (this.body as Phaser.Physics.Arcade.StaticBody).setOffset(1, 5);
    this.setDepth(spawn.y + 4);
  }
}

/**
 * A door is a group of adjacent door tiles (both sides of a room boundary).
 * It opens when the player walks into it; enemies never path through doors.
 */
export class Door {
  readonly tiles: Phaser.Physics.Arcade.Sprite[] = [];
  open = false;
  readonly requires: string | null;

  constructor(scene: Phaser.Scene, spawns: Spawn[]) {
    this.requires = (spawns[0].params.requires as string | null) ?? null;
    for (const s of spawns) {
      const t = scene.physics.add.staticSprite(s.x, s.y, ensureTexture(scene, 'door', 16, 16, '#4c525e'), 0);
      t.setDepth(s.y - 8);
      t.setData('door', this);
      this.tiles.push(t);
    }
  }

  center(): { x: number; y: number } {
    const xs = this.tiles.map((t) => t.x);
    const ys = this.tiles.map((t) => t.y);
    return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
  }

  openNow(): void {
    if (this.open) return;
    this.open = true;
    for (const t of this.tiles) {
      (t.body as Phaser.Physics.Arcade.StaticBody).enable = false;
      safePlay(t, 'door_open', false);
      t.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => t.setVisible(false));
      if (!t.scene.anims.exists('door_open')) t.setVisible(false);
    }
  }
}

/** Free-standing brazier: blocks movement and warms (cures Chill). */
export class Brazier extends Phaser.Physics.Arcade.Sprite {
  constructor(scene: Phaser.Scene, spawn: Spawn) {
    super(scene, spawn.x, spawn.y, ensureTexture(scene, 'brazier', 16, 16, '#d9581c'), 0);
    scene.add.existing(this);
    scene.physics.add.existing(this, true);
    this.body!.setSize(10, 6);
    (this.body as Phaser.Physics.Arcade.StaticBody).setOffset(3, 9);
    safePlay(this, 'brazier_burn');
    this.anims?.setProgress?.(Math.random());
    this.setDepth(spawn.y + 4);
    const glow = scene.add
      .image(spawn.x, spawn.y + 2, ensureTexture(scene, 'glow', 64, 64))
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0xf59a2b)
      .setAlpha(0.4)
      .setScale(1.8)
      .setDepth(5000);
    scene.tweens.add({
      targets: glow,
      alpha: { from: 0.34, to: 0.46 },
      scale: { from: 1.7, to: 1.9 },
      duration: 200 + Math.random() * 120,
      yoyo: true,
      repeat: -1,
    });
  }
}

/** Wall torch with flickering additive glow. */
export function createTorch(scene: Phaser.Scene, spawn: Spawn): Phaser.GameObjects.Image {
  const torch = scene.add.sprite(spawn.x, spawn.y, ensureTexture(scene, 'torch', 16, 16, '#d9581c'), 0);
  safePlay(torch, 'torch_flame');
  torch.anims?.setProgress?.(Math.random());
  torch.setDepth(spawn.y + 1);
  const glow = scene.add
    .image(spawn.x, spawn.y + 6, ensureTexture(scene, 'glow', 64, 64))
    .setBlendMode(Phaser.BlendModes.ADD)
    .setTint(0xf59a2b)
    .setAlpha(0.32)
    .setScale(1.5)
    .setDepth(5000);
  scene.tweens.add({
    targets: glow,
    alpha: { from: 0.26, to: 0.38 },
    scale: { from: 1.42, to: 1.56 },
    duration: 180 + Math.random() * 120,
    yoyo: true,
    repeat: -1,
  });
  return glow;
}
