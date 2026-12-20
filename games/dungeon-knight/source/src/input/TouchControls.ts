import Phaser from 'phaser';
import { TUNING } from '../config/tuning';
import type { InputDevice, InputState } from './InputState';

export interface JoystickView {
  active: boolean;
  baseX: number;
  baseY: number;
  knobX: number;
  knobY: number;
}

interface ActionTouch {
  startTime: number;
  startX: number;
  startY: number;
  moved: boolean;
  /** Became part of a two-finger shield hold, so it can no longer tap. */
  usedForShield: boolean;
}

/**
 * Left half: floating joystick (spawns where you touch).
 * Right half: one-finger tap = sword, two-finger hold = shield.
 *
 * Uses DOM touch events on the window (not Phaser pointers) so that fingers
 * resting on the letterbox bars beside the canvas work, and each finger is
 * tracked by its own identifier.
 */
export class TouchControls implements InputDevice {
  readonly joystick: JoystickView = { active: false, baseX: 0, baseY: 0, knobX: 0, knobY: 0 };
  /** Set the first time a touch is seen (used to show touch hints). */
  used = false;
  private stickId = -1;
  private actions = new Map<number, ActionTouch>();
  private swingQueued = false;

  private readonly onStart = (e: TouchEvent) => this.each(e, (id, x, y) => this.down(id, x, y));
  private readonly onMove = (e: TouchEvent) => this.each(e, (id, x, y) => this.move(id, x, y));
  private readonly onEnd = (e: TouchEvent) => this.each(e, (id) => this.up(id), true);

  constructor(private scene: Phaser.Scene) {
    const opts: AddEventListenerOptions = { passive: true };
    window.addEventListener('touchstart', this.onStart, opts);
    window.addEventListener('touchmove', this.onMove, opts);
    window.addEventListener('touchend', this.onEnd, opts);
    window.addEventListener('touchcancel', this.onEnd, opts);
  }

  private each(e: TouchEvent, fn: (id: number, x: number, y: number) => void, always = false): void {
    // Ignore touches while the game is paused (the pause menu handles them),
    // but always process releases so nothing gets stuck.
    if (!always && !this.scene.sys.isActive()) return;
    const rect = this.scene.game.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const { width, height } = this.scene.scale.gameSize;
    for (const t of Array.from(e.changedTouches)) {
      fn(t.identifier, ((t.clientX - rect.left) * width) / rect.width, ((t.clientY - rect.top) * height) / rect.height);
    }
  }

  private down(id: number, x: number, y: number): void {
    this.used = true;
    const { width } = this.scene.scale.gameSize;
    // The top strip (where the HUD buttons are) is not a control zone.
    if (y < TUNING.display.hudHeight && x >= 0 && x <= width) return;
    if (x < width / 2) {
      if (this.stickId !== -1) return;
      this.stickId = id;
      Object.assign(this.joystick, { active: true, baseX: x, baseY: y, knobX: x, knobY: y });
    } else {
      this.actions.set(id, { startTime: performance.now(), startX: x, startY: y, moved: false, usedForShield: false });
      if (this.actions.size >= 2) for (const a of this.actions.values()) a.usedForShield = true;
    }
  }

  private move(id: number, x: number, y: number): void {
    if (id === this.stickId) {
      const r = TUNING.touch.joystickRadius;
      let dx = x - this.joystick.baseX;
      let dy = y - this.joystick.baseY;
      const len = Math.hypot(dx, dy);
      if (len > r) {
        dx = (dx / len) * r;
        dy = (dy / len) * r;
      }
      this.joystick.knobX = this.joystick.baseX + dx;
      this.joystick.knobY = this.joystick.baseY + dy;
      return;
    }
    const a = this.actions.get(id);
    if (a && Math.hypot(x - a.startX, y - a.startY) > TUNING.touch.tapMaxMove) a.moved = true;
  }

  private up(id: number): void {
    if (id === this.stickId) {
      this.stickId = -1;
      this.joystick.active = false;
      return;
    }
    const a = this.actions.get(id);
    if (!a) return;
    this.actions.delete(id);
    const quick = performance.now() - a.startTime <= TUNING.touch.tapMaxMs;
    if (quick && !a.moved && !a.usedForShield && this.scene.sys.isActive()) this.swingQueued = true;
  }

  poll(out: InputState): void {
    if (this.joystick.active) {
      const r = TUNING.touch.joystickRadius;
      let x = (this.joystick.knobX - this.joystick.baseX) / r;
      let y = (this.joystick.knobY - this.joystick.baseY) / r;
      if (Math.hypot(x, y) < TUNING.touch.deadZone) {
        x = 0;
        y = 0;
      }
      if (Math.abs(x) > Math.abs(out.moveX)) out.moveX = x;
      if (Math.abs(y) > Math.abs(out.moveY)) out.moveY = y;
    }
    // Shield stays up while two fingers are down in the action zone.
    out.shieldHeld ||= this.actions.size >= 2;
    out.swingPressed ||= this.swingQueued;
    this.swingQueued = false;
  }

  destroy(): void {
    window.removeEventListener('touchstart', this.onStart);
    window.removeEventListener('touchmove', this.onMove);
    window.removeEventListener('touchend', this.onEnd);
    window.removeEventListener('touchcancel', this.onEnd);
  }
}
