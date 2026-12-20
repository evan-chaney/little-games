import Phaser from 'phaser';
import type { InputDevice, InputState } from './InputState';

/** WASD/arrows move, Space/left click swing, Shift/right click shield, Esc/P pause. */
export class KeyboardControls implements InputDevice {
  private keys: Record<string, Phaser.Input.Keyboard.Key> = {};
  private swingQueued = false;
  private pauseQueued = false;
  private rightDown = false;
  private readonly onPointerDown: (p: Phaser.Input.Pointer) => void;
  private readonly onPointerUp: (p: Phaser.Input.Pointer) => void;
  private readonly onContextMenu = (e: Event) => e.preventDefault();

  constructor(private scene: Phaser.Scene) {
    const kb = scene.input.keyboard;
    if (kb) {
      const K = Phaser.Input.Keyboard.KeyCodes;
      const add = (name: string, code: number) => (this.keys[name] = kb.addKey(code, true, false));
      add('up', K.UP); add('down', K.DOWN); add('left', K.LEFT); add('right', K.RIGHT);
      add('w', K.W); add('a', K.A); add('s', K.S); add('d', K.D);
      add('space', K.SPACE); add('shift', K.SHIFT); add('esc', K.ESC); add('p', K.P);
      this.keys.space.on('down', () => (this.swingQueued = true));
      this.keys.esc.on('down', () => (this.pauseQueued = true));
      this.keys.p.on('down', () => (this.pauseQueued = true));
    }
    this.onPointerDown = (p) => {
      if (p.wasTouch) return; // touch handled by TouchControls
      if (p.rightButtonDown()) this.rightDown = true;
      else if (p.leftButtonDown() && p.y > 16) this.swingQueued = true;
    };
    this.onPointerUp = (p) => {
      if (p.wasTouch) return;
      if (!p.rightButtonDown()) this.rightDown = false;
    };
    scene.input.on('pointerdown', this.onPointerDown);
    scene.input.on('pointerup', this.onPointerUp);
    scene.input.mouse?.disableContextMenu();
    scene.game.canvas.addEventListener('contextmenu', this.onContextMenu);
  }

  poll(out: InputState): void {
    const k = this.keys;
    const down = (n: string) => k[n]?.isDown ?? false;
    let x = 0;
    let y = 0;
    if (down('left') || down('a')) x -= 1;
    if (down('right') || down('d')) x += 1;
    if (down('up') || down('w')) y -= 1;
    if (down('down') || down('s')) y += 1;
    if (Math.abs(x) > Math.abs(out.moveX)) out.moveX = x;
    if (Math.abs(y) > Math.abs(out.moveY)) out.moveY = y;
    out.shieldHeld ||= down('shift') || this.rightDown;
    out.swingPressed ||= this.swingQueued;
    out.pausePressed ||= this.pauseQueued;
    this.swingQueued = false;
    this.pauseQueued = false;
  }

  destroy(): void {
    this.scene.input.off('pointerdown', this.onPointerDown);
    this.scene.input.off('pointerup', this.onPointerUp);
    this.scene.game.canvas.removeEventListener('contextmenu', this.onContextMenu);
    for (const key of Object.values(this.keys)) key.removeAllListeners();
  }
}
