import Phaser from 'phaser';
import { ensureTexture, safePlay } from '../art';
import { TUNING } from '../config/tuning';
import type { EnemyDef } from '../core/registries';
import type { StatusEffect, Vec2 } from '../core/types';
import type { World } from '../core/world';
import { tickEffects, speedMultiplier } from '../logic/statusEffects';
import { glide } from '../logic/ice';
import type { Behavior } from '../content/behaviors/types';
import { createBehaviors } from '../content/behaviors/registry';

/**
 * The one shared enemy base. Zombie, spider and mecha are data definitions
 * plus composed behaviours; there are no per-enemy subclasses.
 */
export class Enemy extends Phaser.Physics.Arcade.Sprite {
  readonly def: EnemyDef;
  hp: number;
  readonly roomIndex: number;
  /** Interior of the enemy's room; enemies never leave it. */
  readonly bounds: Phaser.Geom.Rectangle;
  readonly spawnParams: Record<string, unknown>;
  readonly spawnPoint: Vec2;
  readonly uid: string;
  /** Shared scratch space for behaviours. */
  readonly blackboard: Record<string, unknown> = {};
  /** Velocity requested by behaviours this frame. */
  desired = new Phaser.Math.Vector2();
  /** Set by a behaviour that is mid-attack, so movement behaviours yield. */
  busyUntil = 0;
  aggro = false;
  heading = 0;
  statusEffects: StatusEffect[] = [];
  dead = false;
  /**
   * Extra body parts the sword can strike without hurting the enemy
   * (the serpent's armoured body). The sword clangs off them.
   */
  armoredParts: Vec2[] = [];
  /** The sword clangs off the whole enemy (the golem outside its stun). */
  armored = false;
  /** Cannot be hit at all (a faded wraith). */
  untargetable = false;
  private behaviors: Behavior[];
  private knockbackUntil = 0;
  private flashUntil = 0;
  private hpBar?: Phaser.GameObjects.Graphics;

  constructor(
    scene: Phaser.Scene,
    def: EnemyDef,
    x: number,
    y: number,
    roomIndex: number,
    bounds: Phaser.Geom.Rectangle,
    params: Record<string, unknown>,
    uid: string,
  ) {
    super(scene, x, y, ensureTexture(scene, def.sprite, def.size[0], def.size[1], '#3a7a3a'), 0);
    this.def = def;
    this.hp = def.hp;
    this.roomIndex = roomIndex;
    this.bounds = bounds;
    this.spawnParams = params;
    this.spawnPoint = { x, y };
    this.uid = uid;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    const [bw, bh, ox, oy] = def.body;
    this.body!.setSize(bw, bh);
    (this.body as Phaser.Physics.Arcade.Body).setOffset(ox, oy);
    if (def.solid) (this.body as Phaser.Physics.Arcade.Body).setImmovable(true);
    this.behaviors = createBehaviors(def.behaviors, this);
    safePlay(this, def.anims.walk);
    if (def.healthBar) this.hpBar = scene.add.graphics();
  }

  /** Feet position for depth sorting. */
  get footY(): number {
    return this.y + this.displayHeight / 2;
  }

  center(): Vec2 {
    return { x: this.x, y: this.y };
  }

  speedNow(): number {
    return this.def.speed * speedMultiplier(this.statusEffects);
  }

  isBusy(now: number): boolean {
    return now < this.busyUntil;
  }

  playAnim(kind: 'walk' | 'attack' | 'idle'): void {
    safePlay(this, this.def.anims[kind]);
  }

  tick(world: World, dtMs: number): void {
    if (this.dead) return;
    const now = world.timeMs;
    this.statusEffects = tickEffects(this.statusEffects, dtMs);
    this.desired.set(0, 0);
    for (const b of this.behaviors) b.update(this, world, dtMs);

    const body = this.body as Phaser.Physics.Arcade.Body;
    if (now >= this.knockbackUntil) {
      const slippery = !this.def.floats && world.isSlipperyAt(this.x, this.footY - 2);
      const v = glide(body.velocity, this.desired, dtMs, slippery);
      body.setVelocity(v.x, v.y);
    }

    if (this.desired.lengthSq() > 1) this.heading = Math.atan2(this.desired.y, this.desired.x);
    if (this.def.facing === 'flip' && Math.abs(this.desired.x) > 0.5) this.setFlipX(this.desired.x < 0);
    if (this.def.facing === 'rotate') this.setRotation(this.heading + Math.PI / 2);

    if (now >= this.flashUntil && this.isTinted) this.clearTint();
    this.clampToRoom();
    this.setDepth(this.footY);
    this.drawHpBar();
  }

  /** Called when the enemy is outside the simulated area. */
  freeze(): void {
    (this.body as Phaser.Physics.Arcade.Body | null)?.setVelocity(0, 0);
  }

  private clampToRoom(): void {
    const body = this.body as Phaser.Physics.Arcade.Body;
    const hw = body.halfWidth;
    const hh = body.halfHeight;
    const cx = Phaser.Math.Clamp(body.center.x, this.bounds.left + hw, this.bounds.right - hw);
    const cy = Phaser.Math.Clamp(body.center.y, this.bounds.top + hh, this.bounds.bottom - hh);
    if (cx !== body.center.x || cy !== body.center.y) {
      this.x += cx - body.center.x;
      this.y += cy - body.center.y;
      body.updateFromGameObject();
    }
  }

  /** Damage from the sword, a reflected attack or a burning fuse. */
  takeDamage(amount: number, from: Vec2, knockback: number = TUNING.sword.knockback, world?: World): void {
    if (this.dead) return;
    this.hp -= amount;
    this.setTintFill(0xffffff);
    this.flashUntil = (world?.timeMs ?? this.scene.time.now) + TUNING.enemy.hitFlashMs;
    const resist = this.def.knockbackResist ?? 0;
    if (resist < 1 && knockback > 0) {
      const a = Math.atan2(this.y - from.y, this.x - from.x);
      const k = knockback * (1 - resist);
      (this.body as Phaser.Physics.Arcade.Body).setVelocity(Math.cos(a) * k, Math.sin(a) * k);
      this.knockbackUntil = (world?.timeMs ?? this.scene.time.now) + TUNING.enemy.knockbackMs;
    }
    world?.bus.emit('enemyHit', { enemyId: this.def.id, at: this.center(), damage: amount });
    if (this.hp <= 0) this.dead = true;
  }

  private drawHpBar(): void {
    if (!this.hpBar) return;
    const g = this.hpBar;
    g.clear();
    const w = 28;
    const x = Math.round(this.x - w / 2);
    const y = Math.round(this.y - this.displayHeight / 2 - 5);
    g.fillStyle(0x000000, 0.8).fillRect(x - 1, y - 1, w + 2, 4);
    g.fillStyle(0x7a1020, 1).fillRect(x, y, w, 2);
    g.fillStyle(0xd8283c, 1).fillRect(x, y, Math.max(0, Math.round((w * this.hp) / this.def.hp)), 2);
    g.setDepth(this.footY + 1000);
  }

  /** Pushes the enemy (e.g. a split slime flying out); it slides on ice. */
  shove(angle: number, speed: number, now: number): void {
    (this.body as Phaser.Physics.Arcade.Body).setVelocity(Math.cos(angle) * speed, Math.sin(angle) * speed);
    this.knockbackUntil = now + TUNING.enemy.knockbackMs;
  }

  /** Flash white without taking damage (used by armoured parts). */
  flash(now: number): void {
    this.setTintFill(0xffffff);
    this.flashUntil = now + TUNING.enemy.hitFlashMs;
  }

  override destroy(fromScene?: boolean): void {
    for (const b of this.behaviors) b.destroy?.();
    this.hpBar?.destroy();
    super.destroy(fromScene);
  }
}
