import Phaser from 'phaser';
import { ensureTexture } from '../art';
import { knightFrame } from '../art/knight';
import { TUNING } from '../config/tuning';
import type { Direction, PlayerState, Vec2 } from '../core/types';
import type { InputState } from '../input/InputState';
import { armorVisual } from '../logic/armor';
import { enchantmentLevel } from '../logic/enchantments';
import { directionToAngle, vectorToDirection } from '../logic/geometry';
import { glide } from '../logic/ice';
import { CHILL, INVULNERABLE, WITHER, hasEffect, speedMultiplier, tickEffectsWithDamage } from '../logic/statusEffects';

/** The knight. Reads only InputState; all outcome rules live in logic/. */
export class Player extends Phaser.Physics.Arcade.Sprite {
  playerState: PlayerState;
  facing: Direction = 'down';
  shieldUp = false;
  alive = true;
  /** ms since the current swing started, or -1 when not swinging. */
  swingElapsed = -1;
  /** Enemies / bombs already hit by the current swing. */
  readonly swingHits = new Set<object>();
  /** Lives lost to damage-over-time effects since the scene last collected them. */
  pendingEffectDamage = 0;
  /** Set by the scene each frame: standing on ice makes movement glide. */
  onIce = false;
  private walkTime = 0;
  private knockbackUntil = 0;
  private readonly sword: Phaser.GameObjects.Sprite;
  private readonly slash: Phaser.GameObjects.Sprite;
  private readonly shieldGlow: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, x: number, y: number, state: PlayerState) {
    super(scene, x, y, ensureTexture(scene, 'knight', 16, 16, '#8a8f9c'), 0);
    this.playerState = state;
    scene.add.existing(this);
    scene.physics.add.existing(this);
    const b = TUNING.player.body;
    this.body!.setSize(b.w, b.h);
    (this.body as Phaser.Physics.Arcade.Body).setOffset(b.offX, b.offY);
    this.sword = scene.add.sprite(x, y, ensureTexture(scene, 'sword')).setOrigin(0.5, 0.85).setVisible(false);
    this.slash = scene.add.sprite(x, y, ensureTexture(scene, 'slash', 40, 40)).setVisible(false);
    this.shieldGlow = scene.add
      .image(x, y, ensureTexture(scene, 'glow', 64, 64))
      .setScale(0.3)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(0x6fb8ff)
      .setVisible(false);
  }

  center(): Vec2 {
    return { x: this.x, y: this.y };
  }

  get facingAngle(): number {
    return directionToAngle(this.facing);
  }

  get swinging(): boolean {
    return this.swingElapsed >= 0;
  }

  /** True during the frames where the sword can hit. */
  get swordActive(): boolean {
    return this.swingElapsed >= TUNING.sword.activeStartMs && this.swingElapsed <= TUNING.sword.activeEndMs;
  }

  /** Returns true if a swing started this frame. */
  tick(input: InputState, dtMs: number, now: number): boolean {
    const ticked = tickEffectsWithDamage(this.playerState.statusEffects, dtMs);
    this.playerState = { ...this.playerState, statusEffects: ticked.effects };
    if (this.alive) this.pendingEffectDamage += ticked.lifeDamage;
    const body = this.body as Phaser.Physics.Arcade.Body;
    if (!this.alive) {
      body.setVelocity(0, 0);
      return false;
    }

    let started = false;
    if (this.swinging) {
      this.swingElapsed += dtMs;
      if (this.swingElapsed >= TUNING.sword.totalMs) this.swingElapsed = -1;
    }
    // The shield cannot be raised mid-swing, and the sword is disabled while it is up.
    this.shieldUp = input.shieldHeld && !this.swinging;
    if (input.swingPressed && !this.shieldUp && !this.swinging) {
      this.swingElapsed = 0;
      this.swingHits.clear();
      started = true;
    }

    // Movement.
    const mul = (this.shieldUp ? TUNING.player.shieldSpeedMul : 1) * speedMultiplier(this.playerState.statusEffects);
    const speed = TUNING.player.speed * mul;
    if (now >= this.knockbackUntil) {
      const v = glide(body.velocity, { x: input.moveX * speed, y: input.moveY * speed }, dtMs, this.onIce);
      body.setVelocity(v.x, v.y);
    }
    // Facing follows movement, but is locked while swinging or shielding (strafe).
    if (!this.swinging && !this.shieldUp) this.facing = vectorToDirection(input.moveX, input.moveY, this.facing);

    const moving = Math.abs(input.moveX) + Math.abs(input.moveY) > 0.05;
    this.walkTime = moving ? this.walkTime + dtMs : 0;
    const walk = moving ? 1 + (Math.floor(this.walkTime / TUNING.player.walkFrameMs) % 2) : 0;
    const trim = enchantmentLevel(this.playerState, 'blastProtection') > 0;
    this.setFrame(knightFrame(armorVisual(this.playerState), trim, this.shieldUp, this.facing, walk));

    // Invulnerability flashing.
    const invuln = hasEffect(this.playerState.statusEffects, INVULNERABLE);
    this.setAlpha(invuln && Math.floor(now / 70) % 2 === 0 ? 0.25 : 1);
    // Withered: the knight pulses a sickly purple.
    // Chilled: frosted pale blue. Wither wins if both apply.
    if (hasEffect(this.playerState.statusEffects, WITHER)) this.setTint(Math.floor(now / 160) % 2 ? 0x9a6fc0 : 0x6a4a8a);
    else if (hasEffect(this.playerState.statusEffects, CHILL)) this.setTint(0xa8d8ff);
    else if (this.isTinted) this.clearTint();

    this.setDepth(this.y + 8);
    this.updateGear(now);
    return started;
  }

  private updateGear(now: number): void {
    const a = this.facingAngle;
    if (this.swinging) {
      const t = Math.min(1, this.swingElapsed / TUNING.sword.activeEndMs);
      const half = (TUNING.sword.arcDeg * Math.PI) / 360;
      const ang = a - half + t * half * 2;
      this.sword
        .setVisible(true)
        .setPosition(this.x + Math.cos(ang) * 4, this.y + 2 + Math.sin(ang) * 4)
        .setRotation(ang + Math.PI / 2)
        .setDepth(this.facing === 'up' ? this.depth - 1 : this.depth + 1);
      const sharp = enchantmentLevel(this.playerState, 'sharpness');
      if (sharp > 0) this.sword.setTint(Math.floor(now / 80) % 2 ? 0xd9b3ff : 0xb36bff);
      else this.sword.clearTint();
      this.slash
        .setVisible(this.swordActive)
        .setPosition(this.x, this.y + 2)
        .setRotation(a)
        .setAlpha(0.8)
        .setTint(sharp > 0 ? 0xd9b3ff : 0xffffff)
        .setDepth(this.depth + 2);
    } else {
      this.sword.setVisible(false);
      this.slash.setVisible(false);
    }
    const reflect = enchantmentLevel(this.playerState, 'reflect') > 0;
    this.shieldGlow
      .setVisible(reflect)
      .setPosition(this.x + Math.cos(a) * (this.shieldUp ? 5 : 3), this.y + 2 + Math.sin(a) * (this.shieldUp ? 5 : 2))
      .setAlpha(this.shieldUp ? 0.9 : 0.35 + 0.1 * Math.sin(now / 200))
      .setDepth(this.depth + 1);
  }

  knockback(from: Vec2, now: number): void {
    const a = Math.atan2(this.y - from.y, this.x - from.x);
    const k = TUNING.player.hitKnockback;
    (this.body as Phaser.Physics.Arcade.Body).setVelocity(Math.cos(a) * k, Math.sin(a) * k);
    this.knockbackUntil = now + TUNING.player.hitKnockbackMs;
  }

  die(): void {
    this.alive = false;
    this.swingElapsed = -1;
    this.setVisible(false);
    this.sword.setVisible(false);
    this.slash.setVisible(false);
    this.shieldGlow.setVisible(false);
  }

  override destroy(fromScene?: boolean): void {
    this.sword.destroy();
    this.slash.destroy();
    this.shieldGlow.destroy();
    super.destroy(fromScene);
  }
}
